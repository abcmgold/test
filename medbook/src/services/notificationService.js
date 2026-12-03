const notificationRepository = require("../repositories/notificationRepository");
const { httpError } = require("../errors");

// Patient chỉ thấy thông báo của mình; staff thấy thêm thông báo chung của vai trò (WL-BR-13, FR-016).
async function listMyNotifications({ user, since }) {
  let sinceValue = null;
  if (since) {
    const parsed = new Date(since);
    if (Number.isNaN(parsed.getTime())) throw httpError(400, "Tham số since không hợp lệ");
    sinceValue = parsed.toISOString();
  }
  return notificationRepository.listForUser({ userId: user.id, role: user.role, since: sinceValue });
}

module.exports = { listMyNotifications };
