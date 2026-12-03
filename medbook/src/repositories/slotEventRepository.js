// Outbox sự kiện giải phóng slot (research.md R4). Ghi trong cùng giao dịch với thao tác giải phóng.

async function insert(client, { slotId, reason }) {
  await client.query(
    "insert into slot_release_events (slot_id, reason) values ($1, $2)",
    [slotId, reason],
  );
}

// Lấy sự kiện chưa xử lý theo thứ tự phát sinh (FR-003a); skip locked để nhiều vòng quét chạy song song an toàn.
async function claimNextUnprocessed(client) {
  const result = await client.query(
    `select id, slot_id, reason
     from slot_release_events
     where processed_at is null
     order by created_at, id
     limit 1
     for update skip locked`,
  );
  return result.rows[0] || null;
}

async function markProcessed(client, id) {
  await client.query("update slot_release_events set processed_at = now() where id = $1", [id]);
}

module.exports = { insert, claimNextUnprocessed, markProcessed };
