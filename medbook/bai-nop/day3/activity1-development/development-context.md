# Bước 1 — Development Context (CT-08)

**Task**: CT-08 — Staff theo dõi danh sách chờ, đề xuất; gỡ mục chờ
**User Story**: US-09 (Staff theo dõi), FR-002 (gỡ mục chờ là MUST) — spec.md User Story 5

## 1. Requirement, User Story, Acceptance Criteria

| Mục | Nội dung | Liên hệ task | Căn cứ |
| --- | --- | --- | --- |
| AC-09.1 | Staff thấy danh sách chờ theo thứ tự xét (mức → thời gian đăng ký), kèm mức và thời điểm | `GET /api/waitlist` | AcceptanceCriteria.md |
| AC-09.2 | Lọc đề xuất theo trạng thái (`expired`…) kèm bệnh nhân, slot | `GET /api/offers?status=` | AcceptanceCriteria.md |
| AC-09.3 | Patient gọi API staff → 403 | `requireRole('staff')` | AcceptanceCriteria.md |
| FR-002 / spec US5 kịch bản 3 | Gỡ mục đang có đề xuất → đề xuất `cancelled` (`entry_removed`), slot nhả + sự kiện; người kế tiếp được mời; gỡ mục không ở `waiting` → 409 | `POST /api/waitlist/:id/remove` | spec.md, tasks.md T055–T056 |

## 2. Business Rules cần hiện thực

| BR | Cách áp dụng trong task |
| --- | --- |
| WL-BR-05 | Thứ tự `priority desc, created_at, id` trong `waitlistRepository.listOrdered` |
| WL-BR-07 | Khi gỡ mục đang giữ slot: slot `held → available` trong cùng giao dịch, không để slot treo |
| WL-BR-09 | Ghi sự kiện `offer_closed` để Offer Engine mời người kế tiếp |
| WL-BR-13 | Chỉ staff gọi được; Patient 403 |
| WL-BR-16 | Mục đã `removed` không còn được xét và **không được giữ đề xuất pending** |
| BR-03 (hệ thống) | Một slot tối đa một bệnh nhân — accept không được tạo lịch cho mục đã gỡ |

## 3. Module / UI liên quan

| Thành phần | Liên hệ | Dự kiến |
| --- | --- | --- |
| `public/js/views/waitlist.js` | Bảng danh sách chờ, nút Gỡ, bảng đề xuất | Tái sử dụng, không đổi |
| `src/routes/waitlist.routes.js` | `GET /waitlist`, `POST /waitlist/:id/remove` | Không đổi contract |
| `src/services/waitlistService.js` | `listEntries`, `removeEntry` | **Thay đổi** `removeEntry` |
| `src/services/offerService.js` | `accept` | **Thay đổi** — kiểm tra trạng thái mục chờ (phòng thủ) |
| `src/repositories/offerRepository.js` | `findPendingByEntry` | **Thay đổi** — cho phép đọc trong giao dịch |
| `src/repositories/waitlistRepository.js` | `findForUpdate`, `updateStatus` | Tái sử dụng |
| `src/workers/offerEngine.js` | Tạo đề xuất song song với thao tác gỡ | Không đổi; là nguồn rủi ro đồng thời |

## 4. Data entity & trạng thái

- `waitlist_entries.status`: `waiting → scheduled | removed` (cuối).
- `appointment_offers.status`: `pending → accepted | declined | expired | cancelled`; `reason ∈ {conflict, slot_blocked, slot_adjusted, entry_removed}`.
- `slots.status`: `available | held | booked`.
- Chỉ mục: `one_pending_offer_per_slot`, `one_pending_offer_per_entry`, `one_waiting_entry_per_patient_spec`.

## 5. Coding conventions & ràng buộc

- Kiến trúc lớp route → service → repository (ADR-006); không ORM, SQL tham số hóa (ADR-001).
- Mọi thao tác ghi nhiều bảng trong **một giao dịch**; thứ tự khóa chuẩn **slot → (offer) → mục chờ** (Constitution V, ADR-004).
- Thông báo lỗi tiếng Việt, không lộ tên bảng/chỉ mục; response `{ data }` / `{ error }`.
- Mỗi AC có ít nhất 1 test, test đặt tên theo mã AC (Constitution VIII).

## 6. Dependencies & technical risks

| Rủi ro | Mô tả | Mức |
| --- | --- | --- |
| TR-1 | `removeEntry` đọc đề xuất pending **ngoài giao dịch, không khóa**, rồi mới khóa slot và mục chờ. Nếu Offer Engine tạo đề xuất cho mục này giữa hai bước → mục bị `removed` nhưng đề xuất vẫn `pending`, slot vẫn `held` | Cao |
| TR-2 | `accept` không kiểm tra trạng thái mục chờ; `updateStatus(waiting→scheduled)` thất bại im lặng → vẫn tạo lịch hẹn | Cao (khi kết hợp TR-1) |
| TR-3 | Đổi thứ tự khóa để sửa TR-1 có thể gây deadlock với `accept` (slot → offer → entry) | Trung bình |

## 7. Assumptions / Cần xác nhận

| # | Nội dung | Trạng thái |
| --- | --- | --- |
| A-1 | Khi accept gặp mục đã gỡ: hủy đề xuất (`entry_removed`) + mời người kế tiếp, trả 409 "Đề xuất đã được xử lý" | ✅ Human xác nhận (cùng hành vi với nhánh gỡ thông thường) |
| A-2 | Không đổi API contract, không thêm cột/trạng thái mới | ✅ |
| Q-1 | Gỡ mục có cần thông báo cho staff khác không? | Cần xác nhận — ngoài phạm vi, không làm |

## Human Review

- [x] Bám đúng CT-08, không mở rộng sang PATCH ưu tiên (US-10).
- [x] Xác định đúng file thay đổi; ưu tiên tái sử dụng repository có sẵn.
- [x] Rủi ro TR-1/TR-2 được Human xác nhận là lỗi thật (đọc code `waitlistService.js` dòng 89 bản gốc).
- [x] Sẵn sàng sang Bước 2.
