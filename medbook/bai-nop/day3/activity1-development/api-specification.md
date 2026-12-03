# API Specification — Waiting List (như đã hiện thực)

Đối chiếu với `specs/001-waiting-list/contracts/api.md`. Quy ước: header `X-Demo-User-Id`; thành công `{ "data": … }`; lỗi `{ "error": "<tiếng Việt>" }`; tạo mới `201`. Thiếu header → 401.

## Endpoint mới

| Method | Path | Vai trò | Request | Response | Lỗi | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/waitlist` | staff | `{ patientId, specializationId, doctorId?, priority: "urgent"\|"high"\|"normal", note? (≤500) }` | 201 WaitlistEntry | 400 · 404 · 409 trùng mục chờ chuyên khoa | ✅ |
| GET | `/api/waitlist?specializationId=&status=waiting\|scheduled\|removed\|all` | staff | — | WaitlistEntry[] theo thứ tự xét (mặc định `waiting`) | 400 status sai · 403 | ✅ |
| POST | `/api/waitlist/:id/remove` | staff | — | WaitlistEntry (`removed`) | 404 · 409 không ở trạng thái chờ · 409 "Mục chờ đang được xử lý, vui lòng thử lại" (mới, R-01) | ✅ |
| PATCH | `/api/waitlist/:id` | staff | `{ priority?, note? }` | — | — | ⛔ Không làm (US-10, Should) |
| GET | `/api/my-waitlist` | patient | — | — | — | ⛔ Không làm (US-03, Could) |
| GET | `/api/my-offers` | patient | — | Offer[] (pending trước, mới nhất trước) | 403 | ✅ |
| POST | `/api/offers/:id/accept` | patient | `{ type?: "in_person"\|"online" }` | `{ offer, appointment }` | 403 · 404 · 409 "Đề xuất đã hết hạn" · 409 "Khung giờ không còn khả dụng" · 409 "Bạn đã có lịch trùng giờ" · 409 "Đề xuất đã được xử lý" (kể cả khi mục chờ đã bị gỡ — R-02) | ✅ |
| POST | `/api/offers/:id/decline` | patient | — | Offer (`declined`) | 403 · 404 · 409 | ✅ |
| GET | `/api/offers?status=pending\|accepted\|declined\|expired\|cancelled` | staff | — | Offer[] kèm bệnh nhân, slot | 400 · 403 | ✅ |
| GET | `/api/notifications?since=<ISO>` | patient, staff | — | Notification[] (≤100, mới nhất trước) | 400 since sai · 401 | ✅ |

### Ví dụ

```http
POST /api/offers/7/accept
X-Demo-User-Id: 4
Content-Type: application/json

{ "type": "online" }
```

```json
{
  "data": {
    "offer": { "id": 7, "status": "accepted", "slotId": 12, "doctorName": "BS. Phạm Mạnh Hùng",
               "date": "2026-12-05", "startTime": "09:00", "expiresAt": "2026-12-02T12:45:00.000Z" },
    "appointment": { "id": 31, "status": "booked", "type": "online", "slotId": 12 }
  }
}
```

## Endpoint hiện có bị ảnh hưởng (request/response không đổi)

| Endpoint | Thay đổi hành vi |
| --- | --- |
| `POST /api/appointments/:id/cancel` | Ghi sự kiện giải phóng slot (`cancelled`) |
| `POST /api/slots` | Ghi sự kiện `created` |
| `PUT /api/slots/:id` | Chạy trong giao dịch; mở lại slot `booked` → sự kiện `reopened`; mở lại slot `held` → 409 "Khung giờ đang giữ cho đề xuất"; chặn slot `held` → offer `cancelled/slot_blocked`; đổi giờ slot `held` → offer `cancelled/slot_adjusted`, slot `available`, sự kiện `offer_closed` |
| `GET /api/slots` | Có thể trả `status: "held"` |
| `POST /api/appointments` | Slot `held` → 409 "Khung giờ đã được đặt" |

## Cấu hình

| Biến | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `OFFER_TTL_MINUTES` | 15 | Hạn phản hồi đề xuất |
| `OFFER_MIN_LEAD_MINUTES` | 30 | Không đề xuất slot bắt đầu sớm hơn |
| `OFFER_ENGINE_INTERVAL_MS` | 10000 | Chu kỳ vòng quét |
