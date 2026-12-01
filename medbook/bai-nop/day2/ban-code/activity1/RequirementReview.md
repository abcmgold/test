# Output 6 — Requirement Review Report

## 1. Kiểm tra tính đầy đủ

| Thành phần | Kết quả | Nhận xét |
| --- | --- | --- |
| Business Problem Canvas | Đủ | Có vấn đề nghiệp vụ, mục tiêu, giá trị, stakeholders, in/out scope, constraints, success criteria |
| Requirement Clarification Log | Đủ | 19 câu hỏi: 15 đã trả lời, 4 còn mở |
| User Story Backlog | Đủ | 14 user story theo 3 actor Patient, Medical Staff, Admin (story của Admin để Won't) và 5 Business Goal |
| Acceptance Criteria | Đủ | 17 tiêu chí cho US-06, US-02, US-07; có Happy, Alternative, Exception Flow |
| MoSCoW Prioritization | Đủ | 7 Must, 2 Should, 1 Could, 4 Won't |

## 2. Các gap / mâu thuẫn

| ID | Loại | Mô tả | Mức độ |
| --- | --- | --- | --- |
| R-01 | Mâu thuẫn | Actors gồm Admin nhưng Business Rule ghi "hệ thống chỉ có 2 vai trò: patient và staff" | High |
| R-02 | Mâu thuẫn | "Đổi lịch" là chức năng hiện có nhưng danh sách API hiện có không có thao tác đổi lịch | Medium |
| R-03 | Mâu thuẫn | "Thông báo lịch khám" là chức năng hiện có và lịch đã xác nhận phải thông báo cho bác sĩ, nhưng Database và API hiện có không có phần thông báo | High |
| R-04 | Mâu thuẫn | Chức năng "Rescheduling" gợi ý dời lịch sớm hơn cho bệnh nhân đã có lịch, nhưng Business Rule ghi "Bệnh nhân chỉ có thể huỷ lịch" | Medium |
| R-05 | Gap | Chưa có tiêu chí y tế cho từng mức ưu tiên Khẩn cấp / Cao / Thường | High |
| R-06 | Gap | Ưu tiên tuyệt đối theo mức khẩn cấp có thể khiến bệnh nhân mức ưu tiên thấp chờ vô hạn (Fairness) | High |
| R-07 | Gap | Chưa có yêu cầu lưu vết ai thêm, gỡ, đổi mức ưu tiên và bệnh nhân nào được đề xuất khi nào | Medium |
| R-08 | Gap | Chưa xác định Medical Staff, Admin được xem thông tin mức ưu tiên y tế ở phạm vi nào (Privacy) | Medium |
| R-09 | Gap | Chưa có yêu cầu phi chức năng về độ tin cậy: đề xuất hết hạn phải được xử lý tự động, không mất dữ liệu khi hệ thống khởi động lại | Medium |
| R-10 | Gap | Khung giờ hiện chỉ có trạng thái available/booked, chưa thể hiện trạng thái "đang giữ cho đề xuất" | Medium |
| R-11 | Gap | Success criteria "tăng tỷ lệ sử dụng lịch khám" chưa có số liệu hiện trạng và mức mục tiêu | Medium |
| R-12 | Gap | Chưa xác định múi giờ chuẩn để tính hạn phản hồi và thời gian tối thiểu trước giờ khám | Medium |
| R-13 | Gap | Mục chờ chưa có thời hạn; bệnh nhân hết nhu cầu vẫn có thể nhận đề xuất | Low |

## 3. Giả định cần xác nhận

| ID | Giả định | Cần xác nhận với |
| --- | --- | --- |
| A-02 | Thông báo đi qua chức năng Thông báo lịch khám hiện có | Admin, Medical Staff |
| A-04 | Khung giờ được giữ cho đề xuất, không đặt trực tiếp được trong thời gian chờ phản hồi | Medical Staff |
| A-05 | X = 15 phút, thời gian tối thiểu trước giờ khám = 30 phút | Admin, Medical Staff |
| A-06 | Chỉ Medical Staff đưa bệnh nhân vào danh sách chờ | Medical Staff |
| A-07 | Đề xuất dời lịch sớm hơn cho bệnh nhân đã có lịch nằm ngoài phạm vi | Medical Staff |

## 4. Đề xuất cải thiện

| ID | Đề xuất |
| --- | --- |
| R-01 | Đã quyết định: chưa bổ sung Admin trong phiên bản này; US-12, US-13, US-14 để Won't |
| R-02 | Làm rõ cách đổi lịch đang thực hiện để xác định điểm kích hoạt danh sách chờ — **Đã quyết (Q23)** |
| R-03 | Xác nhận kênh thông báo hiện có; nếu chưa có thì bổ sung chức năng thông báo vào phạm vi |
| R-04 | Giữ US-04 ở Won't cho đến khi stakeholder quyết định phạm vi Rescheduling |
| R-05 | Medical Staff ban hành định nghĩa từng mức ưu tiên y tế — **Đã quyết (Q15):** ngoài hệ thống, không chặn phát triển |
| R-06 | Stakeholder quyết định cơ chế nâng ưu tiên theo thời gian chờ hoặc giới hạn thời gian chờ tối đa — **Đã quyết (Q16):** Won't trong MVP |
| R-07 | Bổ sung yêu cầu lưu lịch sử thao tác danh sách chờ và đề xuất — **Đã quyết (Q26):** Could, không làm trong MVP |
| R-08 | Bổ sung yêu cầu phân quyền xem thông tin mức ưu tiên theo vai trò — **Đã quyết (Q25):** mọi staff |
| R-09 | Bổ sung yêu cầu phi chức năng về độ tin cậy |
| R-10 | Đưa trạng thái giữ khung giờ vào phân tích tác động ở Activity 2 |
| R-11 | Thu thập số liệu hiện trạng, chốt mức mục tiêu — **Đã quyết (Q17):** để sau, gắn US-14 |
| R-12 | Chốt múi giờ chuẩn là giờ Việt Nam |
| R-13 | Quyết định thời hạn mục chờ hoặc chỉ gỡ thủ công — **Đã quyết (Q22):** không tự hết hạn, chỉ gỡ thủ công |

## 5. Trạng thái sẵn sàng cho Activity 2

**Sẵn sàng có điều kiện.**

| Hạng mục | Trạng thái |
| --- | --- |
| User Stories Must và Acceptance Criteria | Sẵn sàng |
| R-01 Vai trò Admin | Đã quyết định: giữ 2 vai trò, Admin để phiên bản sau |
| R-02 Cách đổi lịch hiện có | Cần chốt trước khi thiết kế |
| R-03 Kênh thông báo | Cần chốt trước khi thiết kế |
| R-05, R-06 Tiêu chí ưu tiên, công bằng | Không chặn thiết kế |
| R-09, R-10 Độ tin cậy, trạng thái giữ khung giờ | Chuyển vào Activity 2 |
