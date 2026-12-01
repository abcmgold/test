# Bước 5.2 — Requirement Traceability Review

## 1. Requirement Traceability Matrix

| Requirement | Component | Status | Notes |
| --- | --- | --- | --- |
| US-01 Patient nhận thông báo đề xuất | notificationService, notifications.routes, patient.js | Có | In-app, polling 30 giây |
| US-02 Patient chấp nhận / từ chối (AC-02.1–02.6) | offerService, offers.routes, patient.js | Có | |
| US-03 Patient xem trạng thái danh sách chờ | waitlistService, `GET /api/my-waitlist`, patient.js | Có | Could — thiết kế sẵn, triển khai phase sau |
| US-04 Đề xuất dời lịch sớm hơn | — | Chưa có | Won't, chờ Q19 |
| US-05 Medical Staff đưa vào danh sách chờ | waitlistService, waitlist.routes, staff.js | Có | Tiêu chí y tế chờ Q15 |
| US-06 Tự xác định bệnh nhân và gửi đề xuất (AC-06.1–06.8) | appointmentService, slotService, slotEventRepository, offerEngine, offerService | Có | AC-06.2 đã viết lại theo kích hoạt "mở lại slot" (Q23, 2026-12-01); các kích hoạt hủy lịch, mở lại slot, slot mới đã có |
| US-07 Không phản hồi → người kế tiếp (AC-07.1–07.5) | offerEngine, offerService, config.js | Có | |
| US-08 Ngăn xung đột lịch | offerService, slotService, chỉ mục duy nhất | Có | Đã bổ sung: mỗi mục chờ tối đa một đề xuất pending |
| US-09 Medical Staff xem danh sách chờ, trạng thái đề xuất | waitlistService, `GET /api/offers`, staff.js | Có | |
| US-10 Gỡ / cập nhật mức ưu tiên | waitlistService | Một phần | Chưa lưu lịch sử thay đổi (R-07) |
| US-11 Medical Staff được thông báo | notificationService | Có | |
| US-12 Admin cấu hình tham số | — | Chưa có | Won't trong phiên bản này; tham số đọc từ biến môi trường (config.js) |
| US-13 Admin quản lý danh mục mức ưu tiên | — | Chưa có | Won't trong phiên bản này |
| US-14 Admin xem tỷ lệ lấp slot | — | Chưa có | Won't trong phiên bản này |
| BR-02 Không đặt hai lịch trùng giờ | appointmentRepository (truy vấn trùng giờ), offerService | Một phần | Áp dụng cho luồng đề xuất; luồng đặt lịch thường hiện chưa kiểm tra |
| BR-03 Một slot tối đa một bệnh nhân | Chỉ mục `one_active_appointment_per_slot`, `one_pending_offer_per_slot` | Có | |
| BR-04 Lịch đã xác nhận phải thông báo cho bác sĩ | — | Ngoài phạm vi | Bác sĩ không có tài khoản — đã chốt Q24 |
| BR-05 Nhân viên có thể đổi lịch | — | Ngoài phạm vi | Hệ thống chưa có API đổi lịch — đã chốt Q23 |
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
| AC-06.2 Mở lại slot → đề xuất theo thời gian đăng ký | slotService (ghi sự kiện) · offerService (thứ tự chọn) | A4 | Có — đã viết lại theo kích hoạt mở lại slot (Q23) |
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

- *(Đã quyết 2026-12-01)* Thông báo cho bác sĩ (BR-04): ngoài phạm vi — Q24.
- *(Đã quyết)* Đổi lịch (BR-05): ngoài phạm vi; AC-06.2 kích hoạt bằng mở lại slot — Q23.
- *(Đã quyết)* Lưu lịch sử thao tác (R-07): Could, không làm trong MVP — Q26.

## 4. Missing Acceptance Criteria

*(Đã bổ sung 2026-12-01 trong AcceptanceCriteria.md)*

- US-01: AC-01.1–01.4 · US-05: AC-05.1–05.5 · US-08: AC-08.1–08.5 · US-09: AC-09.1–09.3.
- `PUT /api/slots/:id` với slot `held`: AC-06.7 (mở lại → 409), AC-06.8 (đổi giờ → hủy đề xuất).
- Gửi chấp nhận lần hai: AC-08.2.

## 5. Missing Business Rules

- *(Đã quyết 2026-12-01)* Tiêu chí y tế (Q15): ngoài hệ thống, Medical Staff gán theo chuyên môn.
- *(Đã quyết)* Chống chờ vô hạn (Q16): Won't trong MVP, ghi rủi ro Fairness.
- *(Đã quyết)* BR-02 cho luồng đặt lịch thường (Q27): tách thay đổi riêng.

## 6. Unused Components

- Không có. API và giao diện của US-03 thiết kế sẵn nhưng triển khai ở phase sau.

## 7. Open Questions

Không còn câu hỏi mở chặn phát triển. Còn lại: Q19 (đề xuất sớm hơn cho bệnh nhân đã có lịch) giữ giả định ngoài phạm vi.

**Đã chốt (2026-12-01):**

- Q20 Nhiều đề xuất ở các chuyên khoa khác nhau: Có, nếu không trùng giờ. Mỗi mục chờ tối đa một đề xuất đang chờ (WL-BR-16); các mục chờ ở chuyên khoa khác nhau xét độc lập; chỉ chặn đề xuất trùng giờ (WL-BR-04).
- Q21 Mục chờ chuyên khoa khác sau khi nhận lịch: Giữ nguyên. Chỉ mục chờ của chuyên khoa vừa nhận lịch chuyển "scheduled"; mục chờ ở chuyên khoa khác vẫn "waiting".
- Q15 Tiêu chí y tế: ngoài hệ thống. Q16 Chống chờ vô hạn: Won't MVP. Q17 Số liệu: để sau (US-14).
- Q23 (R-02) Đổi lịch: ngoài phạm vi, kích hoạt bằng hủy lịch / mở lại / thêm slot.
- Q24 (BR-04) Thông báo bác sĩ: ngoài phạm vi.
- Q25 (R-08) Xem mức ưu tiên: mọi staff.
- Q26 (R-07) Lịch sử thao tác: Could.
- Q27 BR-02 luồng đặt thường: tách thay đổi riêng.
- Q22 (R-13) Thời hạn mục chờ: Không tự hết hạn. Mục chờ chỉ rời danh sách khi bệnh nhân nhận lịch hoặc Medical Staff gỡ thủ công (US-10).

## 8. Improvement Suggestions

- ~~Bổ sung AC cho US-01, US-05, US-08, US-09 trước khi chia task.~~ Đã làm.
- ~~Sửa AC-06.2 theo kích hoạt có thật (mở lại slot).~~ Đã làm.
- Đưa kiểm tra trùng giờ (BR-02) vào luồng đặt lịch thường như một thay đổi riêng.
- Thêm bảng lịch sử thao tác.

## Human checkpoint

| Câu hỏi | Nhóm ghi nhận |
| --- | --- |
| Mọi Requirement đều có ít nhất một component hỗ trợ? | Các story Must đều có. US-04, US-12, US-13, US-14 là Won't nên chưa có. |
| Mọi Acceptance Criteria đều có thể truy vết tới thiết kế? | 16/17 AC truy vết được. AC-06.2 chỉ được một phần vì kích hoạt bằng đổi lịch, mà hệ thống chưa có API đổi lịch. |
| Không có Business Rule quan trọng bị bỏ sót? | BR-04 (thông báo cho bác sĩ) và BR-05 (đổi lịch) ngoài phạm vi phiên bản này (chốt Q23, Q24 ngày 2026-12-01). Ngoài ra không thấy sót. |
| Không có component hoặc API dư thừa? | Không thấy thừa. API `my-waitlist` của US-03 thiết kế sẵn nhưng để làm sau. |
| Các khoảng trống trong thiết kế đã được xác nhận hoặc lên kế hoạch xử lý? | Đã ghi vào Open Questions, phần còn lại chuyển sang Day 3 khi chia task. |
