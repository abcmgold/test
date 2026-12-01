# Feature Specification: Dynamic Appointment Rescheduling & Waiting List Management

**Feature Branch**: `001-waiting-list` *(Spec-Kit không tạo nhánh git; tên chỉ để tham chiếu)*

**Created**: 2026-11-25

**Status**: Approved — nhóm phê duyệt 2026-12-01 (sau các phiên clarify 2026-11-25, 2026-11-26, 2026-12-01)

**Input**: User description: "Dynamic Appointment Rescheduling & Waiting List Management cho MedBook.
Khi xuất hiện khung giờ khám trống (bệnh nhân hủy lịch, bác sĩ thay đổi lịch làm việc, bệnh viện
điều chỉnh kế hoạch khám), hệ thống tự động xác định bệnh nhân phù hợp nhất trong danh sách chờ theo
mức độ ưu tiên y tế, thời gian chờ và sự phù hợp chuyên khoa/bác sĩ; gửi đề xuất cho bệnh nhân;
bệnh nhân phản hồi trong X phút; từ chối hoặc không phản hồi thì chuyển bệnh nhân kế tiếp; xử lý
xung đột lịch; thông báo đầy đủ cho các bên. Actors: Patient, Medical Staff, Admin."

**Nguồn duy nhất**: `WB-2 1.docx` — Hiện trạng hệ thống (chức năng, quy trình, Actors, Business
Rules, Use case, Database & API), Business Problem, Business Goal, Activity 1.

**Actors** (theo WB-2): **Patient** · **Medical Staff** · **Admin**.

## Clarifications

### Session 2026-11-25

> Chạy không tương tác: câu trả lời là **quyết định mẫu** (nguồn `NHÓM-XÁC-NHẬN`), nhóm phải duyệt
> trước `/speckit-plan`. Chi tiết đầy đủ: `bai-nop/day2/ban-code/activity1/RequirementClarification.md`.

- Q: Nhiều bệnh nhân cùng mức ưu tiên thì ưu tiên theo tiêu chí nào? → A: Ưu tiên theo mức độ khẩn cấp, sau đó theo thời gian đăng ký vào danh sách chờ; cuối cùng theo mã mục chờ để kết quả luôn xác định.
- Q: Mức ưu tiên y tế có mấy mức, ai gán? → A: 3 mức Khẩn cấp > Cao > Thường; Medical Staff gán khi đưa bệnh nhân vào danh sách chờ.
- Q: "Phù hợp chuyên khoa/bác sĩ" là gì? → A: Khung giờ thuộc bác sĩ cùng chuyên khoa bệnh nhân cần khám; nếu bệnh nhân chỉ định bác sĩ thì khung giờ phải của đúng bác sĩ đó.
- Q: X phút là bao nhiêu, ai thay đổi? → A: Mặc định 15 phút; là tham số cấu hình hệ thống, phiên bản này không có giao diện chỉnh sửa.
- Q: Hạn phản hồi tính từ lúc hệ thống tạo đề xuất hay lúc bệnh nhân xem? → A: Từ lúc hệ thống tạo đề xuất.
- Q: Có bổ sung vai trò Admin vào hệ thống không? → A: Chưa bổ sung trong phiên bản này; giữ 2 vai trò patient, staff. Các chức năng Admin (cấu hình tham số, danh mục mức ưu tiên, tỷ lệ lấp khung giờ) để phiên bản sau.
- Q: Khung giờ mới do nhân viên thêm có kích hoạt đề xuất không? → A: Có.
- Q: Quyền và trách nhiệm của các actor? → A: Patient nhận và phản hồi đề xuất của mình. Medical Staff đưa bệnh nhân vào/gỡ khỏi danh sách chờ, gán mức ưu tiên, theo dõi điều phối. Admin chưa có chức năng trong phiên bản này.
- Q: Khi nào một khung giờ được coi là "trở nên khả dụng"? → A: Khi một khung giờ chuyển sang "available" do: bệnh nhân hoặc nhân viên hủy lịch; nhân viên đổi lịch làm khung giờ cũ trống; nhân viên điều chỉnh lịch làm việc của bác sĩ (mở lại hoặc thêm khung giờ mới theo kế hoạch khám).
- Q: Ứng viên có lịch trùng giờ thì sao? → A: Theo Business Rule "Một bệnh nhân không được đặt hai lịch trùng giờ": bỏ qua ứng viên đó, xét người kế tiếp; kiểm tra lại khi bệnh nhân chấp nhận.
- Q: Bệnh nhân từ chối hoặc không phản hồi? → A: Chuyển người kế tiếp. Bệnh nhân vẫn ở danh sách chờ cho khung giờ khác nhưng không được đề xuất lại đúng khung giờ đó.
- Q: Trong lúc chờ phản hồi, người khác có đặt được khung giờ đó không? → A: Không. Khung giờ được giữ cho đề xuất, không hiện là "available" cho đến khi đề xuất kết thúc.
- Q: Nhiều khung giờ cùng khả dụng? → A: Mỗi khung giờ xử lý độc lập theo thứ tự trở nên khả dụng; một bệnh nhân không giữ hai đề xuất trùng giờ cùng lúc.
- Q: Khung giờ sắp bắt đầu? → A: Không gửi đề xuất nếu khung giờ bắt đầu sau ít hơn 30 phút (tham số cấu hình hệ thống); khung giờ giữ "available".
- Q: Không còn ứng viên? → A: Khung giờ giữ "available" như bình thường; Medical Staff được thông báo.
- Q: Thông báo cho các bên qua kênh nào? → A: Qua chức năng Thông báo lịch khám hiện có của MedBook, trong ứng dụng. Patient: đề xuất mới, kết quả. Medical Staff: khung giờ được lấp hoặc không ai nhận. Lịch hẹn tạo từ đề xuất, khi được xác nhận, thông báo cho bác sĩ như Business Rule hiện có. Không bổ sung SMS/email trong phiên bản này.
- Q: Quyền riêng tư? → A: Patient chỉ thấy đề xuất và mục chờ của chính mình; không thấy mức ưu tiên y tế hay thông tin bệnh nhân khác.

### Session 2026-11-26

> Đính chính sau khi đối chiếu code hệ thống hiện tại (Activity 2).

- Q: Hệ thống có sẵn chức năng thông báo để tái sử dụng không? → A: Không. Thông báo trong ứng dụng là chức năng xây mới. Thông báo cho bác sĩ khi lịch được xác nhận (BR-04) ngoài phạm vi phiên bản này vì bác sĩ không có tài khoản (chốt 2026-12-01).
- Q: Hệ thống có API đổi lịch để làm điểm kích hoạt không? → A: Không. Điểm kích hoạt trong phiên bản này: hủy lịch, nhân viên mở lại khung giờ đã chặn, nhân viên thêm khung giờ mới. Đổi lịch ngoài phạm vi tính năng này (chốt 2026-12-01).
- Q: Một mục chờ có được giữ nhiều đề xuất đang chờ cùng lúc không? → A: Không. Mỗi mục chờ tối đa một đề xuất đang chờ (WL-BR-16).
- Q: Nhân viên đổi giờ một khung giờ đang có đề xuất thì sao? → A: Hủy đề xuất, thông báo bệnh nhân; khung giờ trở về "available" và được xác định lại ứng viên với giờ mới (WL-BR-11, vế "điều chỉnh").

### Session 2026-12-01

> Nhóm chốt sau review Activity 2.

- Q: Bệnh nhân có mục chờ ở nhiều chuyên khoa có được giữ nhiều đề xuất đang chờ cùng lúc không? → A: Có, nếu không trùng giờ. Mỗi mục chờ tối đa một đề xuất đang chờ (WL-BR-16); các mục chờ ở chuyên khoa khác nhau xét độc lập; chỉ chặn đề xuất trùng giờ (WL-BR-04).
- Q: Sau khi nhận lịch ở một chuyên khoa, mục chờ ở chuyên khoa khác xử lý thế nào? → A: Giữ nguyên. Chỉ mục chờ của chuyên khoa vừa nhận lịch chuyển "scheduled"; mục chờ ở chuyên khoa khác vẫn "waiting".
- Q: Mục chờ có thời hạn tối đa không? → A: Không tự hết hạn. Mục chờ chỉ rời danh sách khi bệnh nhân nhận lịch hoặc Medical Staff gỡ thủ công (US-10).
- Q: Tiêu chí y tế cho từng mức ưu tiên? → A: Không đưa vào hệ thống; Medical Staff gán theo chuyên môn, ghi lý do vào ghi chú.
- Q: Có cơ chế chống chờ vô hạn? → A: Không trong phiên bản này; danh sách chờ hiển thị thời gian đăng ký để nhân viên tự nâng mức.
- Q: Ai được xem mức ưu tiên y tế? → A: Mọi tài khoản staff; Patient không thấy.
- Q: Có lưu lịch sử thay đổi mục chờ? → A: Không trong MVP; lịch sử đề xuất đã có trong bảng đề xuất.
- Q: Có áp kiểm tra trùng giờ cho luồng đặt lịch thường? → A: Không trong tính năng này (giữ tương thích ngược); luồng đề xuất vẫn kiểm tra trùng giờ.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Medical Staff đưa bệnh nhân vào danh sách chờ (Priority: P1)

Là Medical Staff, tôi muốn đưa bệnh nhân vào danh sách chờ theo chuyên khoa (tùy chọn bác sĩ cụ
thể) kèm mức ưu tiên y tế, để hệ thống có dữ liệu tự động xác định bệnh nhân phù hợp khi có khung
giờ trống thay vì tôi rà soát thủ công.

**Why this priority**: Không có danh sách chờ thì không có ứng viên — mọi luồng khác phụ thuộc.

**Independent Test**: Medical Staff thêm một mục chờ và thấy mục đó trong danh sách chờ với đúng chuyên khoa, bác sĩ, mức ưu tiên, thời điểm đăng ký.

**Acceptance Scenarios**:

1. **Given** bệnh nhân An chưa ở danh sách chờ Tim mạch, **When** Medical Staff thêm An vào Tim mạch mức "Cao", **Then** mục chờ được tạo ở trạng thái "Đang chờ" với thời điểm đăng ký là lúc thêm.
2. **Given** An đã "Đang chờ" ở Tim mạch, **When** Medical Staff thêm An vào Tim mạch lần nữa, **Then** bị từ chối với thông báo bệnh nhân đã có trong danh sách chờ chuyên khoa này.
3. **Given** Medical Staff chọn bác sĩ không thuộc chuyên khoa đã chọn, **When** lưu, **Then** bị từ chối, không tạo mục chờ.
4. **Given** một Patient đăng nhập, **When** cố thêm mục chờ, **Then** bị từ chối vì không đủ quyền.
5. **Given** BS Hùng thuộc Tim mạch, **When** Medical Staff thêm Bình vào Tim mạch và chỉ định BS Hùng, **Then** Bình chỉ được xét cho khung giờ của BS Hùng.
6. **Given** mức ưu tiên ngoài Khẩn cấp / Cao / Thường, **When** lưu, **Then** bị từ chối, không tạo mục chờ.

---

### User Story 2 - Tự động xác định bệnh nhân phù hợp và gửi đề xuất (Priority: P1)

Là Medical Staff, tôi muốn khi có khung giờ trống thì hệ thống tự xác định bệnh nhân phù hợp nhất
trong danh sách chờ và gửi đề xuất, để tôi không phải rà soát, so sánh và liên hệ từng người.

**Why this priority**: Giá trị cốt lõi — giảm thời gian điều phối, tăng tỷ lệ sử dụng lịch khám.

**Independent Test**: Có danh sách chờ mẫu; hủy một lịch hẹn; đúng một đề xuất được tạo cho đúng bệnh nhân theo thứ tự ưu tiên, và khung giờ không còn "available" cho người khác.

**Acceptance Scenarios**:

1. **Given** khung giờ S1 (BS Hùng, Tim mạch, 09:00 ngày mai) đang có lịch của Linh; danh sách chờ Tim mạch có An (Cao, đăng ký 01/11) và Bình (Khẩn cấp, đăng ký 05/11), **When** Linh hủy lịch, **Then** hệ thống gửi đề xuất cho Bình, hạn phản hồi 15 phút, và S1 không còn hiển thị "available".
2. **Given** An và Chi cùng mức "Cao", An đăng ký trước, **When** một khung giờ phù hợp trở nên khả dụng, **Then** đề xuất gửi cho An.
3. **Given** Bình đã có lịch trùng giờ với S1, **When** S1 trống, **Then** Bình bị bỏ qua, đề xuất gửi người kế tiếp.
4. **Given** mục chờ của Dũng chỉ định BS Lan, **When** S1 (BS Hùng) trống, **Then** Dũng không được xét.
5. **Given** S1 đang bị Medical Staff chặn do bác sĩ thay đổi lịch làm việc, **When** Medical Staff mở lại S1, **Then** hệ thống xác định ứng viên cho S1 như khi hủy lịch.
6. **Given** S1 bắt đầu sau 20 phút, **When** S1 trống, **Then** không gửi đề xuất; S1 giữ "available".
7. **Given** không có ứng viên phù hợp, **When** S1 trống, **Then** không gửi đề xuất; S1 giữ "available"; Medical Staff được thông báo.
8. **Given** hệ thống vừa tạo đề xuất S1 cho Bình, **When** Bình xem thông báo, **Then** có thông báo nêu bác sĩ, ngày giờ và hạn phản hồi.
9. **Given** Bình có thông báo đề xuất, **When** An xem thông báo, **Then** An không thấy thông báo của Bình.
10. **Given** ghi thông báo gặp lỗi khi tạo đề xuất, **When** hệ thống tạo đề xuất, **Then** toàn bộ giao dịch hủy, S1 không bị giữ, lần quét sau thử lại.
11. **Given** Bình giữ đề xuất S1 (Tim mạch 09:00), **When** S3 (Da liễu 09:00 cùng ngày) trống, **Then** Bình bị bỏ qua cho S3.

---

### User Story 3 - Patient phản hồi đề xuất (Priority: P1)

Là Patient trong danh sách chờ, tôi muốn nhận thông báo đề xuất và chấp nhận hoặc từ chối trong
thời gian quy định, để được khám sớm hơn mà không phải chờ nhân viên gọi điện.

**Why this priority**: Không có phản hồi thì đề xuất không thành lịch hẹn.

**Independent Test**: Có sẵn một đề xuất cho Bình; Bình chấp nhận → có lịch hẹn mới trạng thái "booked".

**Acceptance Scenarios**:

1. **Given** Bình có đề xuất S1 còn hạn, **When** Bình chấp nhận, **Then** lịch hẹn S1 của Bình được tạo trạng thái "booked", S1 chuyển "booked", đề xuất "Đã chấp nhận", mục chờ "Đã xếp lịch"; Bình và Medical Staff được thông báo.
2. **Given** Bình có đề xuất còn hạn, **When** Bình từ chối, **Then** đề xuất "Đã từ chối", Bình vẫn "Đang chờ" cho khung giờ khác, đề xuất chuyển cho người kế tiếp.
3. **Given** đề xuất của Bình đã hết hạn, **When** Bình chấp nhận, **Then** bị từ chối "Đề xuất đã hết hạn"; không tạo lịch hẹn.
4. **Given** đề xuất thuộc Bình, **When** An chấp nhận đề xuất đó, **Then** bị từ chối vì không đủ quyền.

---

### User Story 4 - Không phản hồi trong thời gian quy định (Priority: P2)

Là Medical Staff, tôi muốn đề xuất không được phản hồi đúng hạn tự hết hiệu lực và chuyển sang
bệnh nhân kế tiếp, để khung giờ không bị bỏ trống vì một người không trả lời.

**Why this priority**: Thiếu thì một bệnh nhân im lặng giữ khung giờ vô thời hạn.

**Independent Test**: Tạo đề xuất đã quá hạn; trong ≤ 60 giây đề xuất "Đã hết hạn" và người kế tiếp nhận đề xuất mới.

**Acceptance Scenarios**:

1. **Given** đề xuất của Bình hạn 08:15, không phản hồi, **When** quá 08:15, **Then** trong ≤ 60 giây đề xuất "Đã hết hạn", An nhận đề xuất mới hạn 15 phút.
2. **Given** mọi ứng viên lần lượt từ chối hoặc hết hạn, **When** không còn ai, **Then** khung giờ trở về "available"; Medical Staff được thông báo.
3. **Given** khung giờ chỉ còn dưới 30 phút nữa, **When** đề xuất hiện tại hết hạn, **Then** không tạo đề xuất mới; khung giờ "available".

---

### User Story 5 - Medical Staff theo dõi và quản lý danh sách chờ (Priority: P2)

Là Medical Staff, tôi muốn xem danh sách chờ theo đúng thứ tự xét, trạng thái các đề xuất, và gỡ
bệnh nhân khỏi danh sách chờ, để kiểm soát việc điều phối và giải thích được quyết định của hệ thống.

**Why this priority**: Minh bạch và xử lý ngoại lệ; luồng tự động vẫn chạy khi chưa có.

**Independent Test**: Có danh sách chờ và một đề xuất đang chạy; Medical Staff thấy đúng thứ tự, trạng thái; gỡ một mục → không còn được xét.

**Acceptance Scenarios**:

1. **Given** danh sách chờ nhiều mục, **When** Medical Staff xem theo chuyên khoa, **Then** các mục "Đang chờ" hiển thị theo thứ tự xét (ưu tiên → thời gian đăng ký).
2. **Given** S1 đang có đề xuất chờ phản hồi, **When** Medical Staff xem lịch làm việc, **Then** thấy S1 đang giữ cho đề xuất, bệnh nhân được đề xuất và hạn phản hồi.
3. **Given** An đang có đề xuất chờ, **When** Medical Staff gỡ An khỏi danh sách chờ, **Then** đề xuất bị hủy và chuyển người kế tiếp.
4. **Given** có đề xuất ở trạng thái đang chờ, hết hạn, từ chối, **When** Medical Staff lọc đề xuất hết hạn, **Then** chỉ thấy đề xuất hết hạn kèm bệnh nhân, khung giờ.
5. **Given** một Patient đăng nhập, **When** xem danh sách chờ của nhân viên, **Then** bị từ chối vì không đủ quyền.

---

### User Story 6 - Xử lý xung đột lịch (Priority: P2)

Là Medical Staff, tôi muốn hệ thống xử lý đúng khi khung giờ không còn khả dụng, bệnh nhân phát
sinh lịch trùng giờ, hoặc có thao tác đồng thời, để một khung giờ không bao giờ có quá một bệnh nhân.

**Why this priority**: Bảo vệ Business Rule "Một slot tối đa một bệnh nhân"; phụ thuộc US2–US3.

**Independent Test**: Gửi đồng thời "chấp nhận" và "hết hạn"/"điều chỉnh khung giờ"; chỉ một thao tác có hiệu lực.

**Acceptance Scenarios**:

1. **Given** Bình có đề xuất S1, **When** Medical Staff đánh dấu S1 bận (bác sĩ thay đổi lịch làm việc), **Then** đề xuất bị hủy, Bình được thông báo khung giờ không còn khả dụng.
2. **Given** Bình chấp nhận đúng lúc đề xuất hết hạn, **When** hai sự kiện đồng thời, **Then** chỉ một kết quả có hiệu lực — có lịch hẹn hoặc hết hạn, không bao giờ cả hai.
3. **Given** sau khi nhận đề xuất, Bình có lịch khác trùng giờ, **When** Bình chấp nhận, **Then** bị từ chối vì trùng giờ; đề xuất chuyển người kế tiếp.
4. **Given** Bình có đề xuất S1 lúc 09:00, **When** Medical Staff đổi giờ S1 sang 10:00, **Then** đề xuất của Bình bị hủy, Bình được thông báo; S1 trở về "available" và hệ thống xác định lại ứng viên cho S1 với giờ mới.
5. **Given** S1 đang giữ cho đề xuất của Bình, **When** Medical Staff mở lại S1, **Then** bị từ chối 409 "Khung giờ đang giữ cho đề xuất".
6. **Given** S1 đang giữ cho đề xuất, **When** một Patient khác đặt lịch trực tiếp S1, **Then** bị từ chối 409.
7. **Given** Bình có đề xuất S1 còn hạn, **When** Bình gửi chấp nhận hai lần gần như đồng thời, **Then** chỉ một lịch hẹn được tạo; yêu cầu còn lại nhận 409 "Đề xuất đã được xử lý".
8. **Given** Bình có đề xuất S1 (Tim mạch 09:00) và S2 (Da liễu 14:00), **When** Bình chấp nhận S1, **Then** chỉ mục chờ Tim mạch chuyển "scheduled"; Bình vẫn chấp nhận được S2.

---

### User Story 7 - Admin cấu hình tham số danh sách chờ (Priority: P3 — Won't trong phiên bản này)

Là Admin, tôi muốn cấu hình thời gian phản hồi (X phút) và thời gian tối thiểu trước giờ khám, để
điều chỉnh cơ chế đề xuất theo thực tế vận hành của bệnh viện.

**Why this priority**: Phiên bản này chưa bổ sung vai trò Admin; tham số dùng giá trị mặc định cấu hình hệ thống (FR-018).

---

### User Story 8 - Patient xem trạng thái trong danh sách chờ (Priority: P3)

Là Patient, tôi muốn xem mình đang ở danh sách chờ nào và lịch sử các đề xuất, để yên tâm và không
phải gọi điện hỏi.

**Why this priority**: Trải nghiệm; không cần cho luồng lấp khung giờ.

**Independent Test**: An có một mục chờ và một đề xuất đã hết hạn; An thấy cả hai.

**Acceptance Scenarios**:

1. **Given** An "Đang chờ" ở Tim mạch, **When** An xem danh sách chờ của mình, **Then** thấy chuyên khoa, bác sĩ chỉ định, trạng thái; không thấy mức ưu tiên hay người khác.

### Edge Cases

- Danh sách chờ trống / tất cả từ chối / hết hạn → khung giờ "available", Medical Staff được thông báo.
- Khung giờ sắp bắt đầu (< 30 phút) → không gửi / không chuyển tiếp đề xuất.
- Hai khung giờ trùng giờ cùng trống → một bệnh nhân không giữ hai đề xuất trùng giờ.
- Bệnh nhân có lịch trùng giờ (trước hoặc sau khi được đề xuất).
- Khung giờ đang đề xuất bị đánh dấu bận / bị điều chỉnh.
- Chấp nhận đồng thời với hết hạn.
- Bệnh nhân hủy lịch vừa nhận từ đề xuất → khung giờ trống lại, kích hoạt vòng mới.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Medical Staff MUST đưa được bệnh nhân vào danh sách chờ với chuyên khoa (bắt buộc), bác sĩ chỉ định (tùy chọn, cùng chuyên khoa), mức ưu tiên y tế; hệ thống ghi thời điểm đăng ký. Một bệnh nhân MUST NOT có hai mục "Đang chờ" cùng chuyên khoa.
- **FR-002**: Medical Staff MUST gỡ được bệnh nhân khỏi danh sách chờ; nếu đang có đề xuất chờ thì đề xuất bị hủy và chuyển người kế tiếp.
- **FR-002a**: Mục chờ MUST NOT tự hết hạn; mục chờ chỉ rời trạng thái "Đang chờ" khi bệnh nhân chấp nhận đề xuất hoặc Medical Staff gỡ.
- **FR-003**: Hệ thống MUST xác định ứng viên khi một khung giờ chuyển sang "available" do: hủy lịch (bệnh nhân hoặc nhân viên), nhân viên mở lại khung giờ đã chặn, nhân viên thêm khung giờ mới, hoặc khung giờ đang giữ cho đề xuất bị nhân viên đổi giờ (FR-013). Đổi lịch ngoài phạm vi — hệ thống chưa có chức năng đổi lịch (Q23).
- **FR-003a**: Khi nhiều khung giờ trở nên khả dụng gần như cùng lúc, hệ thống MUST xử lý lần lượt từng khung giờ theo thời điểm trở nên khả dụng (sớm trước); kết quả của khung giờ trước được tính khi xét khung giờ sau. *(Q8)*
- **FR-004**: Ứng viên MUST là mục "Đang chờ" phù hợp chuyên khoa; nếu chỉ định bác sĩ thì đúng bác sĩ của khung giờ.
- **FR-005**: Hệ thống MUST loại ứng viên có lịch trùng giờ, đang giữ đề xuất trùng giờ, hoặc đã từ chối/hết hạn đề xuất cho chính khung giờ đó.
- **FR-006**: Hệ thống MUST chọn đúng một ứng viên theo: mức ưu tiên y tế giảm dần → thời gian đăng ký tăng dần → mã mục chờ.
- **FR-007**: Hệ thống MUST NOT gửi đề xuất cho khung giờ bắt đầu sau ít hơn thời gian tối thiểu (mặc định 30 phút).
- **FR-008**: Mỗi khung giờ MUST có tối đa một đề xuất đang chờ; trong thời gian đó khung giờ MUST NOT đặt được bởi người khác.
- **FR-008a**: Mỗi mục chờ MUST có tối đa một đề xuất đang chờ tại một thời điểm; mục chờ đang có đề xuất đang chờ không được xét cho khung giờ khác. *(WL-BR-16)*
- **FR-008b**: Các mục chờ của cùng một bệnh nhân ở các chuyên khoa khác nhau MUST được xét độc lập; bệnh nhân MAY giữ nhiều đề xuất đang chờ cùng lúc nếu các khung giờ không trùng giờ (FR-005).
- **FR-009**: Đề xuất MUST có hạn phản hồi = thời điểm hệ thống tạo đề xuất + X phút (mặc định 15).
- **FR-010**: Patient MUST chấp nhận được đề xuất còn hạn của mình; chấp nhận tạo lịch hẹn "booked", khung giờ "booked", cập nhật đề xuất và mục chờ — tất cả hoặc không gì cả. Lịch này đi tiếp luồng xác nhận hiện có của Medical Staff.
- **FR-010a**: Chấp nhận đề xuất MUST chỉ chuyển mục chờ của chuyên khoa tương ứng sang "scheduled"; mục chờ ở chuyên khoa khác của cùng bệnh nhân MUST giữ nguyên "Đang chờ".
- **FR-011**: Patient MUST từ chối được đề xuất của mình; hệ thống chuyển người kế tiếp.
- **FR-012**: Đề xuất quá hạn MUST tự chuyển "Đã hết hạn" trong ≤ 60 giây và chuyển người kế tiếp; chấp nhận đề xuất hết hạn MUST bị từ chối.
- **FR-013**: Khi khung giờ đang có đề xuất bị nhân viên đánh dấu bận, đề xuất MUST bị hủy, Patient MUST được thông báo và khung giờ chuyển sang đã đặt. Khi khung giờ đang có đề xuất bị nhân viên đổi giờ bắt đầu / kết thúc, đề xuất MUST bị hủy, Patient MUST được thông báo, khung giờ MUST trở về "available" và được xác định lại ứng viên với giờ mới. *(WL-BR-11)*
- **FR-014**: Hết ứng viên → khung giờ MUST trở về "available"; Medical Staff MUST được thông báo.
- **FR-015**: Mỗi khung giờ MUST NOT có quá một lịch hẹn đang hoạt động kể cả khi có thao tác đồng thời.
- **FR-016**: Hệ thống MUST ghi thông báo trong ứng dụng (chức năng xây mới): Patient (đề xuất mới, kết quả, đề xuất bị hủy), Medical Staff (khung giờ được lấp / không ai nhận). Thông báo cho bác sĩ khi lịch được xác nhận (BR-04) ngoài phạm vi phiên bản này (Q24).
- **FR-017**: Patient MUST chỉ xem/phản hồi đề xuất và mục chờ của mình; MUST NOT thấy mức ưu tiên y tế hay thông tin bệnh nhân khác.
- **FR-018**: Thời gian phản hồi (X) và thời gian tối thiểu trước giờ khám MUST là tham số cấu hình hệ thống, không viết cứng trong mã; phiên bản này không có giao diện chỉnh sửa.
- **FR-019**: Các chức năng và API hiện có của MedBook MUST giữ nguyên request, response và mã lỗi, trừ hai ngoại lệ có chủ đích (plan.md — Complexity Tracking): `GET /api/slots` có thể trả thêm giá trị trạng thái `held`; `PUT /api/slots/:id` trả 409 khi mở lại khung giờ đang giữ cho đề xuất.

### Key Entities

- **Mục chờ (Waitlist Entry)**: bệnh nhân, chuyên khoa, bác sĩ chỉ định (tùy chọn), mức ưu tiên y tế, thời điểm đăng ký, người thêm, trạng thái (Đang chờ → Đã xếp lịch | Đã gỡ).
- **Đề xuất (Appointment Offer)**: mục chờ, khung giờ, thời điểm gửi, hạn phản hồi, trạng thái (Đang chờ → Đã chấp nhận | Đã từ chối | Đã hết hạn | Đã hủy), lịch hẹn tạo ra.
- **Cấu hình danh sách chờ**: thời gian phản hồi X, thời gian tối thiểu trước giờ khám; tham số cấu hình hệ thống.
- **Khung giờ, Lịch hẹn**: thực thể hiện có, được tái sử dụng (khung giờ thêm trạng thái `held`).
- **Thông báo (Notification)**: thực thể mới — người nhận, loại, nội dung, đề xuất liên quan.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Khi có ứng viên phù hợp, 100% khung giờ trống có đề xuất được gửi trong ≤ 1 phút.
- **SC-002**: Medical Staff không phải liên hệ thủ công trong trường hợp thông thường (0 cuộc gọi từ lúc khung giờ trống đến lúc có lịch mới).
- **SC-003**: Tỷ lệ khung giờ trống được lấp lại trước giờ khám tăng so với hiện trạng (mức tăng mục tiêu cần xác nhận — chưa có số liệu hiện trạng).
- **SC-004**: 0 trường hợp một khung giờ có hai bệnh nhân.
- **SC-005**: 100% đề xuất quá hạn được xử lý trong ≤ 60 giây.
- **SC-006**: Patient chấp nhận hoặc từ chối đề xuất trong tối đa 2 thao tác.

## Assumptions

- **A-1**: Chưa bổ sung vai trò Admin trong phiên bản này; giữ Business Rule "hệ thống chỉ có 2 vai trò". Chức năng Admin để phiên bản sau.
- **A-2**: Hệ thống hiện chưa có chức năng đổi lịch và thông báo dù WB-2 mô tả là có (R-02, R-03). Thông báo trong ứng dụng được xây mới; đổi lịch ngoài phạm vi (Q23).
- **A-3**: Chỉ Medical Staff đưa bệnh nhân vào danh sách chờ; Patient tự đăng ký ngoài phạm vi phiên bản này.
- **A-4**: Đề xuất dời lịch sớm hơn cho bệnh nhân đã có lịch ngoài phạm vi phiên bản này (Business Rule "Bệnh nhân chỉ có thể huỷ lịch", R-04).
- **A-5**: Ngoài phạm vi: SMS/email, báo cáo thống kê, nâng ưu tiên theo thời gian chờ.
- **A-6**: Mọi tài khoản staff được xem mức ưu tiên y tế; tiêu chí y tế của từng mức nằm ngoài hệ thống (Q15, Q25).
- **A-7**: Luồng đặt lịch thường giữ nguyên hành vi hiện có, chưa kiểm tra trùng giờ (Q27); không lưu lịch sử thay đổi mục chờ trong MVP (Q26).
