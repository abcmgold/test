# API Contracts: Waiting List

Quy ước giữ nguyên hệ thống hiện có: header `X-Demo-User-Id`; thành công `{ "data": … }`; lỗi `{ "error": "<tiếng Việt>" }`; tạo mới `201`.

## Endpoint mới

| Method | Path | Vai trò | Request | Response | Lỗi |
| --- | --- | --- | --- | --- | --- |
| POST | `/api/waitlist` | staff | `{ patientId, specializationId, doctorId?, priority: "urgent"\|"high"\|"normal", note? }` | 201 WaitlistEntry | 400 thiếu/sai trường · 404 bệnh nhân/chuyên khoa/bác sĩ · 409 đã có mục chờ chuyên khoa này |
| GET | `/api/waitlist?specializationId=&status=` | staff | — | WaitlistEntry[] theo thứ tự xét | 403 |
| PATCH | `/api/waitlist/:id` | staff | `{ priority?, note? }` | WaitlistEntry | 404 · 409 mục không ở trạng thái chờ |
| POST | `/api/waitlist/:id/remove` | staff | — | WaitlistEntry (`removed`) | 404 · 409 |
| GET | `/api/my-waitlist` | patient | — | WaitlistEntry[] (không có `priority`, `note`) | 403 |
| GET | `/api/my-offers` | patient | — | Offer[] (pending trước, mới nhất trước) | 403 |
| POST | `/api/offers/:id/accept` | patient | `{ type?: "in_person"\|"online" }` | `{ offer, appointment }` | 403 không phải của mình · 404 · 409 "Đề xuất đã hết hạn" · 409 "Khung giờ không còn khả dụng" · 409 "Bạn đã có lịch trùng giờ" · 409 đề xuất đã được xử lý |
| POST | `/api/offers/:id/decline` | patient | — | Offer (`declined`) | 403 · 404 · 409 |
| GET | `/api/offers?status=` | staff | — | Offer[] kèm bệnh nhân, slot | 403 |
| GET | `/api/notifications?since=` | patient, staff | — | Notification[] của người gọi (và của vai trò staff) | 401 |

## Endpoint hiện có bị ảnh hưởng (không đổi request/response)

| Endpoint | Thay đổi hành vi |
| --- | --- |
| `POST /api/appointments/:id/cancel` | Ghi thêm sự kiện giải phóng slot |
| `POST /api/slots` | Ghi thêm sự kiện giải phóng slot (`created`) |
| `PUT /api/slots/:id` | Mở lại slot → ghi sự kiện; chặn hoặc đổi giờ slot `held` → hủy đề xuất (đổi giờ: nhả slot, ghi sự kiện giải phóng slot); mở lại slot `held` → 409 "Khung giờ đang giữ cho đề xuất"; chạy trong giao dịch |
| `GET /api/slots` | Có thể trả `status: "held"` |
| `POST /api/appointments` | Slot `held` → 409 "Khung giờ đã được đặt" (hành vi hiện có cho mọi slot khác `available`) |

## Sự kiện nội bộ

| Sự kiện | Nguồn | Lưu tại | Người xử lý |
| --- | --- | --- | --- |
| SlotReleased | appointmentService, slotService, offerService | `slot_release_events` | offerEngine |
| OfferCreated / Accepted / Declined / Expired / Cancelled | offerService | `appointment_offers` + `notifications` | Client polling |
