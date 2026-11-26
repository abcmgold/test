# Bước 4 — Component Design (Structural View)

| Component | Reuse / New / Extend | Responsibility | Requirement liên quan |
| --- | --- | --- | --- |
| demoAuth, requireRole | Reuse | Xác thực demo, phân quyền theo 2 vai trò patient, staff (giữ BR-12; Admin để phiên bản sau) | US-02, US-05, US-09, WL-BR-13, WL-BR-15 |
| doctorRepository | Reuse | Tra cứu chuyên khoa, bác sĩ để kiểm tra mục chờ | US-05, WL-BR-01 |
| appointmentService | Extend | Hủy lịch: đổi slot về `available` và ghi sự kiện giải phóng slot trong cùng giao dịch. Đặt lịch, xác nhận lịch giữ nguyên | US-06, AC-06.1, BR-08, BR-10 |
| slotService | Extend | Tạo slot, mở lại slot: ghi sự kiện giải phóng slot. Chặn slot đang `held`: hủy đề xuất, thông báo bệnh nhân. Không cho mở lại slot đang `held`. Mọi thay đổi trạng thái slot chạy trong giao dịch có khóa dòng | US-06, US-08, AC-06.2, AC-02.5, BR-11, WL-BR-02, WL-BR-11 |
| slotRepository | Extend | Đọc/ghi slot; thêm trạng thái `held`; khóa slot kèm ngày, giờ, bác sĩ, chuyên khoa | WL-BR-07 |
| appointmentRepository | Extend | Tạo lịch hẹn; thêm truy vấn lịch hoạt động trùng giờ của một bệnh nhân | BR-02, AC-06.4, AC-02.6 |
| waitlistService | New | Thêm, cập nhật, gỡ mục chờ (gỡ mục đang có đề xuất: hủy đề xuất, nhả slot, ghi sự kiện giải phóng slot); kiểm tra bác sĩ thuộc chuyên khoa; trả danh sách theo thứ tự xét; ẩn mức ưu tiên với bệnh nhân | US-05, US-09, US-10 · US-03 (phase sau) · WL-BR-01, WL-BR-13 |
| waitlistRepository | New | SQL cho `waitlist_entries`, truy vấn chọn ứng viên | WL-BR-03, WL-BR-04, WL-BR-05 |
| offerService | New | Chọn ứng viên và tạo đề xuất (mỗi slot và mỗi mục chờ tối đa một đề xuất pending); chấp nhận, từ chối, hết hạn, hủy đề xuất; chuyển người kế tiếp; giữ/nhả slot; ghi thông báo — mỗi thao tác một giao dịch | US-02, US-06, US-07, US-08, WL-BR-03…11 |
| offerRepository | New | SQL cho `appointment_offers`; chuyển trạng thái có điều kiện `where status = 'pending'` | WL-BR-07, WL-BR-09 |
| slotEventRepository | New | Ghi và lấy sự kiện giải phóng slot (`for update skip locked`) | WL-BR-02 |
| offerEngine (worker) | New | Vòng quét 10 giây: xử lý sự kiện giải phóng slot, xử lý đề xuất quá hạn; gọi offerService | US-06, US-07, AC-07.1 |
| notificationService, notificationRepository | New | Ghi và đọc thông báo trong ứng dụng cho bệnh nhân và nhân viên | US-01, US-11, WL-BR-12 |
| config.js | New | Đọc tham số `OFFER_TTL_MINUTES` (mặc định 15) và `OFFER_MIN_LEAD_MINUTES` (mặc định 30) từ biến môi trường | US-07, AC-07.3, WL-BR-06, WL-BR-10, WL-BR-14 |
| waitlist.routes, offers.routes, notifications.routes | New | Nhận/trả HTTP, gọi service tương ứng | US-01, 02, 03, 05, 09, 10 |
| server.js | Extend | Đăng ký route mới; khởi động offerEngine sau migrate/seed | US-07 |
| migrate.js, seed.js | Extend | Tạo bảng mới, mở rộng CHECK `slots.status`; dữ liệu mẫu chỉ thêm khi chưa có | — |
| patient.js (giao diện bệnh nhân) | Extend | MVP: mục "Đề xuất của tôi" (chấp nhận/từ chối, thời gian còn lại), thông báo · Phase sau: "Danh sách chờ của tôi" | US-01, US-02 (MVP) · US-03 (Could, phase sau) |
| staff.js (giao diện nhân viên) | Extend | Tab "Danh sách chờ" (thêm, gỡ, cập nhật ưu tiên), trạng thái đề xuất, slot `held`, thông báo | US-05, US-09, US-10, US-11 |

## Human checkpoint – Architecture Blueprint

| Câu hỏi | Nhóm ghi nhận |
| --- | --- |
| Component boundary và responsibility có hợp lý không? | |
| Có ưu tiên Reuse → Extend → New không? | |
| Có component/API/entity nào được thêm nhưng chưa có lý do rõ ràng không? | |
| Critical Interaction Flow có thực hiện đúng Requirement không? | |
| Data ownership và State Transition có rõ ràng không? | |
| Có design element nào không truy vết được về Requirement/AC/Business Rule không? | |
| Có điểm nào AI tự giả định cần được xác nhận không? | |
