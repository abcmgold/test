const { getClient } = require("../db/pool");
const waitlistRepository = require("../repositories/waitlistRepository");
const offerRepository = require("../repositories/offerRepository");
const slotRepository = require("../repositories/slotRepository");
const slotEventRepository = require("../repositories/slotEventRepository");
const notificationRepository = require("../repositories/notificationRepository");
const { toInt, required } = require("../utils/validate");
const { describeSlot } = require("../utils/format");
const { httpError } = require("../errors");

// 3 mức Khẩn cấp > Cao > Thường (Q2, WL-BR-01).
const PRIORITY_VALUES = { urgent: 3, high: 2, normal: 1 };
const ENTRY_STATUSES = ["waiting", "scheduled", "removed"];

async function addEntry({ patientId, specializationId, doctorId, priority, note, user }) {
  const normalizedPatientId = toInt(required(patientId, "patientId"));
  const normalizedSpecializationId = toInt(required(specializationId, "specializationId"));
  const normalizedDoctorId = doctorId === undefined || doctorId === null || doctorId === "" ? null : toInt(doctorId);
  const priorityValue = PRIORITY_VALUES[priority];

  if (!normalizedPatientId || !normalizedSpecializationId) {
    throw httpError(400, "Bệnh nhân hoặc chuyên khoa không hợp lệ");
  }
  if (doctorId !== undefined && doctorId !== null && doctorId !== "" && !normalizedDoctorId) {
    throw httpError(400, "Bác sĩ không hợp lệ");
  }
  if (!priorityValue) {
    throw httpError(400, "Mức ưu tiên phải là Khẩn cấp, Cao hoặc Thường");
  }
  const normalizedNote = note ? String(note).trim() : null;
  if (normalizedNote && normalizedNote.length > 500) {
    throw httpError(400, "Ghi chú tối đa 500 ký tự");
  }

  if (!(await waitlistRepository.findPatient(normalizedPatientId))) {
    throw httpError(404, "Không tìm thấy bệnh nhân");
  }
  if (!(await waitlistRepository.findSpecialization(normalizedSpecializationId))) {
    throw httpError(404, "Không tìm thấy chuyên khoa");
  }
  if (normalizedDoctorId) {
    const doctor = await waitlistRepository.findDoctor(normalizedDoctorId);
    if (!doctor) throw httpError(404, "Không tìm thấy bác sĩ");
    if (doctor.specializationId !== normalizedSpecializationId) {
      throw httpError(400, "Bác sĩ không thuộc chuyên khoa đã chọn");
    }
  }

  let created;
  try {
    created = await waitlistRepository.create({
      patientId: normalizedPatientId,
      specializationId: normalizedSpecializationId,
      doctorId: normalizedDoctorId,
      priority: priorityValue,
      note: normalizedNote || null,
      createdBy: user.id,
    });
  } catch (error) {
    if (error.code === "23505") {
      throw httpError(409, "Bệnh nhân đã có trong danh sách chờ của chuyên khoa này");
    }
    throw error;
  }
  return waitlistRepository.findDetailedById(created.id);
}

async function listEntries({ specializationId, status }) {
  const normalizedStatus = status || "waiting";
  if (normalizedStatus !== "all" && !ENTRY_STATUSES.includes(normalizedStatus)) {
    throw httpError(400, "Trạng thái mục chờ không hợp lệ");
  }
  return waitlistRepository.listOrdered({
    specializationId: toInt(specializationId),
    status: normalizedStatus === "all" ? null : normalizedStatus,
  });
}

// Gỡ mục chờ (FR-002). Mục đang có đề xuất: hủy đề xuất, nhả slot, ghi sự kiện để vòng quét mời người kế tiếp.
// Thứ tự khóa: slot → mục chờ → đề xuất (Constitution V).
async function removeEntry({ id }) {
  const entryId = toInt(id);
  const existing = entryId ? await waitlistRepository.findDetailedById(entryId) : null;
  if (!existing) throw httpError(404, "Không tìm thấy mục chờ");

  // Đề xuất có thể được Offer Engine tạo giữa lúc đọc và lúc khóa (review R-01):
  // kiểm tra lại trong giao dịch, lệch thì làm lại để giữ đúng thứ tự khóa slot → mục chờ.
  for (let attempt = 1; ; attempt += 1) {
    const outcome = await removeEntryOnce(entryId);
    if (outcome !== RETRY) break;
    if (attempt >= MAX_REMOVE_ATTEMPTS) throw httpError(409, "Mục chờ đang được xử lý, vui lòng thử lại");
  }

  return waitlistRepository.findDetailedById(entryId);
}

const RETRY = Symbol("retry");
const MAX_REMOVE_ATTEMPTS = 3;

async function removeEntryOnce(entryId) {
  const client = await getClient();
  try {
    await client.query("begin");
    const pending = await offerRepository.findPendingByEntry(entryId);
    const slot = pending ? await slotRepository.findForUpdate(client, pending.slot_id) : null;

    const entry = await waitlistRepository.findForUpdate(client, entryId);
    const current = await offerRepository.findPendingByEntry(entryId, client);
    if ((current && current.slot_id) !== (slot && slot.id)) {
      await client.query("rollback");
      return RETRY;
    }
    const removed = await waitlistRepository.updateStatus(client, entryId, "waiting", "removed");
    if (!entry || !removed) throw httpError(409, "Mục chờ không còn ở trạng thái chờ");

    if (slot) {
      const offer = await offerRepository.findPendingBySlot(client, slot.id);
      if (offer && offer.waitlist_entry_id === entryId) {
        await offerRepository.transition(client, offer.id, "cancelled", { reason: "entry_removed" });
        const userId = await waitlistRepository.findUserIdByPatientId(client, offer.patient_id);
        if (userId) {
          await notificationRepository.insertForUser(client, {
            userId,
            type: "offer_cancelled",
            message: `Đề xuất khung giờ ${describeSlot(slot)} đã bị hủy do bạn được gỡ khỏi danh sách chờ.`,
            offerId: offer.id,
          });
        }
        await slotRepository.setStatus(client, slot.id, "held", "available");
        await slotEventRepository.insert(client, { slotId: slot.id, reason: "offer_closed" });
      }
    }
    await client.query("commit");
    return "done";
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { addEntry, listEntries, removeEntry };
