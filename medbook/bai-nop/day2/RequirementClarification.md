# Output 2 — Requirement Clarification Log

| ID | Câu hỏi | Lý do cần làm rõ | Category | Trạng thái trả lời | Ghi chú / Giả định |
| --- | --- | --- | --- | --- | --- |
| Q1 | Nếu nhiều bệnh nhân cùng mức ưu tiên thì ưu tiên theo tiêu chí nào? | Kết quả chọn phải nhất quán, giải thích được với bệnh nhân | Business Rule | Answered | Ưu tiên theo mức độ khẩn cấp, sau đó theo thời gian đăng ký |
| Q2 | Mức ưu tiên y tế có mấy mức? Ai gán, khi nào? | Là tiêu chí chọn bệnh nhân quan trọng nhất | Business Rule | Answered | 3 mức Khẩn cấp > Cao > Thường; Medical Staff gán khi đưa bệnh nhân vào danh sách chờ |
| Q3 | Bệnh nhân chờ theo chuyên khoa hay theo bác sĩ? | Quyết định tập bệnh nhân phù hợp với mỗi khung giờ | Business Rule | Answered | Theo chuyên khoa; có thể chỉ định một bác sĩ, khi đó chỉ nhận khung giờ của bác sĩ đó |
| Q4 | Bệnh nhân có bao lâu (X phút) để phản hồi đề xuất? Ai thay đổi được? | Quá dài khung giờ bị treo, quá ngắn bệnh nhân lỡ đề xuất | Business Rule | Answered | Mặc định 15 phút; Admin cấu hình |
| Q5 | Patient, Medical Staff, Admin mỗi bên làm gì trong chức năng mới? | Xác định quyền và trách nhiệm của các actor | Actor & Permission | Answered | Patient nhận và phản hồi đề xuất của mình; Medical Staff thêm/gỡ danh sách chờ, gán mức ưu tiên, theo dõi điều phối; Admin cấu hình tham số |
| Q6 | Bệnh nhân từ chối có bị loại khỏi danh sách chờ? Có được đề xuất lại? | Ảnh hưởng công bằng và trải nghiệm bệnh nhân | Process | Answered | Vẫn ở danh sách chờ; không được đề xuất lại đúng khung giờ đã từ chối |
| Q7 | Bệnh nhân không phản hồi trong X phút thì xử lý thế nào? | Tránh khung giờ bị khóa vì một bệnh nhân không trả lời | Process | Answered | Đề xuất tự hết hạn trong ≤ 60 giây sau hạn, chuyển bệnh nhân kế tiếp |
| Q8 | Nhiều khung giờ cùng khả dụng thì phân bổ thế nào? | Tránh một bệnh nhân giữ nhiều đề xuất cùng lúc | Process | Answered | Xử lý từng khung giờ theo thứ tự trở nên khả dụng; một bệnh nhân không giữ hai đề xuất trùng giờ |
| Q9 | Bệnh nhân phù hợp đã có lịch trùng giờ thì sao? Khung giờ bị điều chỉnh khi đang đề xuất thì sao? | Bảo đảm không trùng giờ, một slot một bệnh nhân | Exception | Answered | Bỏ qua bệnh nhân trùng giờ, kiểm tra lại khi chấp nhận; khung giờ đang đề xuất bị đánh dấu bận thì hủy đề xuất và thông báo bệnh nhân |
| Q10 | Những sự kiện nào làm khung giờ "trở nên khả dụng"? | Xác định phạm vi kích hoạt đề xuất | Process | Answered | Mọi trường hợp khung giờ chuyển sang "available": hủy lịch, đổi lịch, điều chỉnh lịch làm việc của bác sĩ, thêm khung giờ theo kế hoạch khám |
| Q11 | Trong thời gian chờ phản hồi, người khác có đặt được khung giờ đó không? | Tránh khung giờ đang đề xuất bị người khác đặt mất | Data | Answered | Không; khung giờ được giữ cho đề xuất |
| Q12 | Khung giờ sắp bắt đầu có còn gửi đề xuất? Không còn bệnh nhân phù hợp thì sao? | Bệnh nhân không kịp đến khám; khung giờ không bị khóa | Exception | Answered | Không gửi nếu còn < 30 phút (Admin cấu hình); hết bệnh nhân phù hợp thì khung giờ giữ "available" và thông báo Medical Staff |
| Q13 | Thông báo qua kênh nào, cho ai, nội dung gì? | Yêu cầu "thông báo đầy đủ cho tất cả các bên" | Notification | Answered | Qua chức năng Thông báo lịch khám hiện có. Patient: đề xuất mới, kết quả. Medical Staff: khung giờ được lấp hoặc không ai nhận. Lịch đã xác nhận thông báo cho bác sĩ |
| Q14 | Bệnh nhân được xem những thông tin gì? | Mức ưu tiên y tế là thông tin nhạy cảm | Privacy & Security | Answered | Chỉ đề xuất và mục chờ của mình; không thấy mức ưu tiên và thông tin bệnh nhân khác |
| Q15 | Căn cứ y tế nào để xếp bệnh nhân vào mức Khẩn cấp / Cao / Thường? | Tránh phân loại chủ quan, khiếu nại | Business Rule | Open | — |
| Q16 | Có nâng mức ưu tiên theo thời gian chờ hoặc giới hạn thời gian chờ tối đa không? | Tránh bệnh nhân mức ưu tiên thấp phải chờ vô hạn | Business Rule | Open | — |
| Q17 | Tỷ lệ khung giờ trống được lấp hiện nay là bao nhiêu? Mục tiêu tăng bao nhiêu? | Cần số liệu để đo Success criteria | Success Metric | Open | — |
| Q18 | Có bổ sung vai trò Admin vào hệ thống không? | Actors có Admin nhưng Business Rule ghi hệ thống chỉ có 2 vai trò patient và staff | Actor & Permission | Open | — |
| Q19 | Bệnh nhân đã có lịch có được đề xuất khung giờ sớm hơn không? | Business Rule "Bệnh nhân chỉ có thể huỷ lịch" | Scope | Open | Giả định: ngoài phạm vi phiên bản này |
