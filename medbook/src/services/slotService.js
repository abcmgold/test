const { getClient } = require("../db/pool");
const slotRepository = require("../repositories/slotRepository");
const appointmentRepository = require("../repositories/appointmentRepository");
const slotEventRepository = require("../repositories/slotEventRepository");
const offerRepository = require("../repositories/offerRepository");
const waitlistRepository = require("../repositories/waitlistRepository");
const notificationRepository = require("../repositories/notificationRepository");
const { toInt, required } = require("../utils/validate");
const { describeSlot } = require("../utils/format");
const { httpError } = require("../errors");

function normalizeStatus(status) {
  if (!status) return undefined;
  if (!["available", "booked"].includes(status)) {
    throw httpError(400, "Trạng thái slot không hợp lệ");
  }
  return status;
}

async function withTransaction(work) {
  const client = await getClient();
  try {
    await client.query("begin");
    const result = await work(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

async function listManageableSlots({ date }) {
  return slotRepository.listAllUpcoming({ date });
}

async function createSlot({ doctorId, date, startTime, endTime }) {
  const values = {
    doctorId: toInt(required(doctorId, "doctorId")),
    date: required(date, "date"),
    startTime: required(startTime, "startTime"),
    endTime: required(endTime, "endTime"),
    status: "available",
  };
  const created = await withTransaction(async (client) => {
    const row = await slotRepository.createSlotTx(client, values);
    // Slot mới cũng kích hoạt danh sách chờ (research.md R9).
    await slotEventRepository.insert(client, { slotId: row.id, reason: "created" });
    return row;
  });
  return slotRepository.findDetailedById(created.id);
}

// Hủy đề xuất đang giữ slot và báo bệnh nhân (WL-BR-11). Chỉ gọi repository (Constitution III).
async function cancelPendingOffer(client, slot, reason, message) {
  const offer = await offerRepository.findPendingBySlot(client, slot.id);
  if (!offer) return;
  await offerRepository.transition(client, offer.id, "cancelled", { reason });
  const userId = await waitlistRepository.findUserIdByPatientId(client, offer.patient_id);
  if (userId) {
    await notificationRepository.insertForUser(client, {
      userId,
      type: "offer_cancelled",
      message,
      offerId: offer.id,
    });
  }
}

async function updateSlot({ id, startTime, endTime, status }) {
  const slotId = toInt(id);
  const normalizedStatus = normalizeStatus(status);
  const timeChanged = Boolean(startTime || endTime);

  await withTransaction(async (client) => {
    const slot = await slotRepository.findForUpdate(client, slotId);
    if (!slot) throw httpError(404, "Không tìm thấy khung giờ");

    // Mở lại slot đang có lịch hẹn sẽ khiến slots.status lệch với appointments,
    // và người đặt tiếp theo va vào unique index rồi nhận lỗi 500 khó hiểu.
    if (normalizedStatus === "available") {
      const active = await appointmentRepository.countActiveBySlot(slotId);
      if (active > 0) {
        throw httpError(409, "Không thể mở lại khung giờ đang có lịch hẹn");
      }
      // Không nhả slot đang giữ cho đề xuất còn hiệu lực (WL-BR-07, AC-06.7).
      if (slot.status === "held") {
        throw httpError(409, "Khung giờ đang giữ cho đề xuất");
      }
    }

    let nextStatus = normalizedStatus;
    let releaseReason = null;

    if (slot.status === "held" && normalizedStatus === "booked") {
      // Bác sĩ thay đổi lịch làm việc: chặn slot → hủy đề xuất (WL-BR-11, AC-02.5).
      await cancelPendingOffer(
        client,
        slot,
        "slot_blocked",
        `Khung giờ ${describeSlot(slot)} không còn khả dụng; đề xuất đã bị hủy.`,
      );
    } else if (slot.status === "held" && timeChanged) {
      // Đổi giờ slot đang giữ: hủy đề xuất, nhả slot, xét lại ứng viên với giờ mới (R12, AC-06.8).
      await cancelPendingOffer(
        client,
        slot,
        "slot_adjusted",
        `Khung giờ ${describeSlot(slot)} đã được điều chỉnh; đề xuất đã bị hủy.`,
      );
      nextStatus = "available";
      releaseReason = "offer_closed";
    } else if (slot.status === "booked" && normalizedStatus === "available") {
      releaseReason = "reopened";
    }

    await slotRepository.updateSlotTx(client, { id: slotId, startTime, endTime, status: nextStatus });
    if (releaseReason) {
      await slotEventRepository.insert(client, { slotId, reason: releaseReason });
    }
  });

  return slotRepository.findDetailedById(slotId);
}

module.exports = { listManageableSlots, createSlot, updateSlot };
