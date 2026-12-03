# Day 2 · Activity 1 — AI-Driven Requirement Discovery

## Dynamic Appointment Rescheduling & Waiting List Management

**Actors:** Patient · Medical Staff · Admin

---

## 1. Business Problem

**Business Goal**

- Tự động xác định bệnh nhân phù hợp
- Đề xuất khung giờ khám phù hợp
- Giảm thời gian điều phối
- Tăng tỷ lệ sử dụng lịch khám
- Cải thiện trải nghiệm bệnh nhân

**Hai pain points quan trọng nhất**

- **Điều phối thủ công:** nhân viên phải rà soát danh sách chờ, so sánh từng bệnh nhân, liên hệ từng người và xử lý phản hồi. Việc này tốn thời gian và dễ sai sót.
- **Khung giờ bị bỏ trống:** slot trống trong khi bệnh nhân vẫn phải chờ khám lâu.

**Các stakeholder chính**

- Patient
- Medical Staff
- Admin
- Ban lãnh đạo bệnh viện

---

## 2. Requirement Clarification

**Ba câu hỏi làm rõ quan trọng nhất**

| ID | Câu hỏi | Category | Trả lời |
| --- | --- | --- | --- |
| Q1 | Nếu nhiều bệnh nhân cùng mức ưu tiên thì ưu tiên theo tiêu chí nào? | Business Rule | Ưu tiên theo mức độ khẩn cấp, sau đó theo thời gian đăng ký |
| Q4 | Bệnh nhân có bao lâu (X phút) để phản hồi đề xuất? Ai thay đổi được giá trị này? | Business Rule | Mặc định 15 phút, tính từ lúc hệ thống tạo đề xuất; giá trị cấu hình hệ thống |
| Q9 | Bệnh nhân phù hợp đã có lịch trùng giờ thì sao? Khung giờ bị điều chỉnh trong lúc đang đề xuất thì sao? | Exception | Bỏ qua bệnh nhân trùng giờ. Khung giờ bị đánh dấu bận thì hủy đề xuất và thông báo cho bệnh nhân |

**Open Questions còn lại**

- Q15 — Tiêu chí y tế cho từng mức Khẩn cấp / Cao / Thường
- Q16 — Có nâng mức ưu tiên theo thời gian chờ không?
- Q17 — Số liệu hiện trạng và mục tiêu tỷ lệ lấp khung giờ
- Q19 — Có đề xuất khung giờ sớm hơn cho bệnh nhân đã có lịch không?

**Assumptions**

- Chỉ Medical Staff được đưa bệnh nhân vào danh sách chờ
- Thông báo đi qua chức năng Thông báo lịch khám hiện có
- Khung giờ được giữ trong lúc đề xuất đang chờ phản hồi

---

## 3. Requirement Package

**Ba User Stories ưu tiên nhất**

- **US-06** — Là Medical Staff, tôi muốn khi có khung giờ trống hệ thống tự xác định bệnh nhân phù hợp nhất và gửi đề xuất, để không phải rà soát, so sánh và liên hệ từng bệnh nhân.
- **US-02** — Là Patient, tôi muốn chấp nhận hoặc từ chối đề xuất trong thời gian quy định, để chủ động quyết định lịch khám của mình.
- **US-07** — Là Medical Staff, tôi muốn đề xuất không được phản hồi đúng hạn tự chuyển sang bệnh nhân kế tiếp, để khung giờ không bị bỏ trống vì chờ một người.

**Acceptance Criteria minh họa: US-02**

| ID | Loại | Given | When | Then | Business Rules |
| --- | --- | --- | --- | --- | --- |
| AC-02.1 | Happy Flow | Bình có đề xuất S1 còn 10 phút | Bình chấp nhận | Lịch hẹn S1 của Bình ở trạng thái "booked", S1 chuyển "booked". Bình và Medical Staff nhận thông báo | BR-08, BR-10, WL-BR-08, WL-BR-12 |
| AC-02.2 | Alternative Flow | Bình có đề xuất S1 còn hạn | Bình từ chối | Bình vẫn ở danh sách chờ. Đề xuất S1 gửi cho An | WL-BR-04, WL-BR-09 |
| AC-02.3 | Exception Flow | Đề xuất S1 thuộc về Bình | An gửi chấp nhận đề xuất của Bình | Bị từ chối vì không đủ quyền | WL-BR-13 |
| AC-02.4 | Exception Flow | Đề xuất của Bình đã quá hạn | Bình chấp nhận | Bị từ chối với thông báo "Đề xuất đã hết hạn" | WL-BR-06 |
| AC-02.5 | Exception Flow | Medical Staff vừa đánh dấu S1 bận | Bình chấp nhận | Bị từ chối vì khung giờ không còn khả dụng | BR-07, WL-BR-11 |
| AC-02.6 | Exception Flow | Bình vừa có một lịch khác lúc 09:00 ngày mai | Bình chấp nhận S1 | Bị từ chối vì trùng giờ. Đề xuất S1 gửi cho An | BR-02, WL-BR-04, WL-BR-09 |

---

## 4. Requirement Review

**Ba vấn đề quan trọng nhất và cách nhóm xử lý**

| ID | Vấn đề | Mức độ | Cách xử lý |
| --- | --- | --- | --- |
| R-01 | Actors gồm Admin nhưng Business Rule ghi "hệ thống chỉ có 2 vai trò: patient và staff" | High | Giữ 2 vai trò trong phiên bản này; các story của Admin (US-12, US-13, US-14) để Won't |
| R-03 | Thông báo lịch khám là chức năng hiện có, nhưng Database và API hiện có không có phần thông báo | High | Xác nhận kênh thông báo hiện có. Nếu chưa có thì bổ sung chức năng thông báo vào phạm vi |
| R-06 | Ưu tiên tuyệt đối có thể khiến bệnh nhân mức ưu tiên thấp chờ vô hạn | High | Ghi thành Open Question cho stakeholder. Medical Staff giám sát thứ tự xét qua US-09 |

**Trạng thái sẵn sàng cho Activity 2: sẵn sàng có điều kiện.** Cần chốt R-02 (cách đổi lịch hiện có) và R-03 (kênh thông báo) trước khi thiết kế.

---

## 5. Prioritized Backlog

**Must Have cho MVP**

| ID | User Story | MoSCoW |
| --- | --- | --- |
| US-01 | Patient nhận thông báo khi có đề xuất khung giờ khám | Must |
| US-02 | Patient chấp nhận / từ chối đề xuất | Must |
| US-05 | Medical Staff đưa bệnh nhân vào danh sách chờ | Must |
| US-06 | Hệ thống tự xác định bệnh nhân phù hợp & gửi đề xuất | Must |
| US-07 | Không phản hồi đúng hạn thì chuyển bệnh nhân kế tiếp | Must |
| US-08 | Ngăn xung đột lịch | Must |
| US-09 | Medical Staff xem danh sách chờ & trạng thái đề xuất | Must |

**Quyết định Human khác AI:** US-09 được nâng từ Should lên Must. Medical Staff chịu trách nhiệm về thứ tự ưu tiên y tế, nên cần giám sát và giải thích được kết quả do hệ thống tự động đề xuất.

---

## 6. Câu hỏi thảo luận

**AI hỗ trợ tốt nhất ở bước nào? Vì sao?**

Requirement Clarification và Requirement Review. AI đối chiếu nhanh yêu cầu mới với hiện trạng hệ thống (Actors, Business Rules, Database, API) để phát hiện thông tin còn thiếu và các mâu thuẫn. AI cũng sinh nhanh các tình huống cho Acceptance Criteria.

**Bước nào Human phải quyết định?**

Trả lời các câu hỏi làm rõ (Business Rule, X phút, mức ưu tiên), tiêu chí y tế và công bằng, phạm vi, phê duyệt User Stories và Acceptance Criteria, và quyết định mức ưu tiên MoSCoW cuối cùng.

---

**Tài liệu chi tiết:** [Output 1 – Business Problem Canvas](BusinessProblem.md) · [Output 2 – Requirement Clarification Log](RequirementClarification.md) · [Output 3 – User Story Backlog](UserStories.md) · [Output 4 – Acceptance Criteria](AcceptanceCriteria.md) · [Output 5 – MoSCoW Prioritization](PrioritizedBacklog.md) · [Output 6 – Requirement Review Report](RequirementReview.md) · [Business Rules](BusinessRules.md)
