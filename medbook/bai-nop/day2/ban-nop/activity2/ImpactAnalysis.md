# Bước 1 — Impact Analysis

## 1. Task-specific Context

| Nhóm thông tin | Nội dung được chọn |
| --- | --- |
| **User Stories liên quan** | Must: US-01, US-02, US-05, US-06, US-07, US-08, US-09 · Should: US-10, US-11, US-12 · Could (phase sau): US-03, US-13, US-14 · Won't: US-04 |
| **Acceptance Criteria liên quan** | AC-06.1–06.6 (chọn bệnh nhân, gửi đề xuất) · AC-02.1–02.6 (chấp nhận / từ chối) · AC-07.1–07.5 (hết hạn, chuyển người kế tiếp) |
| **Business Rules liên quan** | Hiện có: BR-02 (không trùng giờ), BR-03 (một slot một bệnh nhân), BR-04 (thông báo bác sĩ), BR-05 (nhân viên đổi lịch), BR-07 (chỉ đặt slot available), BR-08 (trạng thái đặt/hủy), BR-10 (nhân viên xác nhận), BR-11 (không mở lại slot có lịch) · Mới: WL-BR-01…14 |
| **Modules / Services liên quan** | `appointmentService` (đặt, hủy, xác nhận) · `slotService` (tạo, sửa, chặn/mở lại slot) · `slotRepository`, `appointmentRepository`, `doctorRepository` · `demoAuth`, `requireRole` · `server.js` · giao diện `patient.js`, `staff.js` |
| **APIs liên quan** | `POST /api/appointments`, `POST /api/appointments/:id/cancel`, `POST /api/appointments/:id/confirm`, `GET /api/slots/available`, `GET /api/doctors/:id/slots`, `GET /api/slots`, `POST /api/slots`, `PUT /api/slots/:id` |
| **Database Entities liên quan** | `patients`, `users` (role chỉ có patient/staff), `specializations`, `doctors`, `slots` (status chỉ có available/booked), `appointments` (chỉ mục `one_active_appointment_per_slot`) |
| **Technical constraints** | Node 20, Express 4, PostgreSQL 16, SQL thuần · không thêm dependency runtime · route → service → repository, service không gọi service · giữ nguyên 16 API và 14 test · đổi trạng thái slot trong giao dịch có khóa dòng · hệ thống **chưa có** tác vụ chạy nền |
| **Security / Privacy constraints** | Xác thực demo qua header, giả mạo được → kiểm tra quyền sở hữu ở tầng service · mức ưu tiên y tế là thông tin nhạy cảm · lỗi không lộ chi tiết CSDL |
| **Hiện trạng khác mô tả của WB-2** | Không có API **đổi lịch** · không có bảng/API **thông báo** · không có vai trò **admin** |
| **Open Questions / Assumptions** | Cần xác nhận: bổ sung vai trò Admin (R-01, Q18, giả định A-01) · khung giờ mới tạo có kích hoạt đề xuất (A-03) · mốc tính hạn phản hồi (thiết kế chọn từ lúc hệ thống tạo đề xuất) · cách đổi lịch được thực hiện (R-02) · kênh thông báo cho bác sĩ (BR-04) · tiêu chí y tế từng mức ưu tiên (Q15) · chống chờ vô hạn (Q16) · một bệnh nhân có được giữ nhiều đề xuất ở các chuyên khoa khác nhau cùng lúc không · sau khi nhận lịch ở một chuyên khoa, mục chờ ở chuyên khoa khác xử lý thế nào |

## 2. Impact Analysis

| Requirement | Module / Component | Loại thay đổi | API / Data liên quan | Mức độ |
| --- | --- | --- | --- | --- |
| US-05 | Waitlist (waitlist.routes, waitlistService, waitlistRepository) | New | `POST/GET/PATCH /api/waitlist`, `POST /api/waitlist/:id/remove`; bảng `waitlist_entries` | Medium |
| US-05 | doctorRepository (chuyên khoa, bác sĩ) | Reuse | `specializations`, `doctors` | Low |
| US-06 / AC-06.1 | appointmentService.cancelAppointment | Extend | `POST /api/appointments/:id/cancel`; ghi `slot_release_events` trong cùng giao dịch | High |
| US-06 / AC-06.2 | Đổi lịch (BR-05) | **Cần xác nhận** | Hệ thống chưa có API đổi lịch; tạm dùng luồng hủy lịch và mở lại slot làm điểm kích hoạt | High |
| US-06 | slotService.updateSlot (mở lại slot) | Extend | `PUT /api/slots/:id`; ghi `slot_release_events`; chuyển vào giao dịch có khóa dòng | High |
| US-06 | slotService.createSlot (thêm slot theo kế hoạch khám) | Extend | `POST /api/slots`; ghi `slot_release_events` — Cần xác nhận A-03 | Medium |
| US-06 / AC-06.1–06.6 | Offer Engine (offerEngine, offerService, offerRepository) | New | `appointment_offers`, `slot_release_events` | High |
| US-06 / AC-06.1 | slotRepository | Extend | `slots.status` thêm `held`; khóa slot kèm ngày, giờ, bác sĩ | High |
| US-06 / AC-06.4, US-02 / AC-02.6 | appointmentRepository | Extend | Truy vấn lịch hoạt động trùng giờ của bệnh nhân (BR-02) | Medium |
| US-06 / AC-06.1 | GET slot còn trống, đặt lịch | Reuse | `GET /api/slots/available`, `GET /api/doctors/:id/slots`, `POST /api/appointments` — slot `held` tự bị loại | Low |
| US-01 | Notification (notifications.routes, notificationService, notificationRepository) | New | `GET /api/notifications`; bảng `notifications` — xây mới theo hướng xử lý R-03 của Activity 1 ("nếu chưa có thì bổ sung chức năng thông báo vào phạm vi") | Medium |
| US-01 / BR-04 | Thông báo cho bác sĩ | **Cần xác nhận** | Bác sĩ không có tài khoản, chưa có kênh nhận thông báo | Medium |
| US-02 / AC-02.1–02.6 | Offer (offers.routes, offerService) | New | `GET /api/my-offers`, `POST /api/offers/:id/accept`, `POST /api/offers/:id/decline` | High |
| US-02 / AC-02.1 | appointmentRepository.create, slotRepository.updateStatus | Reuse | `appointments`, `slots` | Medium |
| US-02 / AC-02.1 | Xác nhận lịch | Reuse | `POST /api/appointments/:id/confirm` (BR-10) | Low |
| US-07 / AC-07.1–07.5 | Offer Engine — quét đề xuất quá hạn | New | `appointment_offers.expires_at` | High |
| US-07 / AC-07.3, US-12 | Settings (settingsService, settingsRepository, settings.routes) | New | `waitlist_settings`; `GET/PUT /api/waitlist-settings` | Low |
| US-12 · chuẩn bị cho US-13, US-14 (phase sau) | Xác thực & phân quyền (demoAuth, requireRole, users) | Extend — Cần xác nhận R-01 | `users.role` thêm `admin` theo giả định A-01 (mâu thuẫn BR-12) | Medium |
| US-08 / AC-06.3, AC-07.5 | Ràng buộc CSDL và giao dịch | Extend | Reuse `one_active_appointment_per_slot`; New `one_pending_offer_per_slot`, `one_pending_offer_per_entry`, `one_offer_per_entry_slot`, `one_waiting_entry_per_patient_spec` | High |
| US-02 / AC-02.5 | slotService.updateSlot (chặn slot đang giữ) | Extend | `PUT /api/slots/:id` với slot `held` → hủy đề xuất | High |
| US-09, US-10 | Giao diện nhân viên (staff.js) | Extend | `GET /api/waitlist`, `GET /api/offers`, hiển thị slot `held` | Medium |
| US-01, US-02 (MVP) · US-03 (phase sau) | Giao diện bệnh nhân (patient.js) | Extend | `GET /api/my-offers`, `GET /api/notifications` · `GET /api/my-waitlist` (phase sau) | Medium |
| US-07 | Khởi động ứng dụng (server.js) | Extend | Khởi động Offer Engine sau migrate/seed | Low |
| US-05 | Dữ liệu mẫu (seed.js, migrate.js) | Extend | Bảng mới; dữ liệu mẫu danh sách chờ, tài khoản admin (Cần xác nhận R-01) | Low |

## 3. Business Flow và Integration Point bị ảnh hưởng

| Business Flow | Integration Point | Ảnh hưởng |
| --- | --- | --- |
| Hủy lịch (bệnh nhân / nhân viên) | `appointmentService.cancelAppointment` | Sau khi slot về `available`, ghi sự kiện giải phóng slot trong cùng giao dịch |
| Quản lý lịch làm việc của bác sĩ | `slotService.createSlot`, `slotService.updateSlot` | Tạo / mở lại slot → ghi sự kiện; chặn slot `held` → hủy đề xuất; không mở lại slot `held` |
| Đặt lịch | `appointmentService.bookAppointment` | Không sửa code; slot `held` bị từ chối 409 như slot đã đặt |
| Tìm khung giờ trống | `slotRepository.listAvailable`, `listAvailableByDoctor` | Không sửa code; slot `held` không hiển thị |
| Xác nhận lịch | `appointmentService.confirmAppointment` | Không sửa; lịch tạo từ đề xuất đi qua luồng này |
| Đổi lịch | — | **Cần xác nhận**: hệ thống chưa có luồng này |
| Khởi động hệ thống | `server.js` | Thêm Offer Engine chạy nền |

## 4. Dependency, Constraint và Risk

| Loại | Nội dung | Liên quan |
| --- | --- | --- |
| Dependency | Offer Engine phụ thuộc bảng sự kiện giải phóng slot do appointmentService, slotService ghi | US-06, WL-BR-02 |
| Dependency | Chấp nhận đề xuất phụ thuộc luồng tạo lịch hẹn và chỉ mục `one_active_appointment_per_slot` hiện có | US-02, BR-03 |
| Constraint | Không thêm dependency → chạy nền bằng vòng quét trong tiến trình Node | US-07 |
| Constraint | Giữ nguyên 16 API; `GET /api/slots` có thể trả thêm giá trị `held` | US-09 |
| Risk | `slotService.updateSlot` hiện kiểm tra rồi ghi không có giao dịch → khe hở đồng thời đúng ở điểm kích hoạt mới | US-08, BR-11 |
| Risk | CSDL chạy UTC, giờ khám theo giờ Việt Nam → lệch hạn phản hồi và luật 30 phút | US-07, WL-BR-06, WL-BR-10 |
| Risk | Một mục chờ có thể nhận nhiều đề xuất pending cho các slot khác giờ → chấp nhận cả hai tạo hai lịch cho cùng một nhu cầu | US-08, AC-06.3 |
| Risk | Thông báo chỉ trong ứng dụng → bệnh nhân không mở ứng dụng sẽ để đề xuất hết hạn | US-01, US-07 |

## Human checkpoint

| Câu hỏi | Nhóm ghi nhận |
| --- | --- |
| Task-specific Context có đúng và đủ cho Impact Analysis không? | Bản đầu chưa có phần này, sau đó yêu cầu AI bổ sung. Khi đối chiếu với code thật thì thấy WB-2 ghi hệ thống có Đổi lịch, Thông báo nhưng code không có, nên phải ghi rõ ở dòng "Hiện trạng khác mô tả của WB-2". |
| AI có bỏ sót Requirement, AC hoặc Business Rule quan trọng không? | Có sót. AI bỏ qua vế "điều chỉnh" của WL-BR-11, trong khi API sửa slot hiện cho đổi giờ, và cũng chưa nói thứ tự xử lý khi nhiều slot cùng trống (Q8). Đã yêu cầu bổ sung luồng E5b và thứ tự lấy sự kiện cho Offer Engine. |
| Các module / service / API / data bị ảnh hưởng có chính xác không? | Có. |
| Phân loại Reuse / Extend / New có hợp lý không? | Hợp lý. Đặt lịch và xem slot trống giữ nguyên được nhờ thêm trạng thái `held`. Notification phải để New vì hệ thống chưa có chức năng này, đúng như R-03 đã dự trù. |
| Constraint hoặc risk quan trọng nào bị bỏ sót? | Ban đầu thiếu lệch múi giờ (DB chạy UTC, giờ khám theo giờ VN) và trường hợp một mục chờ nhận 2 đề xuất. Cả hai đã được thêm vào bảng risk. |
| Open Question nào cần được làm rõ trước khi thiết kế kiến trúc? | R-01 (có thêm Admin không), R-02 (đổi lịch làm thế nào), A-03 (slot mới có kích hoạt không) và mốc tính hạn phản hồi. Chưa chốt được nên tạm thiết kế theo giả định và ghi Cần xác nhận. |
