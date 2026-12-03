# Output 5 — MoSCoW Prioritization

| ID | User Story | MoSCoW | Lý do | Ghi chú |
| --- | --- | --- | --- | --- |
| US-01 | Patient nhận thông báo khi có đề xuất khung giờ khám phù hợp | Must | Bệnh nhân không biết có đề xuất thì luồng nghiệp vụ không chạy | — |
| US-02 | Patient chấp nhận hoặc từ chối đề xuất trong thời gian quy định | Must | Không có phản hồi thì đề xuất không thành lịch khám; tận dụng chức năng đặt lịch hiện có | — |
| US-05 | Medical Staff đưa bệnh nhân vào danh sách chờ kèm mức ưu tiên y tế | Must | Không có danh sách chờ thì không có bệnh nhân để đề xuất | — |
| US-06 | Hệ thống tự xác định bệnh nhân phù hợp nhất và gửi đề xuất | Must | Giá trị cốt lõi của chức năng; tận dụng luồng hủy lịch, đổi lịch hiện có | — |
| US-07 | Đề xuất không được phản hồi đúng hạn tự chuyển bệnh nhân kế tiếp | Must | Thiếu thì khung giờ bị treo vô thời hạn | — |
| US-08 | Hệ thống ngăn xung đột lịch khi điều phối | Must | Bảo vệ Business Rule không trùng giờ, một slot một bệnh nhân | — |
| US-09 | Medical Staff xem danh sách chờ theo thứ tự xét và trạng thái đề xuất | Must | Medical Staff chịu trách nhiệm về thứ tự ưu tiên y tế, cần giám sát và giải thích được kết quả đề xuất | AI đề xuất Should; nhóm quyết định Must |
| US-10 | Medical Staff gỡ bệnh nhân khỏi danh sách chờ hoặc cập nhật mức ưu tiên | Should | Tránh đề xuất cho bệnh nhân không còn nhu cầu; có thể xử lý thủ công tạm thời | — |
| US-11 | Medical Staff được thông báo khi khung giờ được lấp hoặc không ai nhận | Should | Hỗ trợ xử lý ngoại lệ; có thể theo dõi qua US-09 | — |
| US-03 | Patient xem trạng thái trong danh sách chờ và các đề xuất đã nhận | Could | Tăng trải nghiệm, không ảnh hưởng luồng chính | — |
| US-12 | Admin cấu hình thời gian phản hồi và thời gian tối thiểu trước giờ khám | Won't | Phiên bản này chưa bổ sung vai trò Admin; tham số dùng giá trị mặc định cấu hình hệ thống | Q18 |
| US-13 | Admin quản lý danh mục mức ưu tiên y tế | Won't | Chưa bổ sung vai trò Admin; cần tiêu chí y tế cho từng mức | Q15, Q18 |
| US-14 | Admin xem tỷ lệ khung giờ trống được lấp | Won't | Chưa bổ sung vai trò Admin; không thuộc luồng chính | Q17, Q18 |
| US-04 | Patient đã có lịch được đề xuất khung giờ sớm hơn | Won't | Mâu thuẫn Business Rule "Bệnh nhân chỉ có thể huỷ lịch" | Xem lại khi có quyết định Q19 |
