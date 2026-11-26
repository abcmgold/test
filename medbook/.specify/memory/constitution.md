<!--
Sync Impact Report
- Version change: (template) → 1.0.0
- Principles: I–VIII mới, lấy từ context/boi-canh-chung/10-nguyen-tac-va-rang-buoc.md
  I. Không phá hợp đồng đang chạy · II. Không thêm dependency runtime ·
  III. Kiến trúc phân lớp, không nhảy tầng · IV. SQL thuần, tham số hóa ·
  V. Đổi trạng thái đồng thời phải an toàn · VI. Không quy tắc nghiệp vụ nào thiếu mã và nguồn ·
  VII. Tài liệu trước, code sau · VIII. Kiểm thử từ tiêu chí chấp nhận
- Added sections: Ràng buộc kỹ thuật bổ sung · Quy trình phát triển & cổng chất lượng · Governance
- Removed sections: none
- Templates: plan/spec/tasks templates đọc constitution lúc chạy — không cần sửa
- Deferred TODOs: none (mọi tham chiếu thư mục WB-2 đã bỏ vì không tồn tại trong repo này)
-->

# MedBook Constitution

## Core Principles

### I. Không phá hợp đồng đang chạy

16 endpoint hiện có MUST giữ nguyên request, response và mã lỗi. Thay đổi chỉ được **thêm**
endpoint mới, không sửa endpoint cũ. 14 test tích hợp hiện có (`tests/api.test.js`) MUST luôn
xanh; phần việc làm đỏ một trong 14 test này coi như chưa xong.
*Lý do:* bản demo dạy học, không có môi trường thử riêng — hỏng hệ thống đang chạy là hỏng buổi học.

### II. Không thêm dependency runtime

Chỉ dùng `express` và `pg`. Thêm bất kỳ thư viện runtime nào là thay đổi quyết định kiến trúc,
MUST có ADR và được Human phê duyệt; không được tự quyết ở mức một task.
*Lý do:* dự án cam kết chạy bằng một lệnh `docker compose up`, không có bước build.

### III. Kiến trúc phân lớp, không nhảy tầng

Route chỉ nhận/trả HTTP rồi gọi service; route MUST NOT viết SQL hay chứa luật nghiệp vụ.
Service chứa luật nghiệp vụ và giao dịch; service MUST NOT đụng request/response. Repository chỉ
chứa SQL tham số hóa, MUST NOT quyết định mã HTTP. Service MUST NOT gọi service khác — chỉ gọi
xuống repository.
*Lý do:* bốn endpoint gọi thẳng repository từ route (HT-GAP-20) là sai lệch đã biết, không phải mẫu.

### IV. SQL thuần, tham số hóa, không ORM

Mọi câu SQL MUST dùng tham số (`$1, $2, …`). Nối chuỗi giá trị người dùng vào SQL bị từ chối
khi rà soát, không ngoại lệ. Không đưa ORM hay query builder vào dự án.
*Lý do:* minh bạch cho giảng dạy, tránh lớp trừu tượng che lỗi tiêm SQL.

### V. Đổi trạng thái đồng thời phải an toàn

Mọi thao tác đổi `slots.status` MUST nằm trong một giao dịch và khóa dòng trước khi đọc-ghi.
Phép chuyển trạng thái đơn lẻ khác MUST dùng câu lệnh cập nhật có điều kiện (đổi khi đúng
trạng thái nguồn, trả về dòng đã đổi). Ràng buộc sống còn MUST có chỉ mục duy nhất ở CSDL làm
lớp phòng thủ cuối.
*Lý do:* sửa slot hiện tại kiểm-rồi-ghi không giao dịch (HT-GAP-10); không lặp lại lỗi này.

### VI. Không quy tắc nghiệp vụ nào thiếu mã và nguồn quyết định

Mọi quy tắc nghiệp vụ MUST có mã ổn định, nguồn quyết định (ai, khi nào, dựa trên gì) và một
thành phần chịu trách nhiệm. Mã cấp một lần; bỏ thì đánh dấu bỏ, không xóa. Thiếu thông tin
MUST dừng lại, gắn nhãn **[CẦN XÁC NHẬN]**, nêu thiếu gì, vì sao, ai trả lời — không tự đặt
quy tắc rồi trình bày như đã chốt.
*Lý do:* đặc tả mơ hồ (ví dụ thứ tự ưu tiên bệnh nhân) là chỗ AI dễ tự bịa nhất.

### VII. Tài liệu trước, code sau

Phát hiện tài liệu sai/thiếu trong lúc viết code MUST dừng, sửa tài liệu và qua cổng xác nhận
của nó trước, rồi mới sửa code. MUST NOT sửa code "cho đúng ý" rồi để tài liệu lệch.
*Lý do:* đứt gãy thông tin giữa tài liệu và code làm thời gian rà soát tăng gấp đôi.

### VIII. Kiểm thử từ tiêu chí chấp nhận, không từ code

Mỗi tiêu chí chấp nhận MUST có ít nhất một ca kiểm thử trỏ về nó; ca kiểm thử chứng minh tiêu
chí, không mô tả lại hành vi code. Luồng chạm ràng buộc duy nhất ở CSDL MUST có kiểm thử đồng
thời.
*Lý do:* 3/16 quy tắc hiện có không có test, 9 quy tắc chỉ được bảo vệ một phần.

## Ràng buộc kỹ thuật bổ sung

- Ngăn xếp cố định: Node.js 20, Express 4, PostgreSQL 16, giao diện HTML/CSS/JS thuần (ES module,
  không framework, không build).
- Xác thực demo yếu có chủ ý (header `X-Demo-User-Id`) — không thay trong phạm vi bài tập; bù lại
  mọi kiểm tra **quyền sở hữu dữ liệu** MUST nằm ở tầng service và có test.
- Thông báo lỗi MUST bằng tiếng Việt, ngắn, không lộ SQL, tên bảng hay dấu vết kỹ thuật.
- Migrate và seed MUST chạy lại được nhiều lần và MUST NOT ghi đè dữ liệu người dùng đã tạo.

## Quy trình phát triển & cổng chất lượng

- Chuỗi Spec-Kit: constitution → specify → clarify → plan → checklist → tasks → analyze →
  implement → converge. Không bỏ cổng Human ở clarify, checklist và analyze.
- AI đề xuất, Human quyết định: mọi business rule, mức ưu tiên MoSCoW và phê duyệt spec thuộc
  trách nhiệm Human; quyết định ghi vào mục Clarifications của `spec.md`.
- Một phần việc chỉ xong khi: không thêm dependency, 14 test cũ xanh, mọi quy tắc được giao có
  vị trí hiện thực và test tương ứng, kiểm tra quyền sở hữu có test, mọi giả định đã được xác
  nhận hoặc ghi thành câu hỏi mở.

## Governance

Constitution có hiệu lực cao hơn mọi tài liệu khác về ràng buộc bất biến. Vi phạm một nguyên
tắc MUST được giải thích trong mục Complexity Tracking của `plan.md`, kèm lý do phương án đơn
giản hơn bị loại. Sửa đổi constitution: đề xuất bằng PR, Human phê duyệt, tăng phiên bản theo
semver (MAJOR: bỏ/định nghĩa lại nguyên tắc; MINOR: thêm nguyên tắc/mục; PATCH: diễn đạt).
Mọi review spec/plan/PR MUST đối chiếu đủ nguyên tắc I–VIII.

**Version**: 1.0.0 | **Ratified**: 2026-11-25 | **Last Amended**: 2026-11-25
