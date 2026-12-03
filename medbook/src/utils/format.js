// Định dạng thời gian theo giờ Việt Nam cho nội dung thông báo.

const TIME_ZONE = "Asia/Ho_Chi_Minh";

function formatDate(isoDate) {
  const [year, month, day] = String(isoDate).split("-");
  return `${day}/${month}/${year}`;
}

function formatDateTime(value) {
  const date = value instanceof Date ? value : new Date(value);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type) => parts.find((part) => part.type === type).value;
  return `${get("hour")}:${get("minute")} ${get("day")}/${get("month")}/${get("year")}`;
}

// slot: dòng trả về từ slotRepository.findForUpdate
function describeSlot(slot) {
  return `${slot.doctor_name}, ${slot.start_time}–${slot.end_time} ngày ${formatDate(slot.date)}`;
}

module.exports = { formatDate, formatDateTime, describeSlot };
