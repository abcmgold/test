// Day 3 — Activity 2: kiểm thử API end-to-end theo luồng nghiệp vụ.
// Chỉ dùng HTTP API công khai (không SQL trực tiếp); offerEngine.tick() thay cho chờ timer 10 giây.
// Kịch bản: bai-nop/day3/activity2-qa/test-execution-report.md (E2E-01 … E2E-05).
process.env.OFFER_ENGINE_SILENT = "true";

const test = require("node:test");
const assert = require("node:assert/strict");
const { app, migrateAndSeed, pool, offerEngine } = require("../server");

let server;
let baseUrl;

const STAFF = 2;
const AN = { user: 1, patient: 1 };
const LINH = { user: 3, patient: 2 };
const BINH = { user: 4, patient: 3 };
const TIM_MACH = 1;
const BS_HUNG = 1;

async function api(path, { userId, method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (userId) headers["X-Demo-User-Id"] = String(userId);
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: method === "GET" ? undefined : JSON.stringify(body || {}),
  });
  return { status: response.status, body: await response.json() };
}

function vnDate(offsetDays) {
  const date = new Date(Date.now() + offsetDays * 86400000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(date);
}

// Staff tạo slot qua API, chạy vòng quét để tiêu thụ sự kiện "created" khi danh sách chờ còn trống.
async function staffCreatesSlot(startTime = "09:00", endTime = "09:30") {
  const date = vnDate(3);
  const created = await api("/api/slots", {
    userId: STAFF,
    method: "POST",
    body: { doctorId: BS_HUNG, date, startTime, endTime },
  });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  await offerEngine.tick();
  return { id: created.body.data.id, date };
}

async function addToWaitlist(person, priority) {
  const result = await api("/api/waitlist", {
    userId: STAFF,
    method: "POST",
    body: { patientId: person.patient, specializationId: TIM_MACH, priority },
  });
  assert.equal(result.status, 201, JSON.stringify(result.body));
  return result.body.data;
}

// Linh đặt rồi hủy qua API → slot được giải phóng thật.
async function linhBooksAndCancels(slotId) {
  const booked = await api("/api/appointments", { userId: LINH.user, method: "POST", body: { slotId } });
  assert.equal(booked.status, 201, JSON.stringify(booked.body));
  const cancelled = await api(`/api/appointments/${booked.body.data.id}/cancel`, { userId: LINH.user, method: "POST" });
  assert.equal(cancelled.status, 200);
}

async function myPendingOffer(person) {
  const { body } = await api("/api/my-offers", { userId: person.user });
  return body.data.find((offer) => offer.status === "pending") || null;
}

async function isAvailable(slot) {
  const { body } = await api(`/api/doctors/${BS_HUNG}/slots?date=${slot.date}`, { userId: LINH.user });
  return body.data.some((item) => item.id === slot.id);
}

test.before(async () => {
  await migrateAndSeed({ reset: true });
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.beforeEach(async () => {
  await migrateAndSeed({ reset: true });
});

test.after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  await pool.end();
});

test("E2E-01 hủy lịch → đề xuất → chấp nhận → nhân viên xác nhận (luồng chính)", async () => {
  const slot = await staffCreatesSlot();
  const entry = await addToWaitlist(BINH, "urgent");
  await linhBooksAndCancels(slot.id);
  await offerEngine.tick();

  const offer = await myPendingOffer(BINH);
  assert.ok(offer, "Bình phải nhận được đề xuất");
  assert.equal(offer.slotId, slot.id);
  const notes = (await api("/api/notifications", { userId: BINH.user })).body.data;
  assert.ok(notes.some((note) => note.type === "offer_created" && note.offerId === offer.id));

  // Slot đang giữ: không lộ ra cho người khác đặt.
  assert.equal(await isAvailable(slot), false);
  const steal = await api("/api/appointments", { userId: LINH.user, method: "POST", body: { slotId: slot.id } });
  assert.equal(steal.status, 409);

  const accepted = await api(`/api/offers/${offer.id}/accept`, { userId: BINH.user, method: "POST", body: {} });
  assert.equal(accepted.status, 200);
  const appointmentId = accepted.body.data.appointment.id;
  const mine = (await api("/api/my-appointments", { userId: BINH.user })).body.data;
  assert.ok(mine.some((item) => item.id === appointmentId && item.status === "booked"));

  const confirm = await api(`/api/appointments/${appointmentId}/confirm`, { userId: STAFF, method: "POST" });
  assert.equal(confirm.status, 200);
  assert.equal(confirm.body.data.status, "confirmed");

  const scheduled = (await api("/api/waitlist?status=scheduled", { userId: STAFF })).body.data;
  assert.ok(scheduled.some((item) => item.id === entry.id));
  const staffNotes = (await api("/api/notifications", { userId: STAFF })).body.data;
  assert.ok(staffNotes.some((note) => note.type === "slot_filled"));
});

test("E2E-02 chuỗi từ chối → người kế tiếp → hết ứng viên, slot trở lại cho đặt thường", async () => {
  const slot = await staffCreatesSlot();
  await addToWaitlist(BINH, "urgent");
  await addToWaitlist(AN, "normal");
  await linhBooksAndCancels(slot.id);
  await offerEngine.tick();

  const first = await myPendingOffer(BINH);
  assert.equal((await api(`/api/offers/${first.id}/decline`, { userId: BINH.user, method: "POST" })).status, 200);
  const second = await myPendingOffer(AN);
  assert.ok(second, "An phải nhận đề xuất ngay sau khi Bình từ chối");
  assert.equal(await isAvailable(slot), false);

  assert.equal((await api(`/api/offers/${second.id}/decline`, { userId: AN.user, method: "POST" })).status, 200);
  assert.equal(await isAvailable(slot), true);
  const staffNotes = (await api("/api/notifications", { userId: STAFF })).body.data;
  assert.ok(staffNotes.some((note) => note.type === "slot_unfilled"));
  const booked = await api("/api/appointments", { userId: LINH.user, method: "POST", body: { slotId: slot.id } });
  assert.equal(booked.status, 201);
});

test("E2E-03 phân quyền và cô lập dữ liệu giữa bệnh nhân", async () => {
  const slot = await staffCreatesSlot();
  await addToWaitlist(BINH, "urgent");
  await linhBooksAndCancels(slot.id);
  await offerEngine.tick();
  const offer = await myPendingOffer(BINH);

  assert.equal((await api(`/api/offers/${offer.id}/accept`, { userId: LINH.user, method: "POST" })).status, 403);
  assert.equal((await api(`/api/offers/${offer.id}/decline`, { userId: LINH.user, method: "POST" })).status, 403);
  assert.equal((await api(`/api/offers/${offer.id}/accept`, { userId: STAFF, method: "POST" })).status, 403);
  assert.equal((await api("/api/waitlist", { userId: LINH.user })).status, 403);
  assert.equal((await api("/api/offers", { userId: LINH.user })).status, 403);
  assert.equal(
    (await api("/api/waitlist", { userId: LINH.user, method: "POST", body: { patientId: 2, specializationId: 1, priority: "urgent" } })).status,
    403,
  );
  assert.equal((await api("/api/notifications")).status, 401);
  const linhNotes = (await api("/api/notifications", { userId: LINH.user })).body.data;
  assert.equal(linhNotes.some((note) => note.offerId === offer.id), false);
  assert.equal((await api("/api/my-offers", { userId: LINH.user })).body.data.length, 0);
  // Đề xuất vẫn nguyên sau các yêu cầu trái phép.
  assert.equal((await myPendingOffer(BINH)).id, offer.id);
});

test("E2E-04 nhân viên chặn slot đang giữ → đề xuất bị hủy, bệnh nhân không nhận được nữa", async () => {
  const slot = await staffCreatesSlot();
  await addToWaitlist(BINH, "urgent");
  await linhBooksAndCancels(slot.id);
  await offerEngine.tick();
  const offer = await myPendingOffer(BINH);

  const reopen = await api(`/api/slots/${slot.id}`, { userId: STAFF, method: "PUT", body: { status: "available" } });
  assert.equal(reopen.status, 409);
  const block = await api(`/api/slots/${slot.id}`, { userId: STAFF, method: "PUT", body: { status: "booked" } });
  assert.equal(block.status, 200);

  const mine = (await api("/api/my-offers", { userId: BINH.user })).body.data;
  assert.equal(mine.find((item) => item.id === offer.id).status, "cancelled");
  const accept = await api(`/api/offers/${offer.id}/accept`, { userId: BINH.user, method: "POST" });
  assert.equal(accept.status, 409);
  assert.equal(accept.body.error, "Khung giờ không còn khả dụng");
});

test("E2E-05 gỡ bệnh nhân khỏi danh sách chờ khi đang có đề xuất → người kế tiếp được mời", async () => {
  const slot = await staffCreatesSlot();
  const binh = await addToWaitlist(BINH, "urgent");
  await addToWaitlist(AN, "high");
  await linhBooksAndCancels(slot.id);
  await offerEngine.tick();
  const offer = await myPendingOffer(BINH);

  const removed = await api(`/api/waitlist/${binh.id}/remove`, { userId: STAFF, method: "POST" });
  assert.equal(removed.status, 200);
  assert.equal((await api(`/api/offers/${offer.id}/accept`, { userId: BINH.user, method: "POST" })).status, 409);
  await offerEngine.tick();
  assert.equal((await myPendingOffer(AN)).slotId, slot.id);
});
