// Kiểm thử tích hợp danh sách chờ — mỗi test trỏ về Acceptance Criteria
// (bai-nop/day2/ban-code/activity1/AcceptanceCriteria.md, specs/001-waiting-list/quickstart.md).
process.env.OFFER_ENGINE_SILENT = "true";

const test = require("node:test");
const assert = require("node:assert/strict");
const { app, migrateAndSeed, pool, offerEngine } = require("../server");

let server;
let baseUrl;

const STAFF = 2;
// Người dùng demo ↔ bệnh nhân theo seed.
const AN = { user: 1, patient: 1 };
const LINH = { user: 3, patient: 2 };
const BINH = { user: 4, patient: 3 };
const CHI = { user: 5, patient: 4 };
const DUNG = { user: 6, patient: 5 };

const TIM_MACH = 1;
const DA_LIEU = 2;
const BS_HUNG = 1; // Tim mạch
const BS_MAI = 2; // Da liễu
const BS_TUAN = 4; // Tim mạch

// ---------- helpers ----------

async function request(path, { userId, method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (userId) headers["X-Demo-User-Id"] = String(userId);
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? (method === "GET" ? undefined : "{}") : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

async function sql(text, params = []) {
  return (await pool.query(text, params)).rows;
}

const tick = () => offerEngine.tick();

async function createSlot({ doctorId = BS_HUNG, dayOffset = 3, start = "09:00", end = "09:30", status = "available" } = {}) {
  const rows = await sql(
    `insert into slots (doctor_id, date, start_time, end_time, status)
     values ($1, (now() at time zone 'Asia/Ho_Chi_Minh')::date + $2::int, $3, $4, $5)
     returning id, to_char(date, 'YYYY-MM-DD') as date`,
    [doctorId, dayOffset, start, end, status],
  );
  return rows[0];
}

// Slot bắt đầu sau `minutes` phút tính theo giờ Việt Nam.
async function createSlotInMinutes(minutes, doctorId = BS_HUNG) {
  const rows = await sql(
    `with t as (select (now() at time zone 'Asia/Ho_Chi_Minh') + make_interval(mins => $2) as start_at)
     insert into slots (doctor_id, date, start_time, end_time, status)
     select $1, t.start_at::date, t.start_at::time, (t.start_at + interval '10 minutes')::time, 'booked' from t
     returning id`,
    [doctorId, minutes],
  );
  return rows[0];
}

async function bookDirect(patientId, slotId) {
  await sql("update slots set status = 'booked' where id = $1", [slotId]);
  const rows = await sql(
    "insert into appointments (patient_id, slot_id, status) values ($1, $2, 'booked') returning id",
    [patientId, slotId],
  );
  return rows[0].id;
}

// Slot đang có lịch của Linh; Linh hủy qua API → sự kiện giải phóng slot thật (WL-BR-02).
async function freeSlot(options = {}) {
  const slot = await createSlot(options);
  const appointmentId = await bookDirect(LINH.patient, slot.id);
  const cancel = await request(`/api/appointments/${appointmentId}/cancel`, { userId: LINH.user, method: "POST" });
  assert.equal(cancel.status, 200);
  return slot;
}

async function addEntry(person, { specializationId = TIM_MACH, doctorId, priority = "normal", daysAgo } = {}) {
  const result = await request("/api/waitlist", {
    userId: STAFF,
    method: "POST",
    body: { patientId: person.patient, specializationId, doctorId, priority },
  });
  assert.equal(result.status, 201, JSON.stringify(result.body));
  if (daysAgo !== undefined) {
    await sql("update waitlist_entries set created_at = now() - make_interval(days => $2) where id = $1", [
      result.body.data.id,
      daysAgo,
    ]);
  }
  return result.body.data;
}

async function offersForSlot(slotId) {
  return sql(
    `select o.id, o.status, o.reason, o.waitlist_entry_id, we.patient_id,
            extract(epoch from (o.expires_at - o.created_at))::int as ttl_seconds
     from appointment_offers o join waitlist_entries we on we.id = o.waitlist_entry_id
     where o.slot_id = $1 order by o.id`,
    [slotId],
  );
}

async function pendingOffer(slotId) {
  return (await offersForSlot(slotId)).find((offer) => offer.status === "pending") || null;
}

async function slotStatus(slotId) {
  return (await sql("select status from slots where id = $1", [slotId]))[0].status;
}

async function entryStatus(entryId) {
  return (await sql("select status from waitlist_entries where id = $1", [entryId]))[0].status;
}

async function expireNow(offerId) {
  await sql("update appointment_offers set expires_at = now() - interval '1 second' where id = $1", [offerId]);
}

async function notificationsOf(userId) {
  return (await request("/api/notifications", { userId })).body.data;
}

async function activeAppointments(slotId) {
  return sql("select id, patient_id from appointments where slot_id = $1 and status in ('booked','confirmed')", [
    slotId,
  ]);
}

const accept = (person, offerId, type) =>
  request(`/api/offers/${offerId}/accept`, { userId: person.user, method: "POST", body: { type } });
const decline = (person, offerId) => request(`/api/offers/${offerId}/decline`, { userId: person.user, method: "POST" });

// ---------- lifecycle ----------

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

// ---------- US1 / US-05: thêm vào danh sách chờ ----------

test("AC-05.1 staff thêm bệnh nhân vào danh sách chờ ở trạng thái waiting", async () => {
  const { status, body } = await request("/api/waitlist", {
    userId: STAFF,
    method: "POST",
    body: { patientId: BINH.patient, specializationId: TIM_MACH, priority: "urgent", note: "Đau ngực" },
  });
  assert.equal(status, 201);
  assert.equal(body.data.status, "waiting");
  assert.equal(body.data.priority, "urgent");
  assert.equal(body.data.createdBy, STAFF);
  assert.ok(body.data.createdAt);
});

test("AC-05.2 mục chờ chỉ định bác sĩ chỉ được xét cho slot của bác sĩ đó", async () => {
  const entry = await addEntry(BINH, { doctorId: BS_HUNG, priority: "urgent" });
  assert.equal(entry.doctorId, BS_HUNG);
  const other = await freeSlot({ doctorId: BS_TUAN });
  await tick();
  assert.equal(await pendingOffer(other.id), null);
  const own = await freeSlot({ doctorId: BS_HUNG, dayOffset: 4 });
  await tick();
  assert.equal((await pendingOffer(own.id)).patient_id, BINH.patient);
});

test("AC-05.3 không thêm trùng mục chờ cùng chuyên khoa", async () => {
  await addEntry(BINH);
  const { status, body } = await request("/api/waitlist", {
    userId: STAFF,
    method: "POST",
    body: { patientId: BINH.patient, specializationId: TIM_MACH, priority: "high" },
  });
  assert.equal(status, 409);
  assert.equal(body.error, "Bệnh nhân đã có trong danh sách chờ của chuyên khoa này");
});

test("AC-05.4 dữ liệu không hợp lệ bị từ chối 400", async () => {
  const wrongDoctor = await request("/api/waitlist", {
    userId: STAFF,
    method: "POST",
    body: { patientId: BINH.patient, specializationId: DA_LIEU, doctorId: BS_HUNG, priority: "high" },
  });
  assert.equal(wrongDoctor.status, 400);
  const wrongPriority = await request("/api/waitlist", {
    userId: STAFF,
    method: "POST",
    body: { patientId: BINH.patient, specializationId: TIM_MACH, priority: "vip" },
  });
  assert.equal(wrongPriority.status, 400);
  assert.equal((await sql("select count(*)::int as c from waitlist_entries where patient_id = $1 and specialization_id <> 4", [BINH.patient]))[0].c, 0);
});

test("AC-05.5 patient không thêm được mục chờ", async () => {
  const { status } = await request("/api/waitlist", {
    userId: AN.user,
    method: "POST",
    body: { patientId: AN.patient, specializationId: TIM_MACH, priority: "urgent" },
  });
  assert.equal(status, 403);
});

// ---------- US2 / US-06, US-01: chọn ứng viên và gửi đề xuất ----------

test("AC-06.1 hủy lịch → đề xuất cho bệnh nhân Khẩn cấp, hạn 15 phút, slot held", async () => {
  await addEntry(AN, { priority: "high", daysAgo: 5 });
  await addEntry(BINH, { priority: "urgent", daysAgo: 1 });
  const slot = await freeSlot();
  await tick();

  const offers = await offersForSlot(slot.id);
  assert.equal(offers.length, 1);
  assert.equal(offers[0].patient_id, BINH.patient);
  assert.equal(offers[0].ttl_seconds, 15 * 60);
  assert.equal(await slotStatus(slot.id), "held");
  const available = await request("/api/slots/available", { userId: AN.user });
  assert.ok(!available.body.data.some((item) => item.id === slot.id));
});

test("AC-06.2 cùng mức ưu tiên → người đăng ký trước; kích hoạt bằng staff mở lại slot", async () => {
  await addEntry(CHI, { priority: "high", daysAgo: 1 });
  await addEntry(AN, { priority: "high", daysAgo: 3 });
  const slot = await createSlot({ status: "booked" }); // đang bị chặn, không có lịch hẹn
  const reopen = await request(`/api/slots/${slot.id}`, { userId: STAFF, method: "PUT", body: { status: "available" } });
  assert.equal(reopen.status, 200);
  await tick();
  assert.equal((await pendingOffer(slot.id)).patient_id, AN.patient);
});

test("AC-06.3 hai slot cùng giờ → một bệnh nhân chỉ giữ một đề xuất", async () => {
  await addEntry(BINH, { priority: "urgent" });
  await addEntry(AN, { priority: "high" });
  const s1 = await freeSlot({ doctorId: BS_HUNG });
  const s2 = await freeSlot({ doctorId: BS_TUAN });
  await tick();
  assert.equal((await pendingOffer(s1.id)).patient_id, BINH.patient);
  assert.equal((await pendingOffer(s2.id)).patient_id, AN.patient);
});

test("AC-06.4 bỏ qua bệnh nhân đã có lịch trùng giờ", async () => {
  await addEntry(BINH, { priority: "urgent" });
  await addEntry(AN, { priority: "high" });
  const busy = await createSlot({ doctorId: BS_MAI });
  await bookDirect(BINH.patient, busy.id);
  const slot = await freeSlot();
  await tick();
  assert.equal((await pendingOffer(slot.id)).patient_id, AN.patient);
});

test("AC-06.5 slot bắt đầu sau 20 phút → không đề xuất, slot available", async () => {
  await addEntry(BINH, { priority: "urgent" });
  const slot = await createSlotInMinutes(20);
  const appointmentId = await bookDirect(LINH.patient, slot.id);
  await request(`/api/appointments/${appointmentId}/cancel`, { userId: LINH.user, method: "POST" });
  await tick();
  assert.equal((await offersForSlot(slot.id)).length, 0);
  assert.equal(await slotStatus(slot.id), "available");
});

test("AC-06.6 không có ứng viên phù hợp → slot available, staff được thông báo", async () => {
  await addEntry(DUNG, { doctorId: BS_TUAN, priority: "urgent" });
  const slot = await freeSlot({ doctorId: BS_HUNG });
  await tick();
  assert.equal((await offersForSlot(slot.id)).length, 0);
  assert.equal(await slotStatus(slot.id), "available");
  const staffNotes = await notificationsOf(STAFF);
  assert.ok(staffNotes.some((note) => note.type === "slot_unfilled"));
});

test("FR-003a xử lý slot theo thứ tự trở nên khả dụng (quickstart #22)", async () => {
  await addEntry(BINH, { priority: "urgent" });
  await addEntry(AN, { priority: "high" });
  const s1 = await freeSlot({ start: "09:00", end: "09:30" });
  const s2 = await freeSlot({ start: "14:00", end: "14:30" });
  await tick();
  assert.equal((await pendingOffer(s1.id)).patient_id, BINH.patient);
  assert.equal((await pendingOffer(s2.id)).patient_id, AN.patient);
});

test("AC-01.1 bệnh nhân nhận thông báo nêu bác sĩ, ngày giờ và hạn phản hồi", async () => {
  await addEntry(BINH, { priority: "urgent" });
  const slot = await freeSlot();
  await tick();
  const offer = await pendingOffer(slot.id);
  const notes = await notificationsOf(BINH.user);
  const note = notes.find((item) => item.type === "offer_created" && item.offerId === offer.id);
  assert.ok(note);
  assert.match(note.message, /BS\. Phạm Mạnh Hùng/);
  assert.match(note.message, /09:00/);
  assert.match(note.message, /phản hồi trước/);
  const myOffers = await request("/api/my-offers", { userId: BINH.user });
  assert.equal(myOffers.body.data[0].id, offer.id);
});

test("AC-01.3 bệnh nhân khác không thấy thông báo của Bình", async () => {
  await addEntry(BINH, { priority: "urgent" });
  const slot = await freeSlot();
  await tick();
  const offer = await pendingOffer(slot.id);
  const notes = await notificationsOf(AN.user);
  assert.ok(!notes.some((item) => item.offerId === offer.id));
});

test("AC-01.4 ghi thông báo lỗi → hủy cả giao dịch, lần quét sau thử lại", async () => {
  await addEntry(BINH, { priority: "urgent" });
  const slot = await freeSlot();
  await sql("alter table notifications add constraint test_block_insert check (false) not valid");
  try {
    const stats = await tick();
    assert.equal(stats.errors, 1);
    assert.equal((await offersForSlot(slot.id)).length, 0);
    assert.equal(await slotStatus(slot.id), "available");
    const events = await sql("select processed_at from slot_release_events where slot_id = $1", [slot.id]);
    assert.equal(events[0].processed_at, null);
  } finally {
    await sql("alter table notifications drop constraint test_block_insert");
  }
  await tick();
  assert.equal((await pendingOffer(slot.id)).patient_id, BINH.patient);
});

test("AC-08.5 đang giữ đề xuất 09:00 → bị bỏ qua cho slot 09:00 chuyên khoa khác", async () => {
  await addEntry(BINH, { specializationId: TIM_MACH, priority: "urgent" });
  await addEntry(BINH, { specializationId: DA_LIEU, priority: "urgent" });
  await addEntry(AN, { specializationId: DA_LIEU, priority: "normal" });
  const s1 = await freeSlot({ doctorId: BS_HUNG });
  await tick();
  assert.equal((await pendingOffer(s1.id)).patient_id, BINH.patient);
  const s3 = await freeSlot({ doctorId: BS_MAI });
  await tick();
  assert.equal((await pendingOffer(s3.id)).patient_id, AN.patient);
});

test("WL-BR-16 mục chờ đang có đề xuất không được xét cho slot khác (quickstart #19)", async () => {
  await addEntry(BINH, { priority: "urgent" });
  await addEntry(AN, { priority: "normal" });
  const s1 = await freeSlot({ start: "09:00", end: "09:30" });
  await tick();
  const s2 = await freeSlot({ start: "15:00", end: "15:30" });
  await tick();
  assert.equal((await pendingOffer(s1.id)).patient_id, BINH.patient);
  assert.equal((await pendingOffer(s2.id)).patient_id, AN.patient);
});

test("Đồng thời: hai vòng quét song song trên cùng sự kiện → đúng một đề xuất (quickstart #18)", async () => {
  await addEntry(BINH, { priority: "urgent" });
  await addEntry(AN, { priority: "high" });
  const slot = await freeSlot();
  await Promise.all([tick(), tick(), tick()]);
  const offers = await offersForSlot(slot.id);
  assert.equal(offers.filter((offer) => offer.status === "pending").length, 1);
  assert.equal(offers.length, 1);
});

// ---------- US3 / US-02: phản hồi đề xuất ----------

test("AC-02.1 chấp nhận → lịch booked, slot booked, mục chờ scheduled, có thông báo", async () => {
  const entry = await addEntry(BINH, { priority: "urgent" });
  const slot = await freeSlot();
  await tick();
  const offer = await pendingOffer(slot.id);

  const { status, body } = await accept(BINH, offer.id, "online");
  assert.equal(status, 200);
  assert.equal(body.data.appointment.status, "booked");
  assert.equal(body.data.appointment.slotId, slot.id);
  assert.equal(body.data.appointment.type, "online");
  assert.equal(body.data.offer.status, "accepted");
  assert.equal(await slotStatus(slot.id), "booked");
  assert.equal(await entryStatus(entry.id), "scheduled");
  assert.ok((await notificationsOf(BINH.user)).some((note) => note.type === "offer_accepted"));
  assert.ok((await notificationsOf(STAFF)).some((note) => note.type === "slot_filled"));
});

test("AC-02.2 từ chối → người kế tiếp nhận đề xuất ngay, Bình vẫn chờ, không được mời lại slot đó", async () => {
  const binhEntry = await addEntry(BINH, { priority: "urgent" });
  await addEntry(AN, { priority: "high" });
  const slot = await freeSlot();
  await tick();
  const first = await pendingOffer(slot.id);

  const { status, body } = await decline(BINH, first.id);
  assert.equal(status, 200);
  assert.equal(body.data.status, "declined");
  // Chọn người kế tiếp trong cùng giao dịch: slot không lộ ra "available".
  assert.equal(await slotStatus(slot.id), "held");
  assert.equal((await pendingOffer(slot.id)).patient_id, AN.patient);
  assert.equal(await entryStatus(binhEntry.id), "waiting");

  await decline(AN, (await pendingOffer(slot.id)).id);
  assert.equal(await pendingOffer(slot.id), null);
  assert.equal((await offersForSlot(slot.id)).filter((offer) => offer.patient_id === BINH.patient).length, 1);
  assert.equal(await slotStatus(slot.id), "available");
});

test("AC-02.3 không chấp nhận / từ chối được đề xuất của người khác", async () => {
  await addEntry(BINH, { priority: "urgent" });
  const slot = await freeSlot();
  await tick();
  const offer = await pendingOffer(slot.id);
  assert.equal((await accept(AN, offer.id)).status, 403);
  assert.equal((await decline(AN, offer.id)).status, 403);
  assert.equal((await pendingOffer(slot.id)).id, offer.id);
  assert.equal((await activeAppointments(slot.id)).length, 0);
});

test("AC-02.4 chấp nhận đề xuất đã quá hạn → 409, không tạo lịch", async () => {
  await addEntry(BINH, { priority: "urgent" });
  const slot = await freeSlot();
  await tick();
  const offer = await pendingOffer(slot.id);
  await expireNow(offer.id);
  const { status, body } = await accept(BINH, offer.id);
  assert.equal(status, 409);
  assert.equal(body.error, "Đề xuất đã hết hạn");
  assert.equal((await activeAppointments(slot.id)).length, 0);
});

test("AC-02.5 / AC-01.2 staff chặn slot đang giữ → đề xuất bị hủy, bệnh nhân được báo, chấp nhận bị từ chối", async () => {
  const entry = await addEntry(BINH, { priority: "urgent" });
  const slot = await freeSlot();
  await tick();
  const offer = await pendingOffer(slot.id);

  const block = await request(`/api/slots/${slot.id}`, { userId: STAFF, method: "PUT", body: { status: "booked" } });
  assert.equal(block.status, 200);
  assert.equal(block.body.data.status, "booked");
  const [after] = await offersForSlot(slot.id);
  assert.equal(after.status, "cancelled");
  assert.equal(after.reason, "slot_blocked");
  assert.ok((await notificationsOf(BINH.user)).some((note) => note.type === "offer_cancelled"));

  const { status, body } = await accept(BINH, offer.id);
  assert.equal(status, 409);
  assert.equal(body.error, "Khung giờ không còn khả dụng");
  assert.equal(await entryStatus(entry.id), "waiting");
});

test("AC-02.6 phát sinh lịch trùng giờ → 409, đề xuất declined, mời người kế tiếp", async () => {
  await addEntry(BINH, { priority: "urgent" });
  await addEntry(AN, { priority: "high" });
  const slot = await freeSlot();
  await tick();
  const offer = await pendingOffer(slot.id);

  const other = await createSlot({ doctorId: BS_MAI });
  const booking = await request("/api/appointments", {
    userId: BINH.user,
    method: "POST",
    body: { slotId: other.id },
  });
  assert.equal(booking.status, 201);

  const { status, body } = await accept(BINH, offer.id);
  assert.equal(status, 409);
  assert.equal(body.error, "Bạn đã có lịch trùng giờ");
  const offers = await offersForSlot(slot.id);
  assert.equal(offers[0].status, "declined");
  assert.equal(offers[0].reason, "conflict");
  assert.equal((await pendingOffer(slot.id)).patient_id, AN.patient);
});

// ---------- US4 / US-07: hết hạn ----------

test("AC-07.1 đề xuất quá hạn → expired, người kế tiếp nhận đề xuất mới", async () => {
  await addEntry(BINH, { priority: "urgent" });
  await addEntry(AN, { priority: "high" });
  const slot = await freeSlot();
  await tick();
  const first = await pendingOffer(slot.id);
  await expireNow(first.id);
  const stats = await tick();
  assert.equal(stats.expired, 1);
  const offers = await offersForSlot(slot.id);
  assert.equal(offers[0].status, "expired");
  assert.equal((await pendingOffer(slot.id)).patient_id, AN.patient);
  assert.ok((await notificationsOf(BINH.user)).some((note) => note.type === "offer_expired"));
});

test("AC-07.2 mọi ứng viên từ chối / hết hạn → slot available, staff được báo", async () => {
  await addEntry(BINH, { priority: "urgent" });
  await addEntry(AN, { priority: "high" });
  const slot = await freeSlot();
  await tick();
  await expireNow((await pendingOffer(slot.id)).id);
  await tick();
  await decline(AN, (await pendingOffer(slot.id)).id);
  assert.equal(await pendingOffer(slot.id), null);
  assert.equal(await slotStatus(slot.id), "available");
  assert.ok((await notificationsOf(STAFF)).some((note) => note.type === "slot_unfilled"));
});

test("AC-07.3 đổi thời gian phản hồi chỉ áp dụng cho đề xuất tạo sau", async () => {
  await addEntry(BINH, { priority: "urgent" });
  await addEntry(AN, { priority: "high" });
  const slot = await freeSlot();
  await tick();
  const first = await pendingOffer(slot.id);
  assert.equal(first.ttl_seconds, 15 * 60);

  const previous = process.env.OFFER_TTL_MINUTES;
  process.env.OFFER_TTL_MINUTES = "10";
  try {
    await expireNow(first.id);
    await tick();
  } finally {
    if (previous === undefined) delete process.env.OFFER_TTL_MINUTES;
    else process.env.OFFER_TTL_MINUTES = previous;
  }
  // Đề xuất đầu đã được kiểm tra hạn 15 phút trước khi đổi cấu hình (expireNow sửa expires_at của nó).
  const offers = await offersForSlot(slot.id);
  assert.equal(offers.length, 2);
  assert.equal(offers[1].patient_id, AN.patient);
  assert.equal(offers[1].ttl_seconds, 10 * 60);
});

test("AC-07.4 hết hạn khi khung giờ còn dưới 30 phút → không mời tiếp, slot available", async () => {
  await addEntry(BINH, { priority: "urgent" });
  await addEntry(AN, { priority: "high" });
  const slot = await createSlotInMinutes(90);
  const appointmentId = await bookDirect(LINH.patient, slot.id);
  await request(`/api/appointments/${appointmentId}/cancel`, { userId: LINH.user, method: "POST" });
  await tick();
  const first = await pendingOffer(slot.id);
  assert.ok(first);
  // Khung giờ dời sát lại còn 25 phút (sửa trực tiếp để không kích hoạt luồng đổi giờ).
  await sql(
    `update slots set
       date = ((now() at time zone 'Asia/Ho_Chi_Minh') + interval '25 minutes')::date,
       start_time = ((now() at time zone 'Asia/Ho_Chi_Minh') + interval '25 minutes')::time,
       end_time = ((now() at time zone 'Asia/Ho_Chi_Minh') + interval '35 minutes')::time
     where id = $1`,
    [slot.id],
  );
  await expireNow(first.id);
  await tick();
  assert.equal(await pendingOffer(slot.id), null);
  assert.equal(await slotStatus(slot.id), "available");
});

test("AC-07.5 chấp nhận đúng lúc hết hạn → chỉ một kết quả có hiệu lực", async () => {
  for (let round = 0; round < 3; round += 1) {
    await migrateAndSeed({ reset: true });
    await addEntry(BINH, { priority: "urgent" });
    const slot = await freeSlot();
    await tick();
    const offer = await pendingOffer(slot.id);
    await sql("update appointment_offers set expires_at = now() + interval '150 milliseconds' where id = $1", [
      offer.id,
    ]);
    await new Promise((resolve) => setTimeout(resolve, 140));
    const [acceptResult] = await Promise.all([accept(BINH, offer.id), tick()]);
    // Lượt quét đồng thời có thể đã lấy danh sách trước thời điểm hết hạn; lượt kế tiếp xử lý nốt (FR-012: ≤ 60 giây).
    await new Promise((resolve) => setTimeout(resolve, 20));
    await tick();

    const [finalOffer] = await offersForSlot(slot.id);
    const active = await activeAppointments(slot.id);
    assert.ok(active.length <= 1);
    if (acceptResult.status === 200) {
      assert.equal(finalOffer.status, "accepted");
      assert.equal(active.length, 1);
    } else {
      assert.equal(acceptResult.status, 409);
      assert.equal(finalOffer.status, "expired");
      assert.equal(active.length, 0);
    }
  }
});

// ---------- US6 / US-08: xung đột lịch ----------

test("AC-08.1 không đặt trực tiếp được slot đang giữ cho đề xuất", async () => {
  await addEntry(BINH, { priority: "urgent" });
  const slot = await freeSlot();
  await tick();
  const { status, body } = await request("/api/appointments", {
    userId: AN.user,
    method: "POST",
    body: { slotId: slot.id },
  });
  assert.equal(status, 409);
  assert.equal(body.error, "Khung giờ đã được đặt");
  assert.equal((await activeAppointments(slot.id)).length, 0);
});

test("AC-08.2 chấp nhận hai lần đồng thời → một lịch hẹn, yêu cầu còn lại 409", async () => {
  await addEntry(BINH, { priority: "urgent" });
  const slot = await freeSlot();
  await tick();
  const offer = await pendingOffer(slot.id);
  const results = await Promise.all([accept(BINH, offer.id), accept(BINH, offer.id)]);
  assert.deepEqual(results.map((item) => item.status).sort(), [200, 409]);
  assert.equal(results.find((item) => item.status === 409).body.error, "Đề xuất đã được xử lý");
  assert.equal((await activeAppointments(slot.id)).length, 1);
});

test("AC-08.3 giữ hai đề xuất khác chuyên khoa, khác giờ → nhận được cả hai (Q20)", async () => {
  const tim = await addEntry(BINH, { specializationId: TIM_MACH, priority: "urgent" });
  const da = await addEntry(BINH, { specializationId: DA_LIEU, priority: "urgent" });
  const s1 = await freeSlot({ doctorId: BS_HUNG, start: "09:00", end: "09:30" });
  const s2 = await freeSlot({ doctorId: BS_MAI, start: "14:00", end: "14:30" });
  await tick();
  const o1 = await pendingOffer(s1.id);
  const o2 = await pendingOffer(s2.id);
  assert.equal(o1.patient_id, BINH.patient);
  assert.equal(o2.patient_id, BINH.patient);
  assert.equal((await accept(BINH, o1.id)).status, 200);
  assert.equal((await accept(BINH, o2.id)).status, 200);
  assert.equal(await entryStatus(tim.id), "scheduled");
  assert.equal(await entryStatus(da.id), "scheduled");
});

test("AC-08.4 nhận lịch Tim mạch → mục chờ Da liễu vẫn waiting (Q21)", async () => {
  const tim = await addEntry(BINH, { specializationId: TIM_MACH, priority: "urgent" });
  const da = await addEntry(BINH, { specializationId: DA_LIEU, priority: "urgent" });
  const slot = await freeSlot({ doctorId: BS_HUNG });
  await tick();
  assert.equal((await accept(BINH, (await pendingOffer(slot.id)).id)).status, 200);
  assert.equal(await entryStatus(tim.id), "scheduled");
  assert.equal(await entryStatus(da.id), "waiting");
});

test("AC-06.7 mở lại slot đang giữ cho đề xuất → 409, đề xuất giữ nguyên", async () => {
  await addEntry(BINH, { priority: "urgent" });
  const slot = await freeSlot();
  await tick();
  const offer = await pendingOffer(slot.id);
  const { status, body } = await request(`/api/slots/${slot.id}`, {
    userId: STAFF,
    method: "PUT",
    body: { status: "available" },
  });
  assert.equal(status, 409);
  assert.equal(body.error, "Khung giờ đang giữ cho đề xuất");
  assert.equal((await pendingOffer(slot.id)).id, offer.id);
  assert.equal(await slotStatus(slot.id), "held");
});

test("AC-06.8 đổi giờ slot đang giữ → hủy đề xuất, slot available, xét lại với giờ mới", async () => {
  await addEntry(BINH, { priority: "urgent" });
  await addEntry(AN, { priority: "high" });
  const slot = await freeSlot();
  await tick();
  const { status, body } = await request(`/api/slots/${slot.id}`, {
    userId: STAFF,
    method: "PUT",
    body: { startTime: "10:00", endTime: "10:30" },
  });
  assert.equal(status, 200);
  assert.equal(body.data.status, "available");
  assert.equal(body.data.startTime, "10:00");
  const [first] = await offersForSlot(slot.id);
  assert.equal(first.status, "cancelled");
  assert.equal(first.reason, "slot_adjusted");
  assert.ok((await notificationsOf(BINH.user)).some((note) => note.type === "offer_cancelled"));

  await tick();
  assert.equal((await pendingOffer(slot.id)).patient_id, AN.patient);
});

// ---------- US5 / US-09 + FR-002: theo dõi, gỡ mục chờ ----------

test("AC-09.1 staff xem danh sách chờ theo thứ tự xét", async () => {
  await addEntry(AN, { priority: "high", daysAgo: 2 });
  await addEntry(BINH, { priority: "urgent", daysAgo: 1 });
  await addEntry(CHI, { priority: "high", daysAgo: 3 });
  const { status, body } = await request(`/api/waitlist?specializationId=${TIM_MACH}`, { userId: STAFF });
  assert.equal(status, 200);
  assert.deepEqual(
    body.data.map((entry) => entry.patientId),
    [BINH.patient, CHI.patient, AN.patient],
  );
  assert.ok(body.data.every((entry) => entry.priority && entry.createdAt));
});

test("AC-09.2 staff lọc đề xuất theo trạng thái", async () => {
  await addEntry(BINH, { priority: "urgent" });
  await addEntry(AN, { priority: "high" });
  const slot = await freeSlot();
  await tick();
  await expireNow((await pendingOffer(slot.id)).id);
  await tick();
  const { status, body } = await request("/api/offers?status=expired", { userId: STAFF });
  assert.equal(status, 200);
  assert.equal(body.data.length, 1);
  assert.equal(body.data[0].status, "expired");
  assert.equal(body.data[0].patientName, "Lê Quang Huy");
  assert.equal(body.data[0].slotId, slot.id);
  assert.ok(body.data[0].date && body.data[0].startTime);
});

test("AC-09.3 patient không xem được danh sách chờ của nhân viên", async () => {
  assert.equal((await request("/api/waitlist", { userId: AN.user })).status, 403);
  assert.equal((await request("/api/offers", { userId: AN.user })).status, 403);
});

test("FR-002 gỡ mục chờ đang có đề xuất → hủy đề xuất, mời người kế tiếp; gỡ lại → 409", async () => {
  const an = await addEntry(AN, { priority: "urgent" });
  await addEntry(CHI, { priority: "high" });
  const slot = await freeSlot();
  await tick();
  assert.equal((await pendingOffer(slot.id)).patient_id, AN.patient);

  const removed = await request(`/api/waitlist/${an.id}/remove`, { userId: STAFF, method: "POST" });
  assert.equal(removed.status, 200);
  assert.equal(removed.body.data.status, "removed");
  const [first] = await offersForSlot(slot.id);
  assert.equal(first.status, "cancelled");
  assert.equal(first.reason, "entry_removed");
  assert.equal(await slotStatus(slot.id), "available");

  await tick();
  assert.equal((await pendingOffer(slot.id)).patient_id, CHI.patient);

  const again = await request(`/api/waitlist/${an.id}/remove`, { userId: STAFF, method: "POST" });
  assert.equal(again.status, 409);
});

// ---------- Day 3 code review: R-01 / R-02 ----------

test("R-02 mục chờ đã bị gỡ nhưng đề xuất còn pending → chấp nhận bị từ chối, không tạo lịch, mời người kế tiếp", async () => {
  const binh = await addEntry(BINH, { priority: "urgent" });
  await addEntry(CHI, { priority: "high" });
  const slot = await freeSlot();
  await tick();
  const offer = await pendingOffer(slot.id);
  assert.equal(offer.patient_id, BINH.patient);
  // Mô phỏng hậu quả của race R-01: mục chờ removed trong khi đề xuất vẫn pending.
  await sql("update waitlist_entries set status = 'removed' where id = $1", [binh.id]);

  const { status, body } = await accept(BINH, offer.id);
  assert.equal(status, 409);
  assert.equal(body.error, "Đề xuất đã được xử lý");
  assert.equal((await activeAppointments(slot.id)).length, 0);
  const [first] = await offersForSlot(slot.id);
  assert.equal(first.status, "cancelled");
  assert.equal(first.reason, "entry_removed");
  assert.equal(await slotStatus(slot.id), "held");
  assert.equal((await pendingOffer(slot.id)).patient_id, CHI.patient);
});

test("R-01 gỡ mục chờ song song với vòng quét → không còn đề xuất pending cho mục đã gỡ", async () => {
  for (let round = 0; round < 5; round += 1) {
    await migrateAndSeed({ reset: true });
    const an = await addEntry(AN, { priority: "urgent" });
    const slot = await freeSlot();
    const [removed] = await Promise.all([
      request(`/api/waitlist/${an.id}/remove`, { userId: STAFF, method: "POST" }),
      tick(),
    ]);
    assert.equal(removed.status, 200);
    assert.equal(await entryStatus(an.id), "removed");
    const pendingForRemoved = (await offersForSlot(slot.id)).filter(
      (offer) => offer.status === "pending" && offer.waitlist_entry_id === an.id,
    );
    assert.equal(pendingForRemoved.length, 0);
  }
});
