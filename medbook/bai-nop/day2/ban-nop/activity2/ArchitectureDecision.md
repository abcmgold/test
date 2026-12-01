# Bước 3 — Architecture Evaluation and Decision

## 1. Điều kiện loại: Mức độ đáp ứng Requirement

Phương án không đáp ứng một User Story **Must** hoặc vi phạm ràng buộc bắt buộc thì bị loại trước, không bù bằng điểm ở các tiêu chí khác.

| Phương án | Đáp ứng Must (US-01, 02, 05, 06, 07, 08, 09) | Ràng buộc bắt buộc (không thêm dependency, chạy bằng một lệnh, giữ nguyên API cũ) | Kết quả |
| --- | --- | --- | --- |
| A | ❌ Không đáp ứng US-07 / AC-07.1: không ai gọi API thì đề xuất không hết hạn | ✅ | **Loại** |
| B | ✅ | ✅ | Đạt |
| C | ✅ | ❌ Thêm broker và dịch vụ riêng | **Loại** |

Trade-off Matrix bên dưới vẫn chấm cả 3 phương án để so sánh trade-off, nhưng không thay đổi kết quả của điều kiện loại.

## 2. Đánh giá từng phương án

| Phương án | Điểm mạnh | Hạn chế | Căn cứ |
| --- | --- | --- | --- |
| A — Đồng bộ trong luồng nghiệp vụ | Ít thành phần nhất; không có tiến trình nền; dễ hiểu | Không tự hết hạn đề xuất; hủy lịch chậm hơn và có thể thất bại vì lỗi của phần đề xuất; service phải gọi service | US-07, AC-07.1; ràng buộc phân lớp route → service → repository |
| B — Offer Engine in-process, CSDL là nguồn sự thật | Tự hết hạn ≤ 60 giây; không thêm dependency; khởi động lại không mất đề xuất; tận dụng giao dịch, khóa dòng, chỉ mục duy nhất | Độ trễ tối đa 10 giây; thêm tải truy vấn định kỳ; vòng quét chạy chung tiến trình web | US-06, US-07, US-08; hiện trạng không có tác vụ nền |
| C — Event-driven với broker | Mở rộng tốt; tách biệt rõ; dễ thêm SMS/email, thông báo bác sĩ | Thêm hạ tầng và dependency; triển khai, vận hành, rollback phức tạp | Ràng buộc không thêm dependency; quy mô một bệnh viện |

## 3. Trade-off Matrix

| Tiêu chí | Trọng số | Phương án A | Phương án B | Phương án C |
| --- | --- | --- | --- | --- |
| Phù hợp kiến trúc hiện tại | 15% | 5 | 4 | 1 |
| Độ đơn giản triển khai | 10% | 4 | 3 | 1 |
| Khả năng bảo trì | 10% | 2 | 4 | 3 |
| Khả năng mở rộng | 5% | 2 | 3 | 5 |
| Độ tin cậy | 20% | 2 | 4 | 4 |
| Security & Privacy | 10% | 4 | 4 | 3 |
| Chi phí vận hành | 10% | 5 | 4 | 2 |
| Khả năng rollback | 5% | 3 | 4 | 2 |
| Mức độ phù hợp với đội ngũ | 5% | 5 | 4 | 2 |
| Thời gian triển khai | 10% | 4 | 3 | 1 |
| **Tổng điểm** | **100%** | **3.55** | **3.75** | **2.40** |

**Căn cứ trọng số**

| Tiêu chí | Trọng số | Lý do |
| --- | --- | --- |
| Độ tin cậy | 20% | Rủi ro lớn nhất của chức năng là sai trạng thái slot / đề xuất (hai bệnh nhân một slot, đề xuất không hết hạn) |
| Phù hợp kiến trúc hiện tại | 15% | Yêu cầu Activity 2: tận dụng hệ thống hiện có, giảm thay đổi |
| Bảo trì, Security & Privacy, Chi phí vận hành, Độ đơn giản, Thời gian triển khai | 10% mỗi tiêu chí | Ảnh hưởng trực tiếp tới khả năng triển khai trong khóa học và dữ liệu y tế |
| Khả năng mở rộng, Rollback, Phù hợp đội ngũ | 5% mỗi tiêu chí | Quy mô một bệnh viện; ít quan trọng hơn trong phiên bản đầu |

## 4. Kết quả phản biện (Architecture Reviewer độc lập)

| Nội dung phản biện | Phát hiện |
| --- | --- |
| **Giả định chưa hợp lý** | Giả định "slot chỉ có một đề xuất pending là đủ chống xung đột" chưa đủ: thiết kế cho phép **một mục chờ** nhận nhiều đề xuất pending cho các slot khác giờ; bệnh nhân chấp nhận cả hai sẽ có hai lịch cho cùng một nhu cầu · Giả định "đổi lịch là điểm kích hoạt" không đúng hiện trạng: hệ thống chưa có API đổi lịch · Giả định "thông báo qua chức năng hiện có" không đúng: hệ thống chưa có thông báo |
| **Rủi ro còn bỏ sót** | `slotService.updateSlot` hiện kiểm tra rồi ghi không có giao dịch → khe hở đồng thời ngay tại điểm kích hoạt mới · Lệch múi giờ UTC / giờ Việt Nam · Vòng quét chạy trong tiến trình web, tiến trình dừng thì xử lý dừng · Bệnh nhân không mở ứng dụng thì đề xuất hết hạn vô ích |
| **Khi nào phương án khác phù hợp hơn** | **C** khi cần SMS/email/thông báo bác sĩ, nhiều bệnh viện hoặc tải lớn, có đội vận hành hạ tầng · **A** khi chấp nhận bỏ yêu cầu tự hết hạn (ví dụ nhân viên luôn trực xử lý thủ công) |
| **Câu hỏi cho Software Architect** | Một bệnh nhân có được giữ nhiều đề xuất ở các chuyên khoa khác nhau cùng lúc không? · Sau khi nhận lịch ở một chuyên khoa, mục chờ ở chuyên khoa khác xử lý thế nào? · Chu kỳ quét 10 giây có đủ khi số slot tăng? · Khi nào cần tách Offer Engine ra tiến trình riêng? · Kênh thông báo cho bác sĩ là gì? |
| **Điều chỉnh đã đưa vào thiết kế** | Thêm ràng buộc mỗi mục chờ tối đa một đề xuất pending (chỉ mục `one_pending_offer_per_entry`) — quyết định thiết kế, vượt WL-BR-04 — Cần xác nhận · Chuyển `updateSlot` vào giao dịch có khóa dòng · Quy đổi giờ khám theo `Asia/Ho_Chi_Minh` · Ghi "Cần xác nhận" cho đổi lịch, thông báo bác sĩ, đề xuất ở nhiều chuyên khoa, vai trò Admin · Thông báo trong ứng dụng xây mới theo hướng xử lý R-03 của Activity 1 |

## 5. Architecture Decision

| Nội dung | Quyết định của nhóm |
| --- | --- |
| Phương án AI đề xuất cao nhất | Phương án B — Offer Engine trong cùng tiến trình, CSDL là nguồn sự thật |
| Phương án nhóm lựa chọn | Phương án B |
| Lý do lựa chọn | Phương án duy nhất qua điều kiện loại: đáp ứng đủ Must, đặc biệt US-07 (đề xuất quá hạn tự chuyển người kế tiếp ≤ 60 giây) mà A không đáp ứng, và không thêm dependency như C · Mọi trạng thái lưu trong CSDL nên khởi động lại không mất đề xuất · Tận dụng giao dịch, khóa dòng và chỉ mục duy nhất sẵn có để bảo đảm BR-03 · Thêm giá trị `held` cho slot giúp các API xem slot trống và đặt lịch hiện có tự động loại slot đang giữ mà không phải sửa |
| Trade-off chấp nhận | Độ trễ tối đa một chu kỳ quét (10 giây) từ lúc slot trống đến lúc có đề xuất · Thêm tải truy vấn định kỳ lên CSDL · Vòng quét chạy chung tiến trình với web server · Thông báo chỉ trong ứng dụng, bệnh nhân thấy khi mở hoặc làm mới (polling 30 giây) · Hạn phản hồi tính từ lúc hệ thống tạo đề xuất: bệnh nhân xem muộn có ít thời gian phản hồi hơn |
| Rủi ro còn lại | Tiến trình dừng thì xử lý hết hạn dừng theo (tiếp tục khi khởi động lại) · Bệnh nhân không mở ứng dụng thì đề xuất hết hạn · Thông báo cho bác sĩ (BR-04) chưa có kênh — Cần xác nhận · Đổi lịch (BR-05) chưa có API — Cần xác nhận · Vai trò Admin chưa được xác nhận (R-01) · Slot mới tạo có kích hoạt đề xuất chưa được xác nhận (A-03) · Mốc tính hạn phản hồi (thiết kế chọn từ lúc hệ thống tạo đề xuất) cần xác nhận |

## Human checkpoint – Architecture Decision

| Nội dung | Nhóm ghi nhận |
| --- | --- |
| Rà soát kết quả đánh giá của AI | Bảng điểm ban đầu cho A 3.55, chỉ kém B 0.2 điểm dù A trượt hẳn US-07, đọc vào dễ hiểu nhầm. Yêu cầu thêm bước loại theo requirement trước khi chấm điểm. |
| Thảo luận các trade-offs giữa các phương án | Chấp nhận trễ tối đa khoảng 10 giây và thêm tải truy vấn định kỳ, đổi lại không phải dựng thêm hạ tầng nào. |
| Xem xét yếu tố thực tế: nguồn lực, thời gian, ngân sách, chiến lược phát triển hệ thống | Xét về yêu cầu cũng như thời gian, B là hợp lý nhất. |
| Quyết định phương án kiến trúc cuối cùng | Chọn phương án B. |
| Ghi nhận rủi ro được chấp nhận và giả định cần theo dõi trong triển khai | Chấp nhận: tiến trình dừng thì việc xử lý hết hạn dừng theo, và bệnh nhân không mở app thì đề xuất sẽ hết hạn. Cần theo dõi: R-01, A-03, mốc tính hạn phản hồi, R-02. |
