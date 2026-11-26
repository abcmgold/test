# Bước 5.2 — Requirement Traceability Review

## 1. Requirement Traceability Matrix

| Requirement | Component | Status | Notes |
| --- | --- | --- | --- |
| US-01 Patient nhận thông báo đề xuất | notificationService, notifications.routes, patient.js | Có | In-app, polling 30 giây |
| US-02 Patient chấp nhận / từ chối (AC-02.1–02.6) | offerService, offers.routes, patient.js | Có | |
| US-03 Patient xem trạng thái danh sách chờ | waitlistService, `GET /api/my-waitlist`, patient.js | Có | Could — thiết kế sẵn, triển khai phase sau |
| US-04 Đề xuất dời lịch sớm hơn | — | Chưa có | Won't, chờ Q19 |
| US-05 Medical Staff đưa vào danh sách chờ | waitlistService, waitlist.routes, staff.js | Có | Tiêu chí y tế chờ Q15 |
| US-06 Tự xác định bệnh nhân và gửi đề xuất (AC-06.1–06.6) | appointmentService, slotService, slotEventRepository, offerEngine, offerService | Một phần | AC-06.2 kích hoạt bằng "Medical Staff đổi lịch" nhưng hệ thống chưa có API đổi lịch — Cần xác nhận R-02; các kích hoạt khác (hủy lịch, mở lại slot, slot mới) đã có |
| US-07 Không phản hồi → người kế tiếp (AC-07.1–07.5) | offerEngine, offerService, config.js | Có | |
| US-08 Ngăn xung đột lịch | offerService, slotService, chỉ mục duy nhất | Có | Đã bổ sung: mỗi mục chờ tối đa một đề xuất pending |
| US-09 Medical Staff xem danh sách chờ, trạng thái đề xuất | waitlistService, `GET /api/offers`, staff.js | Có | |
| US-10 Gỡ / cập nhật mức ưu tiên | waitlistService | Một phần | Chưa lưu lịch sử thay đổi |
| US-11 Medical Staff được thông báo | notificationService | Có | |
| US-12 Admin cấu hình tham số | — | Chưa có | Won't trong phiên bản này; tham số đọc từ biến môi trường (config.js) |
| US-13 Admin quản lý danh mục mức ưu tiên | — | Chưa có | Won't trong phiên bản này |
| US-14 Admin xem tỷ lệ lấp slot | — | Chưa có | Won't trong phiên bản này |
| BR-02 Không đặt hai lịch trùng giờ | appointmentRepository (truy vấn trùng giờ), offerService | Một phần | Áp dụng cho luồng đề xuất; luồng đặt lịch thường hiện chưa kiểm tra |
| BR-03 Một slot tối đa một bệnh nhân | Chỉ mục `one_active_appointment_per_slot`, `one_pending_offer_per_slot` | Có | |
| BR-04 Lịch đã xác nhận phải thông báo cho bác sĩ | — | Chưa có | Bác sĩ không có tài khoản — Cần xác nhận kênh |
| BR-05 Nhân viên có thể đổi lịch | — | Chưa có | Hệ thống chưa có API đổi lịch — Cần xác nhận R-02 |
| BR-07 Chỉ đặt slot available | bookAppointment (giữ nguyên), trạng thái `held` | Có | |
| BR-11 Không mở lại slot đang có lịch | slotService | Có | Thêm: không mở lại slot `held` |
| BR-12 Chỉ có 2 vai trò | demoAuth, requireRole (giữ nguyên) | Có | Admin để phiên bản sau |
| WL-BR-01…11, 13, 14, 16 | waitlistService, offerService, offerEngine, config.js | Có | |
| WL-BR-12 Thông báo cho các bên | notificationService | Một phần | Có cho Patient và Medical Staff; vế "lịch đã xác nhận thông báo cho bác sĩ" chưa có (BR-04) |
| WL-BR-15 Giữ 2 vai trò patient, staff | demoAuth, requireRole | Có | |

## 2. Acceptance Criteria Traceability

| AC | Component | Flow | Status |
| --- | --- | --- | --- |
| AC-06.1 Hủy lịch → đề xuất cho người ưu tiên cao nhất | appointmentService, slotEventRepository, offerEngine, offerService, notificationService | Main 1–6 | Có |
| AC-06.2 Đổi lịch → đề xuất theo thời gian đăng ký | — (đổi lịch) · offerService (thứ tự chọn) | A4 | Một phần — thứ tự chọn có; sự kiện đổi lịch chưa có (R-02) |
| AC-06.3 Hai slot cùng giờ trống | offerService, chỉ mục `one_pending_offer_per_entry` | Main 5 | Có |
| AC-06.4 Bỏ qua bệnh nhân có lịch trùng giờ | appointmentRepository, offerService | Main 5 | Có |
| AC-06.5 Còn < 30 phút → không đề xuất | offerService, config.js | Main 4, E2 | Có |
| AC-06.6 Không có bệnh nhân phù hợp | offerService, notificationService | E2 | Có |
| AC-02.1 Chấp nhận | offerService, appointmentRepository, slotRepository, notificationService | Main 8–10 | Có |
| AC-02.2 Từ chối → người kế tiếp | offerService | A1–A2 | Có |
| AC-02.3 Chấp nhận đề xuất của người khác | offerService (kiểm tra quyền sở hữu) | Main 9 | Có |
| AC-02.4 Chấp nhận khi đã hết hạn | offerService | E3 | Có |
| AC-02.5 Slot bị đánh dấu bận | slotService, offerService | E5, E6 | Có |
| AC-02.6 Trùng giờ khi chấp nhận | offerService, appointmentRepository | E4 | Có |
| AC-07.1 Hết hạn → người kế tiếp | offerEngine, offerService | E1 | Có |
| AC-07.2 Không còn ai → slot available, thông báo staff | offerService, notificationService | E2 | Có |
| AC-07.3 Đổi giá trị thời gian phản hồi | config.js, offerService | — | Có |
| AC-07.4 Hết hạn khi còn < 30 phút | offerEngine, offerService | E1, E2 | Có |
| AC-07.5 Chấp nhận đồng thời với hết hạn | offerService, offerEngine (cập nhật có điều kiện) | E1, E3 | Có |

## 3. Missing Requirements

- Thông báo cho bác sĩ khi lịch được xác nhận (BR-04).
- Đổi lịch (BR-05) — điểm kích hoạt của AC-06.2.
- Lưu lịch sử thao tác danh sách chờ và đề xuất.

## 4. Missing Acceptance Criteria

- Chưa có AC cho US-01, US-05, US-08, US-09 (chỉ 03 user story có AC).
- Chưa có AC cho hành vi mới của `PUT /api/slots/:id` khi mở lại slot `held`.
- Chưa có AC cho việc gửi lại chấp nhận / từ chối lần hai (đã có trong thiết kế: 409 "Đề xuất đã được xử lý").

## 5. Missing Business Rules

- Tiêu chí y tế cho từng mức ưu tiên (Q15).
- Cơ chế tránh bệnh nhân mức thấp chờ vô hạn (Q16).
- Áp dụng BR-02 cho luồng đặt lịch thường.

## 6. Unused Components

- Không có. API và giao diện của US-03 thiết kế sẵn nhưng triển khai ở phase sau.

## 7. Open Questions

- R-02 Đổi lịch hiện thực thế nào? Hệ thống chưa có API đổi lịch; thiết kế tạm dùng hủy lịch và mở lại slot làm điểm kích hoạt.
- Kênh thông báo cho bác sĩ (BR-04)?
- Một bệnh nhân có nhiều mục chờ ở các chuyên khoa khác nhau có được giữ nhiều đề xuất pending cùng lúc không?
- Sau khi nhận lịch ở một chuyên khoa, các mục chờ ở chuyên khoa khác của cùng bệnh nhân giữ nguyên hay gỡ?

## 8. Improvement Suggestions

- Bổ sung AC cho US-01, US-05, US-08, US-09 trước khi chia task.
- Sửa AC-06.2 theo kích hoạt có thật (mở lại slot) cho đến khi có API đổi lịch.
- Đưa kiểm tra trùng giờ (BR-02) vào luồng đặt lịch thường như một thay đổi riêng.
- Thêm bảng lịch sử thao tác.

## Human checkpoint

| Câu hỏi | Nhóm ghi nhận |
| --- | --- |
| Mọi Requirement đều có ít nhất một component hỗ trợ? | |
| Mọi Acceptance Criteria đều có thể truy vết tới thiết kế? | |
| Không có Business Rule quan trọng bị bỏ sót? | |
| Không có component hoặc API dư thừa? | |
| Các khoảng trống trong thiết kế đã được xác nhận hoặc lên kế hoạch xử lý? | |
