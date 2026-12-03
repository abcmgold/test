# Output 4 — Acceptance Criteria

| ID | User Story | Loại | Given | When | Then | Business Rules |
| --- | --- | --- | --- | --- | --- | --- |
| AC-06.1 | US-06 | Happy Flow | Khung giờ S1 (BS Hùng, Tim mạch, 09:00 ngày mai) đang có lịch "booked" của Linh; danh sách chờ Tim mạch có Bình (Khẩn cấp) và An (Cao) | Linh hủy lịch, S1 trở lại "available" | Hệ thống gửi đúng một đề xuất S1 cho Bình, hạn phản hồi 15 phút; S1 không còn hiển thị "available"; Bình nhận thông báo | BR-08, WL-BR-02, WL-BR-03, WL-BR-05, WL-BR-06, WL-BR-07, WL-BR-12 |
| AC-06.2 | US-06 | Alternative Flow | An và Chi cùng mức Cao, An đăng ký trước; không có bệnh nhân Khẩn cấp phù hợp; S1 đang bị Medical Staff đánh dấu bận, không có lịch hẹn | Medical Staff mở lại S1 ("available") | Đề xuất S1 gửi cho An *(sửa 2026-12-01: kích hoạt bằng mở lại slot thay cho đổi lịch — Q23)* | WL-BR-02, WL-BR-05 |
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

## Bổ sung (nhóm duyệt 2026-12-01)

| ID | User Story | Loại | Given | When | Then | Business Rules |
| --- | --- | --- | --- | --- | --- | --- |
| AC-06.7 | US-06 | Exception Flow | S1 đang "held" cho đề xuất của Bình | Medical Staff mở lại S1 ("available") | Từ chối 409 "Khung giờ đang giữ cho đề xuất"; đề xuất của Bình giữ nguyên | WL-BR-07 |
| AC-06.8 | US-06 | Exception Flow | S1 09:00 đang "held" cho đề xuất của Bình | Medical Staff đổi giờ S1 sang 10:00 | Đề xuất của Bình bị hủy (lý do điều chỉnh khung giờ), Bình được thông báo; S1 trở về "available" và được xác định lại ứng viên với giờ mới | WL-BR-11 |
| AC-05.1 | US-05 | Happy Flow | Bình chưa có mục chờ Tim mạch | Medical Staff thêm Bình vào Tim mạch, mức Khẩn cấp | Mục chờ "waiting" được tạo, ghi thời gian đăng ký và người tạo *(vế "Bình xem mục chờ của mình" thuộc US-03 — Could, phase sau; sửa sau /speckit-analyze I2)* | WL-BR-01 |
| AC-05.2 | US-05 | Alternative Flow | BS Hùng thuộc Tim mạch | Medical Staff thêm Bình vào Tim mạch, chỉ định BS Hùng | Mục chờ lưu bác sĩ chỉ định; Bình chỉ được xét cho khung giờ của BS Hùng | WL-BR-01, WL-BR-03 |
| AC-05.3 | US-05 | Exception Flow | Bình đang có mục "waiting" ở Tim mạch | Medical Staff thêm Bình vào Tim mạch lần nữa | Từ chối 409; không tạo mục mới | WL-BR-01 |
| AC-05.4 | US-05 | Invalid Data | BS Hùng không thuộc Da liễu, hoặc mức ưu tiên ngoài Khẩn cấp / Cao / Thường | Medical Staff lưu mục chờ | Từ chối 400; không tạo mục chờ | WL-BR-01 |
| AC-05.5 | US-05 | Exception Flow | Người dùng đăng nhập là Patient | Gửi yêu cầu thêm mục chờ | Từ chối 403 | WL-BR-13, WL-BR-15 |
| AC-01.1 | US-01 | Happy Flow | Hệ thống vừa tạo đề xuất S1 cho Bình | Bình xem thông báo | Có thông báo nêu bác sĩ, ngày giờ khung giờ và hạn phản hồi; đề xuất hiển thị trong danh sách đề xuất của Bình | WL-BR-06, WL-BR-12 |
| AC-01.2 | US-01 | Alternative Flow | Đề xuất S1 của Bình bị hủy do Medical Staff đánh dấu S1 bận | Bình xem thông báo | Có thông báo đề xuất đã bị hủy | WL-BR-11, WL-BR-12 |
| AC-01.3 | US-01 | Exception Flow | Bình có thông báo đề xuất | An xem thông báo | An không thấy thông báo của Bình | WL-BR-13 |
| AC-01.4 | US-01 | Exception Flow | Ghi thông báo cho Bình gặp lỗi CSDL khi tạo đề xuất S1 | Hệ thống tạo đề xuất | Toàn bộ giao dịch hủy: không có đề xuất "đếm giờ" mà Bình không được thông báo; S1 không bị giữ; lần quét sau thử lại | WL-BR-06, WL-BR-12 |
| AC-08.1 | US-08 | Conflict | S1 đang "held" cho đề xuất của Bình | Patient khác đặt lịch trực tiếp S1 | Từ chối 409; không tạo lịch hẹn | BR-03, BR-07, WL-BR-07 |
| AC-08.2 | US-08 | Conflict | Bình có đề xuất S1 còn hạn | Bình gửi chấp nhận hai lần gần như đồng thời | Chỉ một lịch hẹn được tạo; yêu cầu còn lại nhận 409 "Đề xuất đã được xử lý" | BR-03, WL-BR-08 |
| AC-08.3 | US-08 | Alternative Flow | Bình có mục chờ Tim mạch và Da liễu; có đề xuất S1 (Tim mạch 09:00) và S2 (Da liễu 14:00) | Bình chấp nhận cả hai | Hai lịch hẹn được tạo; cả hai mục chờ chuyển "scheduled" | BR-02, WL-BR-16 (Q20) |
| AC-08.4 | US-08 | Alternative Flow | Bình có mục chờ Tim mạch và Da liễu | Bình chấp nhận đề xuất Tim mạch | Chỉ mục chờ Tim mạch chuyển "scheduled"; mục chờ Da liễu vẫn "waiting" | WL-BR-08 (Q21) |
| AC-08.5 | US-08 | Conflict | Bình đang giữ đề xuất S1 (Tim mạch 09:00) | S3 (Da liễu 09:00 cùng ngày) trở lại "available" | Bình bị bỏ qua cho S3; đề xuất S3 gửi người kế tiếp | BR-02, WL-BR-04 |
| AC-09.1 | US-09 | Happy Flow | Tim mạch có An (Cao, đăng ký ngày 1), Bình (Khẩn cấp, ngày 2), Chi (Cao, ngày 0) | Medical Staff xem danh sách chờ Tim mạch | Thứ tự Bình → Chi → An; mỗi mục hiển thị mức ưu tiên và thời gian đăng ký | WL-BR-05 |
| AC-09.2 | US-09 | Alternative Flow | Có đề xuất ở trạng thái đang chờ, đã hết hạn, đã từ chối | Medical Staff lọc đề xuất "đã hết hạn" | Chỉ hiển thị đề xuất đã hết hạn, kèm bệnh nhân, khung giờ | WL-BR-09 |
| AC-09.3 | US-09 | Exception Flow | Người dùng đăng nhập là Patient | Xem danh sách chờ của nhân viên | Từ chối 403 | WL-BR-13 |
