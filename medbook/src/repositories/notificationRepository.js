const { query } = require("../db/pool");

async function insertForUser(client, { userId, type, message, offerId = null }) {
  await client.query(
    `insert into notifications (recipient_user_id, type, message, offer_id)
     values ($1, $2, $3, $4)`,
    [userId, type, message, offerId],
  );
}

async function insertForRole(client, { role, type, message, offerId = null }) {
  await client.query(
    `insert into notifications (recipient_role, type, message, offer_id)
     values ($1, $2, $3, $4)`,
    [role, type, message, offerId],
  );
}

// Thông báo của chính người dùng, cộng thông báo chung của vai trò nhân viên nếu là staff (WL-BR-13).
async function listForUser({ userId, role, since }) {
  return query(
    `select
       id,
       type,
       message,
       offer_id as "offerId",
       to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "createdAt"
     from notifications
     where (recipient_user_id = $1 or ($2 = 'staff' and recipient_role = 'staff'))
       and ($3::timestamptz is null or created_at > $3::timestamptz)
     order by created_at desc, id desc
     limit 100`,
    [userId, role, since || null],
  );
}

module.exports = { insertForUser, insertForRole, listForUser };
