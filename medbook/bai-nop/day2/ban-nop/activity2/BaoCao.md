# Day 2 · Activity 2 — AI-Driven Architecture and System Design

## Dynamic Appointment Rescheduling & Waiting List Management

---

## 1. Requirement Impact

**Module bị ảnh hưởng nhiều nhất**

- **Hủy lịch / quản lý slot** (`appointmentService`, `slotService`): trở thành điểm kích hoạt danh sách chờ; mọi thay đổi trạng thái slot phải chạy trong giao dịch.
- **Slot** (`slots`): thêm trạng thái `held` để giữ slot trong lúc chờ bệnh nhân phản hồi.
- **Giao diện bệnh nhân và nhân viên**: thêm đề xuất, danh sách chờ, thông báo.

**Thành phần tái sử dụng**

- Luồng đặt lịch, xác nhận lịch; API xem slot trống (slot `held` tự động bị loại).
- Bảng `patients`, `doctors`, `specializations`, `appointments`; chỉ mục `one_active_appointment_per_slot`.
- Giao dịch + khóa dòng, kiến trúc route → service → repository, xác thực demo.

**Thành phần cần bổ sung**

- Waitlist, Offer (đề xuất), Offer Engine (vòng quét nền), Notification (thông báo trong ứng dụng), Settings (Admin cấu hình tham số).
- 5 bảng mới: `waitlist_entries`, `appointment_offers`, `slot_release_events`, `notifications`, `waitlist_settings`.

---

## 2. Architecture Decision

**High-Level Architecture**

```mermaid
flowchart LR
  P[Patient UI] -->|REST| R[Express Routes]
  S[Medical Staff UI] -->|REST| R
  A[Admin] -->|REST| R
  R --> AS[appointmentService]
  R --> SS[slotService]
  R --> WS[waitlistService]
  R --> OS[offerService]
  R --> NS[notificationService]
  R --> ST[settingsService]
  ST --> DB
  AS -- SlotReleased --> EV[(slot_release_events)]
  SS -- SlotReleased --> EV
  WS -- SlotReleased --> EV
  ENG[Offer Engine<br/>vòng quét 10 giây] --> EV
  ENG --> OS
  OS --> DB[(PostgreSQL<br/>slots · appointments · waitlist_entries<br/>appointment_offers · notifications)]
  AS --> DB
  SS --> DB
  WS --> DB
  NS --> DB
```

**Phương án chọn:** Phương án B — Offer Engine chạy trong cùng tiến trình, CSDL là nguồn sự thật. B là phương án duy nhất qua điều kiện loại (A không đáp ứng US-07, C vi phạm ràng buộc không thêm dependency); điểm Trade-off Matrix: B 3.75, A 3.55, C 2.40.

**Vì sao chọn**

- Đáp ứng US-07: đề xuất quá hạn tự chuyển người kế tiếp trong ≤ 60 giây — phương án A không đáp ứng.
- Không thêm dependency, vẫn chạy bằng một lệnh — phương án C không đáp ứng.
- Mọi trạng thái nằm trong CSDL: khởi động lại không mất đề xuất.
- Tận dụng giao dịch, khóa dòng, chỉ mục duy nhất sẵn có.

**Trade-off chấp nhận**

- Độ trễ tối đa một chu kỳ quét (10 giây).
- Thêm tải truy vấn định kỳ lên CSDL; vòng quét chạy chung tiến trình với web server.
- Thông báo chỉ trong ứng dụng.

---

## 3. Interaction Flow

| Step | Actor / Comp. | Action | API / Event |
| --- | --- | --- | --- |
| 1 | Patient | Hủy lịch ở slot S1 | `POST /api/appointments/:id/cancel` |
| 2 | appointmentService | Lịch → `cancelled`, S1 → `available`, ghi sự kiện — một giao dịch | `SlotReleased` |
| 3 | Offer Engine | Lấy sự kiện, chọn bệnh nhân theo ưu tiên → thời gian đăng ký | — |
| 4 | offerService | Tạo đề xuất `pending` (hạn 15 phút), S1 → `held`, ghi thông báo | `OfferCreated` |
| 5 | Patient | Xem và chấp nhận đề xuất | `GET /api/my-offers`, `POST /api/offers/:id/accept` |
| 6 | offerService | Kiểm tra chủ sở hữu, còn hạn, không trùng giờ; tạo lịch `booked`, S1 → `booked` | `OfferAccepted` |
| 7 | Medical Staff | Xác nhận lịch | `POST /api/appointments/:id/confirm` |

Từ chối hoặc hết hạn → chuyển bệnh nhân kế tiếp; hết bệnh nhân hoặc còn < 30 phút → S1 về `available`, thông báo nhân viên.

---

## 4. AI Review Findings

| Rủi ro AI phát hiện | Nhóm đồng ý? | Điều chỉnh |
| --- | --- | --- |
| Hai bệnh nhân chấp nhận cùng một slot gần như đồng thời | Đồng ý | Chỉ một đề xuất `pending` mỗi slot (chỉ mục duy nhất) + khóa dòng + chỉ mục lịch hẹn hoạt động |
| Thông báo không tới bệnh nhân nhưng đề xuất vẫn đếm giờ | Đồng ý một phần | Thông báo ghi cùng giao dịch với đề xuất; đề xuất luôn hiển thị trong "Đề xuất của tôi". Thiết kế chọn hạn phản hồi tính từ lúc hệ thống tạo đề xuất để slot không bị treo (cần xác nhận) |
| Chấp nhận sau khi đã hết hạn | Đồng ý | Kiểm tra hạn trong giao dịch; hết hạn dùng cập nhật có điều kiện — chỉ một bên thắng |
| Lệch múi giờ UTC / giờ Việt Nam | Đồng ý | Quy đổi giờ khám theo `Asia/Ho_Chi_Minh` |
| `waitlistService` gọi `offerService` khi gỡ mục chờ (vi phạm nguyên tắc service không gọi service) | Đồng ý | Gỡ mục chờ hủy đề xuất qua repository và phát `SlotReleased`; Offer Engine chọn người kế tiếp |
| Sửa slot hiện tại kiểm tra rồi ghi không có giao dịch | Đồng ý | Chuyển `updateSlot` vào giao dịch có khóa dòng |
| Một mục chờ có thể nhận nhiều đề xuất pending cho các slot khác giờ; bệnh nhân chấp nhận cả hai sẽ có hai lịch cho cùng một nhu cầu | Đồng ý | Mỗi mục chờ tối đa một đề xuất pending (chỉ mục `one_pending_offer_per_entry`) |
| Phương án A trượt một story Must nhưng chỉ kém B 0,2 điểm trong Trade-off Matrix | Đồng ý | Thêm điều kiện loại theo Requirement trước khi chấm điểm: A và C bị loại |
| AC-06.2 dùng "đổi lịch" làm kích hoạt nhưng hệ thống chưa có API đổi lịch | Đồng ý | US-06 ghi "Một phần"; đổi lịch ghi Cần xác nhận |

---

## 5. Mức sẵn sàng giao cho AI Developer

**Đã đủ ngữ cảnh**

- Requirement: 14 user story, 17 Acceptance Criteria, Business Rules có mã (BR, WL-BR).
- Thiết kế: kiến trúc đã chọn, component và trách nhiệm, luồng tương tác chính và ngoại lệ, API & Event Catalogue, mô hình dữ liệu, chuyển trạng thái.
- Ràng buộc: constitution (không phá API cũ, không thêm dependency, phân lớp, giao dịch + khóa dòng), rủi ro và biện pháp giảm thiểu, kịch bản kiểm thử (`specs/001-waiting-list/quickstart.md`).

**Cần bổ sung (đề xuất cho vòng sau)**

- Quyết định R-01 (vai trò Admin), A-03 (slot mới có kích hoạt), Q15 (tiêu chí y tế mức ưu tiên), Q16 (chống chờ vô hạn).
- Mốc tính hạn phản hồi: thiết kế chọn từ lúc hệ thống tạo đề xuất, cần xác nhận.
- Cách đổi lịch được thực hiện (R-02) và kênh thông báo cho bác sĩ (BR-04).
- Một bệnh nhân có được giữ nhiều đề xuất ở các chuyên khoa khác nhau cùng lúc không; sau khi nhận lịch, các mục chờ ở chuyên khoa khác xử lý thế nào.
- Acceptance Criteria cho US-01, US-05, US-08, US-09.

---

**Output cho Activity tiếp theo:** [Impact Analysis](ImpactAnalysis.md) · [Architecture Alternatives](ArchitectureAlternatives.md) · [Architecture Decision](ArchitectureDecision.md) · [Component Design](ComponentDesign.md) · [Interaction Flow](InteractionFlow.md) · [API & Event Catalogue](ApiEventCatalogue.md) · [Data Model](DataModel.md) · [State Transition](StateTransition.md) · [Security & Reliability Review](SecurityReliabilityReview.md) · [Requirement Traceability Review](RequirementTraceabilityReview.md)
