const { getClient } = require("../db/pool");
const config = require("../config");
const slotRepository = require("../repositories/slotRepository");
const appointmentRepository = require("../repositories/appointmentRepository");
const waitlistRepository = require("../repositories/waitlistRepository");
const offerRepository = require("../repositories/offerRepository");
const slotEventRepository = require("../repositories/slotEventRepository");
const notificationRepository = require("../repositories/notificationRepository");
const { toInt } = require("../utils/validate");
const { describeSlot, formatDateTime } = require("../utils/format");
const { httpError } = require("../errors");

const OFFER_STATUSES = ["pending", "accepted", "declined", "expired", "cancelled"];

async function withTransaction(work) {
  const client = await getClient();
  try {
    await client.query("begin");
    const result = await work(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    // Chỉ mục duy nhất là lớp phòng thủ cuối khi thao tác đồng thời; không lộ tên bảng/chỉ mục.
    if (error.code === "23505") throw httpError(409, "Đề xuất vừa được xử lý đồng thời, vui lòng thử lại");
    throw error;
  } finally {
    client.release();
  }
}

async function notifyPatient(client, patientId, { type, message, offerId }) {
  const userId = await waitlistRepository.findUserIdByPatientId(client, patientId);
  if (userId) {
    await notificationRepository.insertForUser(client, { userId, type, message, offerId });
  }
}

async function notifyStaff(client, { type, message, offerId = null }) {
  await notificationRepository.insertForRole(client, { role: "staff", type, message, offerId });
}

// Mời người kế tiếp cho một slot đã khóa, trong giao dịch của bên gọi (tasks.md T033).
// Có ứng viên → slot `held` + đề xuất mới. Không có / sát giờ khám → slot `available`.
async function offerToNextOrRelease(client, slot) {
  const release = async () => {
    if (slot.status !== "available") {
      await slotRepository.setStatus(client, slot.id, slot.status, "available");
    }
  };

  // WL-BR-10: không gửi đề xuất cho khung giờ bắt đầu sau ít hơn thời gian tối thiểu.
  if (slot.seconds_until_start < config.offerMinLeadMinutes * 60) {
    await release();
    return { outcome: "too_late" };
  }

  const candidate = await waitlistRepository.findCandidateForSlot(client, slot);
  if (!candidate) {
    await release();
    await notifyStaff(client, {
      type: "slot_unfilled",
      message: `Không có bệnh nhân phù hợp trong danh sách chờ cho khung giờ ${describeSlot(slot)}.`,
    });
    return { outcome: "unfilled" };
  }

  const offer = await offerRepository.create(client, {
    waitlistEntryId: candidate.id,
    slotId: slot.id,
    ttlMinutes: config.offerTtlMinutes,
  });
  if (slot.status !== "held") {
    await slotRepository.setStatus(client, slot.id, slot.status, "held");
  }
  await notifyPatient(client, candidate.patient_id, {
    type: "offer_created",
    message:
      `Có khung giờ khám phù hợp: ${describeSlot(slot)}. ` +
      `Vui lòng phản hồi trước ${formatDateTime(offer.expires_at)}.`,
    offerId: offer.id,
  });
  return { outcome: "offered", offerId: offer.id };
}

// Xử lý một sự kiện giải phóng slot (vòng quét). Trả false khi không còn sự kiện.
async function processNextReleasedSlot() {
  return withTransaction(async (client) => {
    const event = await slotEventRepository.claimNextUnprocessed(client);
    if (!event) return false;
    const slot = await slotRepository.findForUpdate(client, event.slot_id);
    // Slot có thể đã được đặt lại hoặc đang giữ cho đề xuất khác trước khi tới lượt xử lý.
    if (slot && slot.status === "available") {
      await offerToNextOrRelease(client, slot);
    }
    await slotEventRepository.markProcessed(client, event.id);
    return true;
  });
}

// Hết hạn một đề xuất (WL-BR-06, WL-BR-09). Trả true nếu đã chuyển sang expired.
async function expireOffer(offerId) {
  const snapshot = await offerRepository.findById(offerId);
  if (!snapshot) return false;
  return withTransaction(async (client) => {
    const slot = await slotRepository.findForUpdate(client, snapshot.slot_id);
    const offer = await offerRepository.findForUpdate(client, offerId);
    if (!offer || offer.status !== "pending" || !offer.is_expired) return false;
    await offerRepository.transition(client, offer.id, "expired");
    await notifyPatient(client, offer.patient_id, {
      type: "offer_expired",
      message: `Đề xuất khung giờ ${describeSlot(slot)} đã hết hạn.`,
      offerId: offer.id,
    });
    await offerToNextOrRelease(client, slot);
    return true;
  });
}

async function listExpiredPendingIds() {
  const rows = await offerRepository.listExpiredPending();
  return rows.map((row) => row.id);
}

function closedOfferError(offer) {
  if (offer.status === "expired") return httpError(409, "Đề xuất đã hết hạn");
  if (offer.status === "cancelled" && ["slot_blocked", "slot_adjusted"].includes(offer.reason)) {
    return httpError(409, "Khung giờ không còn khả dụng");
  }
  return httpError(409, "Đề xuất đã được xử lý");
}

async function loadOwnedOffer(offerId, user) {
  const id = toInt(offerId);
  const snapshot = id ? await offerRepository.findById(id) : null;
  if (!snapshot) throw httpError(404, "Không tìm thấy đề xuất");
  // Kiểm tra quyền sở hữu ở tầng service (WL-BR-13).
  if (snapshot.patient_id !== user.patientId) throw httpError(403, "Không đủ quyền");
  return snapshot;
}

// Chấp nhận đề xuất (WL-BR-08, FR-010, FR-010a). Thứ tự khóa slot → đề xuất.
async function accept({ offerId, user, type }) {
  const snapshot = await loadOwnedOffer(offerId, user);
  const normalizedType = type === "online" ? "online" : "in_person";

  const result = await withTransaction(async (client) => {
    const slot = await slotRepository.findForUpdate(client, snapshot.slot_id);
    const offer = await offerRepository.findForUpdate(client, snapshot.id);
    if (offer.status !== "pending") throw closedOfferError(offer);
    if (offer.is_expired) throw httpError(409, "Đề xuất đã hết hạn");
    if (!slot || slot.status !== "held") throw httpError(409, "Khung giờ không còn khả dụng");

    // Mục chờ đã bị gỡ thì không được tạo lịch hẹn (FR-002, review R-02). Thứ tự khóa slot → đề xuất → mục chờ.
    const entry = await waitlistRepository.findForUpdate(client, offer.waitlist_entry_id);
    if (!entry || entry.status !== "waiting") {
      await offerRepository.transition(client, offer.id, "cancelled", { reason: "entry_removed" });
      await offerToNextOrRelease(client, slot);
      return { entryClosed: true };
    }

    const overlapping = await appointmentRepository.countOverlappingActive(client, {
      patientId: offer.patient_id,
      date: slot.date,
      startTime: slot.start_time,
      endTime: slot.end_time,
      excludeSlotId: slot.id,
    });
    if (overlapping > 0) {
      // BR-02: từ chối và mời người kế tiếp ngay trong giao dịch (AC-02.6).
      await offerRepository.transition(client, offer.id, "declined", { reason: "conflict" });
      await offerToNextOrRelease(client, slot);
      return { conflict: true };
    }

    const appointment = await appointmentRepository.create(client, {
      patientId: offer.patient_id,
      slotId: slot.id,
      type: normalizedType,
    });
    await slotRepository.setStatus(client, slot.id, "held", "booked");
    await offerRepository.transition(client, offer.id, "accepted", { appointmentId: appointment.id });
    // Chỉ mục chờ của chuyên khoa này chuyển scheduled (FR-010a).
    await waitlistRepository.updateStatus(client, offer.waitlist_entry_id, "waiting", "scheduled");
    await notifyPatient(client, offer.patient_id, {
      type: "offer_accepted",
      message: `Bạn đã nhận khung giờ ${describeSlot(slot)}. Lịch đang chờ nhân viên xác nhận.`,
      offerId: offer.id,
    });
    await notifyStaff(client, {
      type: "slot_filled",
      message: `Khung giờ ${describeSlot(slot)} đã được lấp từ danh sách chờ.`,
      offerId: offer.id,
    });
    return { appointmentId: appointment.id };
  });

  if (result.conflict) throw httpError(409, "Bạn đã có lịch trùng giờ");
  if (result.entryClosed) throw httpError(409, "Đề xuất đã được xử lý");
  return {
    offer: await offerRepository.findDetailedById(snapshot.id),
    appointment: await appointmentRepository.findDetailedById(result.appointmentId),
  };
}

// Từ chối đề xuất (WL-BR-09): mời người kế tiếp ngay trong giao dịch.
async function decline({ offerId, user }) {
  const snapshot = await loadOwnedOffer(offerId, user);
  await withTransaction(async (client) => {
    const slot = await slotRepository.findForUpdate(client, snapshot.slot_id);
    const offer = await offerRepository.findForUpdate(client, snapshot.id);
    if (offer.status !== "pending") throw closedOfferError(offer);
    if (offer.is_expired) throw httpError(409, "Đề xuất đã hết hạn");
    await offerRepository.transition(client, offer.id, "declined");
    await offerToNextOrRelease(client, slot);
  });
  return offerRepository.findDetailedById(snapshot.id);
}

async function listMyOffers(patientId) {
  return offerRepository.listForPatient(patientId);
}

async function listOffersForStaff({ status }) {
  if (status && !OFFER_STATUSES.includes(status)) {
    throw httpError(400, "Trạng thái đề xuất không hợp lệ");
  }
  return offerRepository.listForStaff({ status: status || null });
}

module.exports = {
  processNextReleasedSlot,
  expireOffer,
  listExpiredPendingIds,
  accept,
  decline,
  listMyOffers,
  listOffersForStaff,
};
