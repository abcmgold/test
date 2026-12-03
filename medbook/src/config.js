// Tham số cấu hình danh sách chờ (WL-BR-06, WL-BR-10, WL-BR-14).
// Đọc lại biến môi trường mỗi lần truy cập: đổi giá trị chỉ ảnh hưởng đề xuất tạo sau đó (AC-07.3).

function positiveInt(name, fallback) {
  const value = Number.parseInt(process.env[name], 10);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

const config = {
  get offerTtlMinutes() {
    return positiveInt("OFFER_TTL_MINUTES", 15);
  },
  get offerMinLeadMinutes() {
    return positiveInt("OFFER_MIN_LEAD_MINUTES", 30);
  },
  get offerEngineIntervalMs() {
    return positiveInt("OFFER_ENGINE_INTERVAL_MS", 10000);
  },
};

module.exports = config;
