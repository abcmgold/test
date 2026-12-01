# Research: Dynamic Appointment Rescheduling & Waiting List Management

## R1. Phương án kiến trúc

| | Option A — Xử lý đồng bộ trong luồng nghiệp vụ | Option B — Offer Engine in-process, CSDL là nguồn sự thật | Option C — Event-driven với message broker |
| --- | --- | --- | --- |
| Ý tưởng | Khi hủy/mở lại slot, ngay trong request đó chọn bệnh nhân và tạo đề xuất. Hết hạn xử lý "lười": chỉ kiểm tra khi có request đọc/chấp nhận | Service hiện có ghi sự kiện giải phóng slot (outbox) trong cùng giao dịch. Vòng quét định kỳ trong cùng tiến trình xử lý sự kiện và đề xuất quá hạn | Service phát sự kiện lên broker (RabbitMQ/Redis). Waitlist worker và Notification service chạy tách riêng; hết hạn dùng delayed message |
| Đáp ứng FR-012 (hết hạn ≤ 60 giây) | ❌ Không ai gọi API thì không hết hạn | ✅ Chu kỳ quét 10 giây | ✅ |
| Constitution | ⚠️ Service gọi service hoặc dồn logic vào repository | ✅ | ❌ Vi phạm II (thêm dependency, thêm dịch vụ) |
| Ảnh hưởng hệ thống hiện tại | Hủy lịch chậm hơn, lỗi đề xuất có thể làm hỏng hủy lịch | Hủy lịch chỉ thêm một lệnh insert | Thêm hạ tầng, đổi cách triển khai |

## R2. Trade-off Matrix (điểm 1–5)

| Tiêu chí | Trọng số | A | B | C |
| --- | --- | --- | --- | --- |
| Phù hợp kiến trúc hiện tại | 15% | 5 | 4 | 1 |
| Độ đơn giản triển khai | 10% | 4 | 3 | 1 |
| Khả năng bảo trì | 10% | 2 | 4 | 3 |
| Khả năng mở rộng | 5% | 2 | 3 | 5 |
| Độ tin cậy | 20% | 2 | 4 | 4 |
| Security & Privacy | 10% | 4 | 4 | 3 |
| Chi phí vận hành | 10% | 5 | 4 | 2 |
| Khả năng rollback | 5% | 3 | 4 | 2 |
| Mức độ phù hợp với đội ngũ | 5% | 5 | 4 | 2 |
| Thời gian triển khai | 10% | 4 | 3 | 1 |
| **Tổng điểm** | 100% | **3.55** | **3.75** | **2.40** |

**Decision**: Option B.
**Rationale**: Đáp ứng hết hạn tự động mà không thêm dependency; mọi trạng thái nằm trong CSDL nên khởi động lại không mất đề xuất; tận dụng giao dịch + khóa dòng sẵn có.
**Alternatives considered**: A bị loại vì không đáp ứng FR-012; C bị loại vì vi phạm constitution II và quá lớn so với quy mô. Chuyển sang C khi cần nhiều kênh thông báo ngoài (SMS/email) hoặc nhiều bệnh viện, tải lớn.

## R3. Biểu diễn slot đang giữ cho đề xuất

**Decision**: Thêm giá trị `held` cho `slots.status`.
**Rationale**: Các truy vấn hiện có lọc `status = 'available'` và `bookAppointment` từ chối mọi trạng thái khác `available` → slot `held` tự động không hiển thị và không đặt được, không sửa endpoint cũ.
**Alternatives considered**: Giữ `available` + kiểm tra bảng offer trong mọi truy vấn — phải sửa 3 đường đọc/ghi hiện có.

## R4. Kích hoạt đề xuất

**Decision**: Bảng outbox `slot_release_events`, ghi trong cùng giao dịch với thao tác giải phóng slot; Offer Engine lấy sự kiện theo thứ tự phát sinh (`order by created_at, id`) và khóa bằng `for update skip locked`; mỗi sự kiện xử lý trong một giao dịch riêng nên khung giờ trống trước được đề xuất trước (FR-003a, Q8).
**Rationale**: Không mất sự kiện khi ứng dụng dừng; service hiện có không gọi service mới (constitution III); an toàn khi chạy nhiều bản.

## R5. Thông báo

**Decision**: Bảng `notifications` trong ứng dụng; client đọc qua `GET /api/notifications` (polling 30 giây).
**Rationale**: Hệ thống hiện tại **không có** bảng/API thông báo (R-03 của Activity 1); xây mới mức tối thiểu, ghi trong cùng giao dịch với thay đổi trạng thái → không có trường hợp đề xuất tồn tại mà thông báo không được ghi.
**Đã chốt (Q24, 2026-12-01)**: Không thông báo cho bác sĩ (BR-04) trong tính năng này — bác sĩ không có tài khoản.

## R6. Múi giờ

**Decision**: Thời điểm bắt đầu khám = `(slots.date + slots.start_time) at time zone 'Asia/Ho_Chi_Minh'`; so với `now()`.
**Rationale**: CSDL chạy UTC, giờ khám nhập theo giờ Việt Nam.

## R7. Vai trò Admin

**Decision**: Chưa bổ sung vai trò Admin trong phiên bản này (R-01); giữ 2 vai trò. Tham số `OFFER_TTL_MINUTES`, `OFFER_MIN_LEAD_MINUTES` đọc từ biến môi trường qua `src/config.js`.

## R8. Mốc tính hạn phản hồi

**Decision**: `expires_at = created_at + offer_ttl_minutes` — tính từ lúc hệ thống tạo đề xuất.
**Rationale**: Slot không bị treo khi bệnh nhân không mở ứng dụng; không cần lưu thời điểm "đã xem".

## R9. Slot mới tạo

**Decision**: `POST /api/slots` ghi sự kiện `SlotReleased(created)` — slot mới cũng kích hoạt đề xuất (nhóm đã quyết định A-03).

## R10. Một đề xuất pending cho mỗi mục chờ (WL-BR-16)

**Decision**: Chỉ mục duy nhất `one_pending_offer_per_entry`; bước chọn ứng viên loại mục chờ đang có đề xuất pending.
**Rationale**: Phát hiện từ review thiết kế — nếu không, một mục chờ có thể nhận nhiều đề xuất cho các slot khác giờ và bệnh nhân chấp nhận cả hai sẽ có hai lịch cho cùng một nhu cầu.
**Đã chốt (2026-12-01, Q20–Q21)**: Một bệnh nhân có nhiều mục chờ ở các chuyên khoa khác nhau được giữ nhiều đề xuất cùng lúc nếu không trùng giờ; sau khi nhận lịch, mục chờ ở chuyên khoa khác giữ nguyên. Thiết kế hiện tại không đổi.

## R11. Đổi lịch

**Đã chốt (Q23, 2026-12-01)**: Đổi lịch ngoài phạm vi tính năng này. Hệ thống chưa có API đổi lịch. Thiết kế dùng hủy lịch, mở lại slot, tạo slot làm điểm kích hoạt; khi có API đổi lịch, chỉ cần ghi thêm sự kiện `SlotReleased` cho slot cũ.

## R12. Đổi giờ khung giờ đang giữ cho đề xuất

**Decision**: `PUT /api/slots/:id` đổi `startTime`/`endTime` của slot `held` → trong cùng giao dịch: đề xuất `pending → cancelled` (reason `slot_adjusted`), thông báo bệnh nhân, slot `held → available`, ghi `SlotReleased(offer_closed)`; vòng quét sau xác định lại ứng viên với giờ mới.
**Rationale**: WL-BR-11 (vế "điều chỉnh"); `PUT /api/slots/:id` hiện cho đổi giờ, nếu không xử lý thì đề xuất treo với giờ cũ.
**Alternatives considered**: Chặn đổi giờ slot `held` (409) — bị loại vì cản việc điều chỉnh lịch làm việc của bác sĩ; giữ đề xuất và cập nhật giờ — bị loại vì bệnh nhân đã nhận đề xuất theo giờ cũ.
