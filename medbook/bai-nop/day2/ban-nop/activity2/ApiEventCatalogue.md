# API & Event Catalogue

## API mới

| Method | Path | Actor | Mô tả | Requirement |
| --- | --- | --- | --- | --- |
| POST | `/api/waitlist` | Medical Staff | Đưa bệnh nhân vào danh sách chờ: `patientId, specializationId, doctorId?, priority, note?` | US-05, WL-BR-01 |
| GET | `/api/waitlist?specializationId=&status=` | Medical Staff | Danh sách chờ theo thứ tự xét | US-09 |
| PATCH | `/api/waitlist/:id` | Medical Staff | Cập nhật mức ưu tiên, ghi chú | US-10 |
| POST | `/api/waitlist/:id/remove` | Medical Staff | Gỡ bệnh nhân khỏi danh sách chờ; hủy đề xuất đang chờ nếu có | US-10 |
| GET | `/api/my-waitlist` | Patient | Mục chờ của chính mình, không có mức ưu tiên — phase sau | US-03 (Could), WL-BR-13 |
| GET | `/api/my-offers` | Patient | Đề xuất của chính mình, đang chờ trước, mới nhất trước | US-01, US-02 |
| POST | `/api/offers/:id/accept` | Patient | Chấp nhận đề xuất: `type?` | US-02, WL-BR-08 |
| POST | `/api/offers/:id/decline` | Patient | Từ chối đề xuất | US-02, WL-BR-09 |
| GET | `/api/offers?status=` | Medical Staff | Trạng thái các đề xuất kèm bệnh nhân, slot | US-09 |
| GET | `/api/notifications?since=` | Patient, Medical Staff | Thông báo của người gọi | US-01, US-11, WL-BR-12 |
| GET | `/api/waitlist-settings` | Admin | Xem thời gian phản hồi, thời gian tối thiểu — Cần xác nhận R-01 | US-12 |
| PUT | `/api/waitlist-settings` | Admin | Cập nhật thời gian phản hồi, thời gian tối thiểu — Cần xác nhận R-01 | US-12, WL-BR-14 |

## Phản hồi của chấp nhận / từ chối đề xuất

| Tình huống | `POST /api/offers/:id/accept` | `POST /api/offers/:id/decline` | AC |
| --- | --- | --- | --- |
| Đề xuất của người khác | 403 "Không đủ quyền" | 403 "Không đủ quyền" | AC-02.3 |
| Đề xuất không tồn tại | 404 "Không tìm thấy đề xuất" | 404 "Không tìm thấy đề xuất" | — |
| Đề xuất đã hết hạn | 409 "Đề xuất đã hết hạn" | 409 "Đề xuất đã hết hạn" | AC-02.4 |
| Đề xuất đã bị hủy (slot bị chặn, mục chờ bị gỡ) | 409 "Khung giờ không còn khả dụng" | 409 "Khung giờ không còn khả dụng" | AC-02.5 |
| Đã có lịch trùng giờ | 409 "Bạn đã có lịch trùng giờ"; đề xuất chuyển `declined` | — | AC-02.6 |
| Đề xuất đã chấp nhận / từ chối trước đó (gửi lại lần hai) | 409 "Đề xuất đã được xử lý"; không tạo thêm lịch hẹn | 409 "Đề xuất đã được xử lý" | — |

## API hiện có bị ảnh hưởng

| Method | Path | Thay đổi | Requirement |
| --- | --- | --- | --- |
| POST | `/api/appointments/:id/cancel` | Ghi thêm sự kiện SlotReleased; request/response giữ nguyên | US-06 |
| POST | `/api/slots` | Ghi thêm sự kiện SlotReleased (Cần xác nhận A-03) | US-06 |
| PUT | `/api/slots/:id` | Mở lại slot → SlotReleased; chặn hoặc đổi giờ slot `held` → hủy đề xuất (đổi giờ: nhả slot, ghi SlotReleased); mở lại slot `held` → 409; chạy trong giao dịch | US-06, US-08 |
| GET | `/api/slots` | Có thể trả `status: "held"` | US-09 |
| POST | `/api/appointments` | Slot `held` bị từ chối 409 như slot đã đặt | WL-BR-07 |
| GET | `/api/slots/available`, `/api/doctors/:id/slots` | Không đổi; slot `held` không xuất hiện | WL-BR-07 |

## Event

| Event | Phát sinh bởi | Lưu tại | Xử lý bởi | Requirement |
| --- | --- | --- | --- | --- |
| SlotReleased | appointmentService (hủy), slotService (mở lại, tạo mới), waitlistService (gỡ mục chờ đang có đề xuất) | `slot_release_events` | offerEngine → offerService | US-06, WL-BR-02 |
| OfferCreated | offerService | `appointment_offers`, `notifications` | Patient (polling) | US-01 |
| OfferAccepted | offerService | `appointment_offers`, `appointments`, `notifications` | Patient, Medical Staff | US-02, US-11 |
| OfferDeclined | offerService | `appointment_offers` | offerService (người kế tiếp) | US-02 |
| OfferExpired | offerEngine → offerService | `appointment_offers`, `notifications` | offerService (người kế tiếp) | US-07 |
| OfferCancelled | slotService (chặn slot), waitlistService (gỡ mục chờ) — qua offerRepository | `appointment_offers`, `notifications` | Patient | AC-02.5, US-10 |
| SlotUnfilled | offerService | `notifications` | Medical Staff | US-11, WL-BR-10 |
