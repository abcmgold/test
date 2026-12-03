# Bước 4 — Interaction Flow (Interaction View)

**Business flow:** Khi một appointment slot trở nên khả dụng, hệ thống lựa chọn bệnh nhân phù hợp, gửi offer và xử lý phản hồi.

## Main Flow

| Step | Actor / Comp. | Action | API / Event | Input / Output | State tạo mới / thay đổi |
| --- | --- | --- | --- | --- | --- |
| 1 | Patient | Hủy lịch hẹn ở slot S1 | `POST /api/appointments/:id/cancel` | In: `appointmentId` · Out: lịch hẹn đã hủy | — |
| 2 | appointmentService | Hủy lịch và giải phóng S1 trong một giao dịch | Event `SlotReleased(S1, cancelled)` | In: lịch hẹn · Out: sự kiện giải phóng slot | Appointment `booked/confirmed → cancelled` · Slot `booked → available` · SlotReleaseEvent mới (chưa xử lý) |
| 3 | offerEngine | Vòng quét lấy sự kiện chưa xử lý theo thứ tự thời điểm phát sinh (`order by created_at`, `for update skip locked`), gọi offerService — xử lý từng khung giờ theo thứ tự trở nên khả dụng (Q8) | `SlotReleased` | In: sự kiện · Out: lệnh xử lý slot S1 | — |
| 4 | offerService | Khóa S1; kiểm tra S1 `available` và còn ≥ 30 phút trước giờ khám (giờ Việt Nam) | — | In: S1 · Out: S1 hợp lệ để đề xuất | — |
| 5 | offerService | Chọn bệnh nhân: mục chờ `waiting`, đúng chuyên khoa / bác sĩ chỉ định; loại bệnh nhân có lịch trùng giờ, **đang giữ đề xuất trùng giờ**, mục chờ đang có đề xuất pending (quyết định thiết kế, vượt WL-BR-04 — Cần xác nhận), đã từ chối / hết hạn S1; sắp theo mức ưu tiên → thời gian đăng ký → mã | — | In: S1, danh sách chờ · Out: mục chờ của Bình | — |
| 6 | offerService | Tạo đề xuất với hạn = lúc tạo + 15 phút; giữ S1; ghi thông báo; đánh dấu sự kiện đã xử lý — cùng một giao dịch | Event `OfferCreated` | In: mục chờ Bình, S1 · Out: đề xuất, thông báo | Offer mới `pending` · Slot `available → held` · Notification mới cho Bình · SlotReleaseEvent `đã xử lý` |
| 7 | Patient | Xem thông báo và đề xuất | `GET /api/notifications`, `GET /api/my-offers` | Out: thông báo, đề xuất (bác sĩ, chuyên khoa, ngày giờ, thời gian còn lại) | — |
| 8 | Patient | Chấp nhận đề xuất | `POST /api/offers/:id/accept` | In: `offerId`, `type` | — |
| 9 | offerService | Khóa S1 và đề xuất; kiểm tra đúng chủ sở hữu, `pending`, còn hạn, S1 `held`, không trùng giờ | — | In: đề xuất, bệnh nhân · Out: hợp lệ | — |
| 10 | offerService | Tạo lịch hẹn, cập nhật đề xuất, mục chờ, S1; thông báo bệnh nhân và nhân viên — cùng một giao dịch | Event `OfferAccepted` | Out: đề xuất + lịch hẹn | Appointment mới `booked` · Slot `held → booked` · Offer `pending → accepted` · WaitlistEntry `waiting → scheduled` · Notification cho Bình và staff |
| 11 | Medical Staff | Xác nhận lịch hẹn | `POST /api/appointments/:id/confirm` | In: `appointmentId` · Out: lịch đã xác nhận | Appointment `booked → confirmed` |

## Alternative / Exception Flow

| Step | Actor / Comp. | Action | API / Event | Input / Output | State tạo mới / thay đổi |
| --- | --- | --- | --- | --- | --- |
| A1 | Patient | Từ chối đề xuất | `POST /api/offers/:id/decline` | In: `offerId` · Out: đề xuất đã từ chối | Offer `pending → declined` |
| A2 | offerService | Chọn người kế tiếp và tạo đề xuất mới trong cùng giao dịch với A1 | Event `OfferDeclined`, `OfferCreated` | Out: đề xuất mới cho An | Offer mới `pending` · Slot giữ `held` |
| A3 | Medical Staff | Mở lại slot đã chặn, hoặc thêm slot mới theo kế hoạch khám (Cần xác nhận A-03) | `PUT /api/slots/:id`, `POST /api/slots` | In: slot · Out: slot `available` | SlotReleaseEvent mới → tiếp tục từ bước 3 |
| A4 | Medical Staff | Đổi lịch của bệnh nhân sang slot khác | **Cần xác nhận** — hệ thống chưa có API đổi lịch | — | — |
| E1 | offerEngine | Đề xuất quá hạn: cập nhật có điều kiện `status = 'pending' and expires_at <= now()`; chọn người kế tiếp | Event `OfferExpired`, `OfferCreated` | Out: đề xuất mới cho An | Offer `pending → expired` · Offer mới `pending` · Notification |
| E2 | offerService | Không còn bệnh nhân phù hợp hoặc còn < 30 phút | Event `SlotUnfilled` | Out: thông báo cho staff | Slot `held → available` (hoặc giữ `available`) · Notification cho staff |
| E3 | Patient | Chấp nhận khi đề xuất đã hết hạn | `POST /api/offers/:id/accept` | Out: 409 "Đề xuất đã hết hạn" | Không đổi |
| E4 | Patient | Chấp nhận khi đã có lịch trùng giờ | `POST /api/offers/:id/accept` | Out: 409 "Bạn đã có lịch trùng giờ" | Offer `pending → declined` · chọn người kế tiếp |
| E5 | Medical Staff | Đánh dấu S1 bận khi đang có đề xuất | `PUT /api/slots/:id` `{status:"booked"}` | Out: slot `booked` | Offer `pending → cancelled` · Slot `held → booked` · Notification cho bệnh nhân (`OfferCancelled`) |
| E5b | Medical Staff | Đổi giờ bắt đầu / kết thúc của S1 khi đang có đề xuất (WL-BR-11, vế "điều chỉnh") | `PUT /api/slots/:id` `{startTime, endTime}` | Out: slot với giờ mới | Offer `pending → cancelled` · Slot `held → available` · Notification cho bệnh nhân (`OfferCancelled`) · SlotReleaseEvent mới → offerEngine đề xuất lại với giờ mới |
| E6 | Patient | Chấp nhận đề xuất đã bị hủy (sau E5, E5b) | `POST /api/offers/:id/accept` | Out: 409 "Khung giờ không còn khả dụng" | Không đổi |
| E7 | Patient | Chấp nhận lần thứ hai một đề xuất đã chấp nhận / từ chối | `POST /api/offers/:id/accept` | Out: 409 "Đề xuất đã được xử lý" | Không đổi; không tạo thêm lịch hẹn |
| E8 | Medical Staff | Gỡ bệnh nhân đang có đề xuất khỏi danh sách chờ | `POST /api/waitlist/:id/remove` | Out: mục chờ đã gỡ | WaitlistEntry `waiting → removed` · Offer `pending → cancelled` · Slot `held → available` · SlotReleaseEvent mới → offerEngine chọn người kế tiếp |
| E9 | Patient khác | Đặt trực tiếp S1 khi S1 đang `held` | `POST /api/appointments` | Out: 409 "Khung giờ đã được đặt" | Không đổi |
