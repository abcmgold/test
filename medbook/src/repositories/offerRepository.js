const { query } = require("../db/pool");

function iso(column) {
  return `to_char(${column} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;
}

function offerSelect(where = "", orderBy = "o.created_at desc, o.id desc") {
  return `
    select
      o.id,
      o.status,
      o.reason,
      o.waitlist_entry_id as "waitlistEntryId",
      we.patient_id as "patientId",
      p.name as "patientName",
      o.slot_id as "slotId",
      d.name as "doctorName",
      d.room,
      sp.name as specialization,
      to_char(s.date, 'YYYY-MM-DD') as date,
      to_char(s.start_time, 'HH24:MI') as "startTime",
      to_char(s.end_time, 'HH24:MI') as "endTime",
      o.appointment_id as "appointmentId",
      ${iso("o.created_at")} as "createdAt",
      ${iso("o.expires_at")} as "expiresAt",
      ${iso("o.responded_at")} as "respondedAt"
    from appointment_offers o
    join waitlist_entries we on we.id = o.waitlist_entry_id
    join patients p on p.id = we.patient_id
    join slots s on s.id = o.slot_id
    join doctors d on d.id = s.doctor_id
    join specializations sp on sp.id = d.specialization_id
    ${where}
    order by ${orderBy}
  `;
}

async function create(client, { waitlistEntryId, slotId, ttlMinutes }) {
  const result = await client.query(
    `insert into appointment_offers (waitlist_entry_id, slot_id, expires_at)
     values ($1, $2, now() + make_interval(mins => $3))
     returning id, expires_at`,
    [waitlistEntryId, slotId, ttlMinutes],
  );
  return result.rows[0];
}

// Đọc không khóa — chỉ để biết slot cần khóa trước (thứ tự khóa slot → offer).
async function findById(id) {
  const rows = await query(
    `select o.id, o.slot_id, o.status, o.waitlist_entry_id, we.patient_id
     from appointment_offers o
     join waitlist_entries we on we.id = o.waitlist_entry_id
     where o.id = $1`,
    [id],
  );
  return rows[0] || null;
}

async function findForUpdate(client, id) {
  const result = await client.query(
    `select o.id, o.slot_id, o.status, o.reason, o.waitlist_entry_id,
            o.expires_at <= now() as is_expired,
            we.patient_id
     from appointment_offers o
     join waitlist_entries we on we.id = o.waitlist_entry_id
     where o.id = $1
     for update of o`,
    [id],
  );
  return result.rows[0] || null;
}

async function findPendingBySlot(client, slotId) {
  const result = await client.query(
    `select o.id, o.waitlist_entry_id, we.patient_id
     from appointment_offers o
     join waitlist_entries we on we.id = o.waitlist_entry_id
     where o.slot_id = $1 and o.status = 'pending'
     for update of o`,
    [slotId],
  );
  return result.rows[0] || null;
}

// Truyền `client` để đọc trong giao dịch (kiểm tra lại sau khi đã khóa mục chờ — review R-01).
async function findPendingByEntry(entryId, client = null) {
  const text = `select id, slot_id from appointment_offers
     where waitlist_entry_id = $1 and status = 'pending'`;
  const rows = client ? (await client.query(text, [entryId])).rows : await query(text, [entryId]);
  return rows[0] || null;
}

// Chuyển trạng thái có điều kiện từ 'pending' (Constitution V).
async function transition(client, id, toStatus, { reason = null, appointmentId = null } = {}) {
  const result = await client.query(
    `update appointment_offers
     set status = $2,
         reason = coalesce($3, reason),
         appointment_id = coalesce($4, appointment_id),
         responded_at = now()
     where id = $1 and status = 'pending'
     returning id`,
    [id, toStatus, reason, appointmentId],
  );
  return result.rows[0] || null;
}

async function listExpiredPending() {
  return query(
    `select id, slot_id from appointment_offers
     where status = 'pending' and expires_at <= now()
     order by expires_at, id`,
  );
}

async function findDetailedById(id) {
  const rows = await query(offerSelect("where o.id = $1"), [id]);
  return rows[0] || null;
}

async function listForPatient(patientId) {
  return query(
    offerSelect(
      "where we.patient_id = $1",
      "case when o.status = 'pending' then 0 else 1 end, o.created_at desc, o.id desc",
    ),
    [patientId],
  );
}

async function listForStaff({ status }) {
  if (status) {
    return query(offerSelect("where o.status = $1"), [status]);
  }
  return query(offerSelect());
}

module.exports = {
  create,
  findById,
  findForUpdate,
  findPendingBySlot,
  findPendingByEntry,
  transition,
  listExpiredPending,
  findDetailedById,
  listForPatient,
  listForStaff,
};
