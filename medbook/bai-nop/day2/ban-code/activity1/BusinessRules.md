# Business Rules

## Business Rules hiện có

| Mã | Business Rule |
| --- | --- |
| BR-01 | Một lịch khám chỉ thuộc 1 bác sĩ |
| BR-02 | Một bệnh nhân không được đặt hai lịch trùng giờ |
| BR-03 | Một slot tối đa một bệnh nhân |
| BR-04 | Lịch đã xác nhận phải thông báo cho bác sĩ |
| BR-05 | Nhân viên có thể đổi lịch |
| BR-06 | Bệnh nhân chỉ có thể huỷ lịch |
| BR-07 | Chỉ đặt được slot đang ở trạng thái "available"; slot đã đặt sẽ bị từ chối (lỗi 409) |
| BR-08 | Đặt lịch thành công: appointment = "booked", slot chuyển "booked". Huỷ lịch: appointment = "cancelled", slot trở lại "available" |
| BR-09 | Bệnh nhân chỉ được huỷ lịch của chính mình; nhân viên được huỷ lịch của bất kỳ bệnh nhân nào |
| BR-10 | Chỉ nhân viên mới xác nhận lịch (booked → confirmed); không thao tác trên lịch đã "cancelled" (trạng thái cuối) |
| BR-11 | Không mở lại (available) slot đang còn lịch hẹn hoạt động; muốn giải phóng slot phải huỷ lịch |
| BR-12 | Hệ thống chỉ có 2 vai trò: bệnh nhân (patient) và nhân viên (staff); bác sĩ là dữ liệu, không đăng nhập |

## Business Rules của chức năng mới

| Mã | Business Rule |
| --- | --- |
| WL-BR-01 | Medical Staff đưa bệnh nhân vào danh sách chờ theo chuyên khoa (tùy chọn bác sĩ cùng chuyên khoa) kèm mức ưu tiên y tế; một bệnh nhân chỉ có một mục đang chờ cho mỗi chuyên khoa |
| WL-BR-02 | Hệ thống xác định bệnh nhân phù hợp khi khung giờ chuyển sang "available" (hủy lịch, đổi lịch, điều chỉnh lịch làm việc của bác sĩ, thêm khung giờ theo kế hoạch khám) |
| WL-BR-03 | Bệnh nhân phù hợp: đang chờ, đúng chuyên khoa, đúng bác sĩ nếu có chỉ định |
| WL-BR-04 | Bỏ qua bệnh nhân có lịch trùng giờ, đang giữ đề xuất trùng giờ, hoặc đã từ chối / hết hạn đề xuất cho chính khung giờ đó |
| WL-BR-05 | Thứ tự chọn: mức độ khẩn cấp → thời gian đăng ký → mã mục chờ |
| WL-BR-06 | Hạn phản hồi X phút tính từ lúc hệ thống tạo đề xuất (mặc định 15 phút, tham số cấu hình hệ thống); đề xuất quá hạn tự hết hạn trong ≤ 60 giây |
| WL-BR-07 | Mỗi khung giờ tối đa một đề xuất đang chờ; trong thời gian đó khung giờ được giữ, không đặt trực tiếp được |
| WL-BR-08 | Bệnh nhân chấp nhận → lịch hẹn "booked", khung giờ "booked"; lịch chờ nhân viên xác nhận |
| WL-BR-09 | Từ chối hoặc hết hạn → chuyển bệnh nhân kế tiếp; bệnh nhân vẫn ở danh sách chờ |
| WL-BR-10 | Không gửi đề xuất nếu khung giờ bắt đầu sau < 30 phút (tham số cấu hình hệ thống); hết bệnh nhân phù hợp → khung giờ giữ "available", thông báo Medical Staff |
| WL-BR-11 | Khung giờ đang đề xuất bị đánh dấu bận hoặc điều chỉnh → hủy đề xuất, thông báo bệnh nhân |
| WL-BR-12 | Thông báo qua chức năng Thông báo lịch khám cho Patient và Medical Staff; lịch đã xác nhận thông báo cho bác sĩ |
| WL-BR-13 | Patient chỉ xem và phản hồi đề xuất, mục chờ của mình; không thấy mức ưu tiên và thông tin bệnh nhân khác |
| WL-BR-14 | Thời gian phản hồi và thời gian tối thiểu trước giờ khám là tham số cấu hình hệ thống; phiên bản này không có chức năng chỉnh sửa trên giao diện |
| WL-BR-15 | Giữ BR-12: hệ thống có 2 vai trò bệnh nhân (patient) và nhân viên (staff); vai trò Admin chưa bổ sung trong phiên bản này |
| WL-BR-16 | Mỗi mục chờ tối đa một đề xuất đang chờ tại một thời điểm; mục chờ đang có đề xuất đang chờ không được xét cho khung giờ khác |

## Ghi chú phạm vi phiên bản này (nhóm chốt 2026-12-01)

| Rule | Phạm vi áp dụng | Nguồn |
| --- | --- | --- |
| BR-02 | Áp dụng trong luồng đề xuất; luồng đặt lịch thường giữ nguyên hành vi hiện có | Q27 |
| BR-04, WL-BR-12 (vế bác sĩ) | Không triển khai — bác sĩ không đăng nhập | Q24 |
| BR-05, WL-BR-02 (vế đổi lịch) | Không có API đổi lịch; kích hoạt bằng hủy lịch, mở lại slot, thêm slot | Q23 |
| WL-BR-01 | Mức ưu tiên do Medical Staff gán theo chuyên môn; không có tiêu chí trong hệ thống | Q15 |
| WL-BR-16 | Áp dụng theo mục chờ; mục chờ ở chuyên khoa khác của cùng bệnh nhân xét độc lập | Q20, Q21 |
