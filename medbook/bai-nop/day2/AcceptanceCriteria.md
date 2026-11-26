# Output 4 — Acceptance Criteria (cho 03 User Stories)

| ID | User Story | Loại | Given | When | Then | Business Rules |
| --- | --- | --- | --- | --- | --- | --- |
| AC-06.1 | US-06 | Happy Flow | Khung giờ S1 (BS Hùng, Tim mạch, 09:00 ngày mai) đang có lịch "booked" của Linh; danh sách chờ Tim mạch có Bình (Khẩn cấp) và An (Cao) | Linh hủy lịch, S1 trở lại "available" | Hệ thống gửi đúng một đề xuất S1 cho Bình, hạn phản hồi 15 phút; S1 không còn hiển thị "available"; Bình nhận thông báo | BR-08, WL-BR-02, WL-BR-03, WL-BR-05, WL-BR-06, WL-BR-07, WL-BR-12 |
| AC-06.2 | US-06 | Alternative Flow | An và Chi cùng mức Cao, An đăng ký trước; không có bệnh nhân Khẩn cấp phù hợp | Medical Staff đổi lịch của Linh sang khung giờ khác, S1 trở lại "available" | Đề xuất S1 gửi cho An | BR-05, WL-BR-02, WL-BR-05 |
| AC-06.3 | US-06 | Alternative Flow | Hai khung giờ S1, S2 cùng 09:00 ngày mai (hai bác sĩ Tim mạch) cùng trở lại "available" | Hệ thống xác định bệnh nhân cho cả hai khung giờ | Bình chỉ nhận đề xuất cho một khung giờ; khung giờ còn lại đề xuất cho An | WL-BR-04, WL-BR-07 |
| AC-06.4 | US-06 | Exception Flow | Bình đã có lịch "booked" lúc 09:00 ngày mai với bác sĩ khác | S1 trở lại "available" | Bình bị bỏ qua; đề xuất gửi cho An | BR-02, WL-BR-04 |
| AC-06.5 | US-06 | Exception Flow | S1 bắt đầu sau 20 phút | Linh hủy lịch | Không gửi đề xuất; S1 giữ "available" | BR-07, WL-BR-10 |
| AC-06.6 | US-06 | Exception Flow | Danh sách chờ Tim mạch chỉ có Dũng (chỉ định BS Lan) | S1 (BS Hùng) trở lại "available" | Không gửi đề xuất; S1 giữ "available"; Medical Staff được thông báo không có bệnh nhân phù hợp | WL-BR-03, WL-BR-10, WL-BR-12 |
| AC-02.1 | US-02 | Happy Flow | Bình có đề xuất S1 còn 10 phút | Bình chấp nhận | Lịch hẹn S1 của Bình trạng thái "booked", S1 chuyển "booked"; Bình rời danh sách chờ Tim mạch; Bình và Medical Staff nhận thông báo; lịch chờ nhân viên xác nhận | BR-08, BR-10, WL-BR-08, WL-BR-12 |
| AC-02.2 | US-02 | Alternative Flow | Bình có đề xuất S1 còn hạn | Bình từ chối | Bình vẫn ở danh sách chờ; đề xuất S1 gửi cho An; Bình không được đề xuất lại S1 | WL-BR-04, WL-BR-09 |
| AC-02.3 | US-02 | Exception Flow | Đề xuất S1 thuộc về Bình | An gửi yêu cầu chấp nhận đề xuất của Bình | Từ chối vì không đủ quyền; không tạo lịch hẹn | WL-BR-13 |
| AC-02.4 | US-02 | Exception Flow | Đề xuất của Bình đã quá hạn | Bình chấp nhận | Từ chối với thông báo "Đề xuất đã hết hạn"; không tạo lịch hẹn | WL-BR-06 |
| AC-02.5 | US-02 | Exception Flow | Medical Staff vừa đánh dấu S1 bận do bác sĩ thay đổi lịch làm việc | Bình chấp nhận đề xuất S1 | Từ chối với thông báo khung giờ không còn khả dụng; đề xuất bị hủy; Bình vẫn ở danh sách chờ | BR-07, WL-BR-11 |
| AC-02.6 | US-02 | Exception Flow | Sau khi nhận đề xuất, Bình có lịch khác lúc 09:00 ngày mai | Bình chấp nhận S1 | Từ chối vì trùng giờ; đề xuất S1 gửi cho An | BR-02, WL-BR-04, WL-BR-09 |
| AC-07.1 | US-07 | Happy Flow | Đề xuất S1 gửi Bình lúc 08:00, hạn 08:15; Bình không phản hồi | Thời gian qua 08:15 | Trong ≤ 60 giây đề xuất của Bình hết hạn; An nhận đề xuất S1 với hạn 15 phút; Bình vẫn ở danh sách chờ, không được đề xuất lại S1 | WL-BR-06, WL-BR-09 |
| AC-07.2 | US-07 | Alternative Flow | Bình hết hạn, An từ chối, Chi hết hạn | Không còn bệnh nhân phù hợp | S1 trở lại "available"; Medical Staff được thông báo không có bệnh nhân nhận | WL-BR-10, WL-BR-12 |
| AC-07.3 | US-07 | Alternative Flow | Giá trị X trong cấu hình hệ thống được đổi từ 15 thành 10 phút sau khi đề xuất của Bình được gửi | Đề xuất của Bình hết hạn | Đề xuất của Bình dùng hạn 15 phút; đề xuất tiếp theo cho An dùng hạn 10 phút | WL-BR-06, WL-BR-14 |
| AC-07.4 | US-07 | Exception Flow | Đề xuất của Bình hết hạn khi S1 chỉ còn 25 phút nữa bắt đầu | Hệ thống xử lý hết hạn | Không gửi đề xuất mới; S1 trở lại "available" | WL-BR-10 |
| AC-07.5 | US-07 | Exception Flow | Đề xuất của Bình vừa chạm hạn | Bình chấp nhận đúng lúc hệ thống xử lý hết hạn | Chỉ một kết quả có hiệu lực: có lịch hẹn, hoặc đề xuất hết hạn và không có lịch hẹn — không bao giờ cả hai | BR-03, WL-BR-07 |
