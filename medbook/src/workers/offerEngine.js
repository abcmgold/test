// Offer Engine — vòng quét trong cùng tiến trình (plan.md, research.md R1/R4).
// CSDL là nguồn sự thật duy nhất; chạy nhiều bản vẫn đúng nhờ khóa dòng và skip locked.
const config = require("../config");
const offerService = require("../services/offerService");

const MAX_EVENTS_PER_TICK = 200;

let timer = null;
let running = false;

function logError(message, error) {
  if (process.env.OFFER_ENGINE_SILENT === "true") return;
  console.error(`[offerEngine] ${message}:`, error.message);
}

// Một lượt quét: hết hạn đề xuất trước, rồi xử lý sự kiện giải phóng slot theo thứ tự phát sinh.
async function tick() {
  const stats = { expired: 0, processed: 0, errors: 0 };

  const dueIds = await offerService.listExpiredPendingIds();
  for (const id of dueIds) {
    try {
      if (await offerService.expireOffer(id)) stats.expired += 1;
    } catch (error) {
      stats.errors += 1;
      logError(`không xử lý được hết hạn đề xuất ${id}`, error);
    }
  }

  for (let index = 0; index < MAX_EVENTS_PER_TICK; index += 1) {
    try {
      const handled = await offerService.processNextReleasedSlot();
      if (!handled) break;
      stats.processed += 1;
    } catch (error) {
      // Giao dịch đã hủy; sự kiện chưa được đánh dấu nên lượt quét sau sẽ thử lại (AC-01.4).
      stats.errors += 1;
      logError("không xử lý được sự kiện giải phóng slot", error);
      break;
    }
  }

  return stats;
}

function start() {
  if (timer) return;
  timer = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      await tick();
    } catch (error) {
      logError("lượt quét lỗi", error);
    } finally {
      running = false;
    }
  }, config.offerEngineIntervalMs);
  timer.unref();
}

function stop() {
  if (timer) clearInterval(timer);
  timer = null;
}

module.exports = { tick, start, stop };
