# Bước 4 — Component Design (Structural View)

| Component | Reuse / New / Extend | Responsibility | Requirement liên quan |
| --- | --- | --- | --- |
| demoAuth, requireRole | Extend | Xác thực demo, phân quyền theo vai trò; thêm vai trò `admin` theo giả định A-01 — Cần xác nhận R-01 (mâu thuẫn BR-12) | US-12 · chuẩn bị cho US-13, US-14 (phase sau) · WL-BR-14 |
| doctorRepository | Reuse | Tra cứu chuyên khoa, bác sĩ để kiểm tra mục chờ | US-05, WL-BR-01 |
| appointmentService | Extend | Hủy lịch: đổi slot về `available` và ghi sự kiện giải phóng slot trong cùng giao dịch. Đặt lịch, xác nhận lịch giữ nguyên | US-06, AC-06.1, BR-08, BR-10 |
| slotService | Extend | Tạo slot, mở lại slot: ghi sự kiện giải phóng slot. Chặn slot đang `held`: hủy đề xuất, thông báo bệnh nhân. Đổi giờ slot đang `held`: hủy đề xuất, thông báo bệnh nhân, nhả slot và ghi sự kiện giải phóng slot. Không cho mở lại slot đang `held`. Mọi thay đổi trạng thái slot chạy trong giao dịch có khóa dòng | US-06, US-08, AC-06.2, AC-02.5, BR-11, WL-BR-02, WL-BR-11 |
| slotRepository | Extend | Đọc/ghi slot; thêm trạng thái `held`; khóa slot kèm ngày, giờ, bác sĩ, chuyên khoa | WL-BR-07 |
| appointmentRepository | Extend | Tạo lịch hẹn; thêm truy vấn lịch hoạt động trùng giờ của một bệnh nhân | BR-02, AC-06.4, AC-02.6 |
| waitlistService | New | Thêm, cập nhật, gỡ mục chờ (gỡ mục đang có đề xuất: hủy đề xuất, nhả slot, ghi sự kiện giải phóng slot); kiểm tra bác sĩ thuộc chuyên khoa; trả danh sách theo thứ tự xét; ẩn mức ưu tiên với bệnh nhân | US-05, US-09, US-10 · US-03 (phase sau) · WL-BR-01, WL-BR-13 |
| waitlistRepository | New | SQL cho `waitlist_entries`, truy vấn chọn ứng viên | WL-BR-03, WL-BR-04, WL-BR-05 |
| offerService | New | Chọn ứng viên và tạo đề xuất (mỗi slot tối đa một đề xuất pending theo WL-BR-07; mỗi mục chờ tối đa một đề xuất pending — quyết định thiết kế, vượt WL-BR-04 — Cần xác nhận); chấp nhận, từ chối, hết hạn, hủy đề xuất; chuyển người kế tiếp; giữ/nhả slot; ghi thông báo — mỗi thao tác một giao dịch | US-02, US-06, US-07, US-08, WL-BR-03…11 |
| offerRepository | New | SQL cho `appointment_offers`; chuyển trạng thái có điều kiện `where status = 'pending'` | WL-BR-07, WL-BR-09 |
| slotEventRepository | New | Ghi và lấy sự kiện giải phóng slot (`for update skip locked`) | WL-BR-02 |
| offerEngine (worker) | New | Vòng quét 10 giây: xử lý sự kiện giải phóng slot theo thứ tự phát sinh (Q8), xử lý đề xuất quá hạn; gọi offerService | US-06, US-07, AC-07.1, Q8 |
| notificationService, notificationRepository | New | Ghi và đọc thông báo trong ứng dụng cho bệnh nhân và nhân viên; xây mới theo R-03 vì hệ thống chưa có chức năng Thông báo lịch khám (Q13, A-02 chưa đúng hiện trạng) | US-01, US-11, WL-BR-12 |
| settingsService, settingsRepository, settings.routes | New | Đọc/cập nhật thời gian phản hồi và thời gian tối thiểu trước giờ khám; chỉ Admin được cập nhật | US-12, US-07, AC-07.3, WL-BR-06, WL-BR-10, WL-BR-14 |
| waitlist.routes, offers.routes, notifications.routes | New | Nhận/trả HTTP, gọi service tương ứng | US-01, 02, 03, 05, 09, 10, 12 |
| server.js | Extend | Đăng ký route mới; khởi động offerEngine sau migrate/seed | US-07 |
| migrate.js, seed.js | Extend | Tạo bảng mới, mở rộng CHECK `slots.status` và `users.role`; thêm tài khoản admin (Cần xác nhận R-01); dữ liệu mẫu chỉ thêm khi chưa có | — |
| patient.js (giao diện bệnh nhân) | Extend | MVP: mục "Đề xuất của tôi" (chấp nhận/từ chối, thời gian còn lại), thông báo · Phase sau: "Danh sách chờ của tôi" | US-01, US-02 (MVP) · US-03 (Could, phase sau) |
| staff.js (giao diện nhân viên) | Extend | Tab "Danh sách chờ" (thêm, gỡ, cập nhật ưu tiên), trạng thái đề xuất, slot `held`, thông báo | US-05, US-09, US-10, US-11 |

## Human checkpoint – Architecture Blueprint

| Câu hỏi | Nhóm ghi nhận |
| --- | --- |
| Component boundary và responsibility có hợp lý không? | Hợp lý. Có một chỗ AI để waitlistService gọi sang offerService, vi phạm nguyên tắc service không gọi service. Têu cầu sửa lại: gỡ mục chờ thì hủy đề xuất qua repository rồi phát sự kiện SlotReleased. |
| Có ưu tiên Reuse → Extend → New không? | Có. Tận dụng hết phần đặt lịch, xác nhận lịch và transaction có sẵn, chỉ thêm mới những gì hệ thống chưa có. |
| Có component/API/entity nào được thêm nhưng chưa có lý do rõ ràng không? | Phần settings (bảng và API cho Admin) chỉ có lý do khi R-01 được duyệt. |
| Critical Interaction Flow có thực hiện đúng Requirement không? | Main flow đúng. Bổ sung thêm E5b (đổi giờ slot đang giữ), E6 và E7 (chấp nhận đề xuất đã hủy, bấm chấp nhận 2 lần) cho đủ các trường hợp. |
| Data ownership và State Transition có rõ ràng không? | Rõ. Ràng buộc mỗi mục chờ chỉ một đề xuất pending được thêm sau review, vì phát hiện bệnh nhân có thể nhận 2 lịch cho cùng một nhu cầu. Ràng buộc này vượt WL-BR-04 nên đang để Cần xác nhận. |
| Có design element nào không truy vết được về Requirement/AC/Business Rule không? | Chỉ có ràng buộc một đề xuất pending mỗi mục chờ là chưa có mã BR trong Activity 1. Đã ghi chú là quyết định thiết kế và đề xuất bổ sung BR ở vòng sau. |
| Có điểm nào AI tự giả định cần được xác nhận không? | Có: tính hạn phản hồi từ lúc tạo đề xuất, giữ slot bằng trạng thái `held`, quy đổi giờ theo Asia/Ho_Chi_Minh. Đồng ý cả ba nhưng vẫn ghi rõ để xác nhận lại. |
