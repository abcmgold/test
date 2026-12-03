# Output 3 — User Story Backlog

| ID | User Story | Actor | Mục tiêu | Phạm vi | Liên kết Business Goal |
| --- | --- | --- | --- | --- | --- |
| US-01 | Là Patient trong danh sách chờ, tôi muốn nhận thông báo khi có đề xuất khung giờ khám phù hợp, để biết ngay có cơ hội khám sớm hơn mà không cần chờ nhân viên gọi điện | Patient | Bệnh nhân biết có đề xuất ngay khi được gửi | In scope | BG-02, BG-05 |
| US-02 | Là Patient, tôi muốn chấp nhận hoặc từ chối đề xuất trong thời gian quy định, để chủ động quyết định lịch khám của mình | Patient | Bệnh nhân phản hồi đề xuất ngay trên hệ thống | In scope | BG-02, BG-04, BG-05 |
| US-03 | Là Patient, tôi muốn xem trạng thái của mình trong danh sách chờ và các đề xuất đã nhận, để yên tâm và không phải gọi điện hỏi | Patient | Minh bạch trạng thái chờ cho bệnh nhân | In scope | BG-05 |
| US-04 | Là Patient đã có lịch khám, tôi muốn được đề xuất khung giờ sớm hơn khi có slot trống, để được khám sớm hơn | Patient | Dời lịch sớm hơn khi có slot trống | Out of scope | BG-02, BG-04 |
| US-05 | Là Medical Staff, tôi muốn đưa bệnh nhân vào danh sách chờ theo chuyên khoa (tùy chọn bác sĩ) kèm mức ưu tiên y tế, để hệ thống có dữ liệu xác định bệnh nhân phù hợp | Medical Staff | Có danh sách chờ trên hệ thống, có mức ưu tiên | In scope | BG-01, BG-03 |
| US-06 | Là Medical Staff, tôi muốn khi có khung giờ trống hệ thống tự xác định bệnh nhân phù hợp nhất và gửi đề xuất, để không phải rà soát, so sánh và liên hệ từng bệnh nhân | Medical Staff | Tự động chọn đúng bệnh nhân và gửi đề xuất | In scope | BG-01, BG-02, BG-03, BG-04 |
| US-07 | Là Medical Staff, tôi muốn đề xuất không được phản hồi đúng hạn tự chuyển sang bệnh nhân kế tiếp, để khung giờ không bị bỏ trống vì chờ một người | Medical Staff | Khung giờ không bị treo khi bệnh nhân không phản hồi | In scope | BG-03, BG-04 |
| US-08 | Là Medical Staff, tôi muốn hệ thống ngăn xung đột lịch khi điều phối, để không bệnh nhân nào bị trùng giờ và không slot nào có hai bệnh nhân | Medical Staff | Không xảy ra trùng giờ, trùng slot | In scope | BG-03, BG-05 |
| US-09 | Là Medical Staff, tôi muốn xem danh sách chờ theo thứ tự xét và trạng thái các đề xuất, để kiểm soát và giải thích được kết quả điều phối | Medical Staff | Giám sát được việc hệ thống tự động đề xuất | In scope | BG-01, BG-03 |
| US-10 | Là Medical Staff, tôi muốn gỡ bệnh nhân khỏi danh sách chờ hoặc cập nhật mức ưu tiên, để danh sách chờ phản ánh đúng nhu cầu hiện tại | Medical Staff | Danh sách chờ luôn đúng thực tế | In scope | BG-01 |
| US-11 | Là Medical Staff, tôi muốn được thông báo khi khung giờ đã được lấp hoặc không có bệnh nhân nào nhận, để kịp xử lý khi cần | Medical Staff | Nắm kết quả điều phối không cần kiểm tra thủ công | In scope | BG-03 |
| US-12 | Là Admin, tôi muốn cấu hình thời gian phản hồi X phút và thời gian tối thiểu trước giờ khám, để điều chỉnh cơ chế đề xuất theo thực tế vận hành | Admin | Tham số đề xuất điều chỉnh được | Out of scope | BG-03, BG-04 |
| US-13 | Là Admin, tôi muốn quản lý danh mục mức ưu tiên y tế, để thống nhất cách phân loại trong toàn bệnh viện | Admin | Phân loại mức ưu tiên thống nhất | Out of scope | BG-01 |
| US-14 | Là Admin, tôi muốn xem tỷ lệ khung giờ trống được lấp và thời gian lấp trung bình, để đánh giá hiệu quả chức năng | Admin | Đo được hiệu quả chức năng | Out of scope | BG-03, BG-04 |
