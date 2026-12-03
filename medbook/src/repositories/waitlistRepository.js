const { query } = require("../db/pool");

function entrySelect(where = "", orderBy = "we.priority desc, we.created_at, we.id") {
  return `
    select
      we.id,
      we.patient_id as "patientId",
      p.name as "patientName",
      we.specialization_id as "specializationId",
      sp.name as specialization,
      we.doctor_id as "doctorId",
      d.name as "doctorName",
      case we.priority when 3 then 'urgent' when 2 then 'high' else 'normal' end as priority,
      we.note,
      we.status,
      we.created_by as "createdBy",
      to_char(we.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "createdAt"
    from waitlist_entries we
    join patients p on p.id = we.patient_id
    join specializations sp on sp.id = we.specialization_id
    left join doctors d on d.id = we.doctor_id
    ${where}
    order by ${orderBy}
  `;
}

async function findPatient(id) {
  const rows = await query("select id from patients where id = $1", [id]);
  return rows[0] || null;
}

async function findSpecialization(id) {
  const rows = await query("select id from specializations where id = $1", [id]);
  return rows[0] || null;
}

async function findDoctor(id) {
  const rows = await query(
    `select id, specialization_id as "specializationId" from doctors where id = $1`,
    [id],
  );
  return rows[0] || null;
}

async function create({ patientId, specializationId, doctorId, priority, note, createdBy }) {
  const rows = await query(
    `insert into waitlist_entries (patient_id, specialization_id, doctor_id, priority, note, created_by)
     values ($1, $2, $3, $4, $5, $6)
     returning id`,
    [patientId, specializationId, doctorId, priority, note, createdBy],
  );
  return rows[0];
}

async function findDetailedById(id) {
  const rows = await query(entrySelect("where we.id = $1"), [id]);
  return rows[0] || null;
}

async function findForUpdate(client, id) {
  const result = await client.query(
    "select id, patient_id, specialization_id, status from waitlist_entries where id = $1 for update",
    [id],
  );
  return result.rows[0] || null;
}

// Thứ tự xét: mức ưu tiên giảm dần → thời gian đăng ký → mã mục chờ (WL-BR-05).
async function listOrdered({ specializationId, status }) {
  const params = [];
  const filters = [];
  if (specializationId) {
    params.push(specializationId);
    filters.push(`we.specialization_id = $${params.length}`);
  }
  if (status) {
    params.push(status);
    filters.push(`we.status = $${params.length}`);
  }
  const where = filters.length ? `where ${filters.join(" and ")}` : "";
  return query(entrySelect(where, "sp.name, we.priority desc, we.created_at, we.id"), params);
}

async function updateStatus(client, id, fromStatus, toStatus) {
  const result = await client.query(
    `update waitlist_entries set status = $3, updated_at = now()
     where id = $1 and status = $2
     returning id`,
    [id, fromStatus, toStatus],
  );
  return result.rows[0] || null;
}

async function findUserIdByPatientId(client, patientId) {
  const result = await client.query(
    "select id from users where patient_id = $1 order by id limit 1",
    [patientId],
  );
  return result.rows[0] ? result.rows[0].id : null;
}

// Chọn ứng viên cho một slot (WL-BR-03, WL-BR-04, WL-BR-05, WL-BR-16, FR-008b).
// Mục chờ ở chuyên khoa khác của cùng bệnh nhân được xét độc lập; chỉ chặn trùng giờ.
async function findCandidateForSlot(client, slot) {
  const result = await client.query(
    `select we.id, we.patient_id
     from waitlist_entries we
     where we.status = 'waiting'
       and we.specialization_id = $1
       and (we.doctor_id is null or we.doctor_id = $2)
       and not exists (
         select 1 from appointment_offers o
         where o.waitlist_entry_id = we.id
           and (o.status = 'pending' or o.slot_id = $3)
       )
       and not exists (
         select 1
         from appointments a
         join slots s2 on s2.id = a.slot_id
         where a.patient_id = we.patient_id
           and a.status in ('booked', 'confirmed')
           and s2.date = $4::date
           and s2.start_time < $6::time
           and s2.end_time > $5::time
       )
       and not exists (
         select 1
         from appointment_offers o2
         join waitlist_entries we2 on we2.id = o2.waitlist_entry_id
         join slots s3 on s3.id = o2.slot_id
         where o2.status = 'pending'
           and we2.patient_id = we.patient_id
           and s3.date = $4::date
           and s3.start_time < $6::time
           and s3.end_time > $5::time
       )
     order by we.priority desc, we.created_at, we.id
     limit 1
     for update of we skip locked`,
    [slot.specialization_id, slot.doctor_id, slot.id, slot.date, slot.start_time, slot.end_time],
  );
  return result.rows[0] || null;
}

module.exports = {
  findPatient,
  findSpecialization,
  findDoctor,
  create,
  findDetailedById,
  findForUpdate,
  listOrdered,
  updateStatus,
  findUserIdByPatientId,
  findCandidateForSlot,
};
