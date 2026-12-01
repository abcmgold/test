# Bước 2 — Architecture Alternatives

| | Option A — Xử lý đồng bộ trong luồng nghiệp vụ | Option B — Offer Engine trong cùng tiến trình, CSDL là nguồn sự thật | Option C — Event-driven với message broker |
| --- | --- | --- | --- |
| **Ý tưởng chính** | Khi hủy lịch hoặc mở lại slot, ngay trong request đó hệ thống chọn bệnh nhân và tạo đề xuất. Hết hạn xử lý "lười": chỉ kiểm tra khi có người đọc hoặc chấp nhận đề xuất | Service hiện có ghi sự kiện "slot được giải phóng" vào CSDL trong cùng giao dịch. Một Offer Engine chạy định kỳ (10 giây) trong cùng tiến trình Node đọc sự kiện, chọn bệnh nhân, tạo đề xuất và xử lý đề xuất quá hạn | Service phát sự kiện lên message broker (RabbitMQ/Redis). Waitlist Worker và Notification Service chạy thành tiến trình riêng; hết hạn dùng delayed message |
| **Reuse** | appointmentService, slotService, repository hiện có, giao dịch + khóa dòng | appointmentService, slotService, repository hiện có, giao dịch + khóa dòng, chỉ mục duy nhất, `GET /slots/available`, `POST /appointments` | Repository hiện có, các API hiện có |
| **Extend / New** | Extend: appointmentService, slotService (thêm logic chọn ứng viên). New: bảng waitlist, offer, notification; API offer | Extend: appointmentService, slotService (ghi sự kiện), slotRepository (`held`). New: waitlistService, offerService, notificationService, offerEngine, 4 bảng mới, API waitlist/offer/notification | Extend: appointmentService, slotService (phát sự kiện). New: broker, Waitlist Worker, Notification Service, bảng mới, API mới, cấu hình triển khai |
| **Integration Approach** | Gọi trực tiếp trong cùng request, cùng giao dịch | Outbox trong CSDL: service ghi sự kiện → Offer Engine đọc bằng `for update skip locked` | Publish/Subscribe qua broker |
| **Requirement** | US-01, US-02, US-05, US-06, US-08, US-09 / AC-06.x, AC-02.x / BR-02, BR-03, BR-07, BR-08 đáp ứng; **US-07 / AC-07.1 không đáp ứng** (không ai gọi API thì đề xuất không hết hạn) | US-01, 02, 05, 06, 07, 08, 09 / AC-06.x, AC-02.x, AC-07.x / BR-02, BR-03, BR-07, BR-08, WL-BR-01…16 | US-01, 02, 05, 06, 07, 08, 09 / AC-06.x, AC-02.x, AC-07.x / BR-02, BR-03, BR-07, BR-08, WL-BR-01…16; thuận lợi hơn cho BR-04 (dễ thêm kênh thông báo ngoài cho bác sĩ) |
| **Trade-off** | Đơn giản nhất, không thêm thành phần chạy nền; đổi lại hủy lịch chậm hơn, lỗi đề xuất có thể làm hỏng thao tác hủy lịch, service phải gọi service | Đáp ứng hết hạn tự động, không thêm dependency, khởi động lại không mất dữ liệu; đổi lại có độ trễ tối đa một chu kỳ quét và thêm tải truy vấn định kỳ lên CSDL | Mở rộng tốt, tách biệt rõ, dễ thêm kênh SMS/email; đổi lại thêm hạ tầng, thêm dependency, triển khai và vận hành phức tạp |
| **Risk / Assumption** | Vi phạm Success criteria "đề xuất quá hạn xử lý ≤ 60 giây"; vi phạm nguyên tắc service không gọi service | Vòng quét chạy trong tiến trình web: tiến trình dừng thì xử lý dừng (tiếp tục khi khởi động lại) | Vi phạm ràng buộc "không thêm dependency runtime" và "chạy bằng một lệnh"; đội ngũ cần kinh nghiệm vận hành broker |

## Human checkpoint

| Câu hỏi | Nhóm ghi nhận |
| --- | --- |
| Các phương án có thực sự khác nhau về architectural approach không? | Có. A xử lý luôn trong request, B ghi sự kiện vào DB rồi có vòng quét xử lý, C tách hẳn ra broker và worker. Ba cách tổ chức khác nhau thật chứ không chỉ khác chi tiết code. |
| Mỗi phương án có giải quyết các Requirement quan trọng không? | A không đáp ứng US-07: không ai gọi API thì đề xuất không bao giờ hết hạn. B và C đáp ứng đủ các story Must. |
| AI có bỏ sót khả năng Reuse thành phần hiện tại không? | Không thấy sót. Nhóm thấy ý dùng trạng thái `held` khá hay, vì nhờ vậy API xem slot trống và đặt lịch cũ không phải sửa gì. |
| Có component/service mới nào được tạo ra nhưng chưa thực sự cần thiết không? | Ở phương án C: broker, worker và notification service riêng là thừa so với quy mô một bệnh viện. |
| Có phương án nào gây thay đổi quá lớn so với Requirement? | Phương án C, vì phải thêm hạ tầng và đổi cả cách triển khai, trong khi requirement không đòi hỏi tới mức đó. |
| Assumption hoặc Open Question nào có thể làm thay đổi tính khả thi của phương án? | Nếu sau này cần SMS/email hoặc mở rộng cho nhiều bệnh viện thì B sẽ không đủ, lúc đó nên xem lại C. B cũng đang giả định ứng dụng chủ yếu chạy một tiến trình. |
