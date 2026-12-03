# Bước 0 — Task Plan & Decomposition

**Feature**: Dynamic Appointment Rescheduling & Waiting List Management
**Input**: AI-Ready Specification Package — `specs/001-waiting-list/spec.md` (Approved 2026-12-01), `plan.md`, `data-model.md`, `contracts/api.md`, `tasks.md`; Business Rules `bai-nop/day2/ban-code/activity1/BusinessRules.md`; AC `bai-nop/day2/ban-code/activity1/AcceptanceCriteria.md`.

> Ghi chú: WB-3 nhắc tới `doc/specs/waitlist-feature.md`. Trong repo, gói đặc tả tương đương là thư mục `specs/001-waiting-list/` (Spec-Kit). Tài liệu Day 3 dùng thư mục này làm nguồn duy nhất.

## 1. Danh sách Coding Tasks

| ID | Task | US / AC | Thành phần | Phụ thuộc | Ưu tiên | Độ phức tạp |
| --- | --- | --- | --- | --- | --- | --- |
| CT-01 | Schema + seed: `slots.status` thêm `held`; bảng `waitlist_entries`, `appointment_offers`, `slot_release_events`, `notifications` + chỉ mục duy nhất | nền cho mọi US | Database (`src/db/migrate.js`, `seed.js`) | — | Must | Medium |
| CT-02 | Repository nền + outbox sự kiện giải phóng slot (hủy lịch, tạo slot, mở lại slot) | WL-BR-02 | Repository, `appointmentService`, `slotService` | CT-01 | Must | Medium |
| CT-03 | Staff thêm bệnh nhân vào danh sách chờ | US-05 · AC-05.1–05.5 | API `POST /api/waitlist`, `waitlistService`, UI staff | CT-01 | Must | Low |
| CT-04 | Offer Engine: chọn ứng viên, tạo đề xuất, giữ slot, thông báo | US-06, US-01 · AC-06.1–06.6, AC-01.1–01.4 | `offerService`, `workers/offerEngine.js`, notifications | CT-02, CT-03 | Must | **High** |
| CT-05 | Patient chấp nhận / từ chối đề xuất | US-02 · AC-02.1–02.6 | API `/api/offers/:id/accept|decline`, `offerService`, UI patient | CT-04 | Must | High |
| CT-06 | Hết hạn đề xuất → người kế tiếp | US-07 · AC-07.1–07.5 | `offerService.expireOffer`, `offerEngine.tick` | CT-04 | Must | Medium |
| CT-07 | Xung đột & đồng thời; staff chặn / đổi giờ / mở lại slot `held` | US-08 · AC-08.1–08.5, AC-06.7–06.8 | `slotService.updateSlot`, `appointmentService` | CT-04, CT-05 | Must | High |
| CT-08 | Staff theo dõi danh sách chờ, đề xuất; gỡ mục chờ | US-09, FR-002 · AC-09.1–09.3 | API `GET /api/waitlist`, `POST /api/waitlist/:id/remove`, `GET /api/offers`, UI staff | CT-03, CT-04 | Must | Medium |
| CT-09 | Sửa mức ưu tiên (`PATCH /api/waitlist/:id`) | US-10 | API, service | CT-03 | Should — **không làm** | Low |
| CT-10 | Patient xem danh sách chờ của mình (`GET /api/my-waitlist`) | US-03 | API, UI | CT-03 | Could — **không làm** | Low |

## 2. Dependency

```text
CT-01 ──► CT-02 ──► CT-04 ──► CT-05 ──► CT-07
   └──► CT-03 ──┘      ├──► CT-06
                       └──► CT-08 (gỡ mục cần CT-04)
CT-09, CT-10: ngoài phạm vi MVP (Should/Could)
```

## 3. Coding Task được lựa chọn

**CT-08 — Staff theo dõi danh sách chờ & gỡ mục chờ (trọng tâm: `removeEntry`)**, kèm kiểm tra hồi quy toàn bộ CT-01…CT-07 đã có trong repo.

Lý do:

1. CT-01…CT-07 đã được hiện thực ở vòng Spec-Kit (`tasks.md` T001–T063 đều `[X]`), 53/53 test xanh khi nhận bàn giao. Day 3 không viết lại.
2. CT-08 có luồng ghi phức tạp nhất mà trước đó **chỉ có 1 test** (FR-002): gỡ mục chờ phải đồng bộ với Offer Engine chạy nền → rủi ro đồng thời cao, vừa sức 35 phút.
3. Bám sát US-09/FR-002 (Must), không mở rộng phạm vi sang CT-09/CT-10.

## 4. Human Review

| Câu hỏi | Kết luận |
| --- | --- |
| Phân rã hợp lý? | Có — theo tầng dữ liệu → engine → hành vi người dùng, khớp `tasks.md` Phase 1–8 |
| Task độc lập, phạm vi rõ? | Có; CT-04 lớn nhất nhưng là lõi, không tách nhỏ hơn được mà vẫn chạy được |
| Dependency đúng? | Có; CT-08 phụ thuộc CT-04 chỉ ở phần gỡ mục đang có đề xuất |
| Vừa thời lượng workshop? | CT-08 — có |
| Ngoài phạm vi? | CT-09, CT-10, đổi lịch (Q23), thông báo bác sĩ (Q24) — loại khỏi MVP |
| Nhóm thống nhất? | ✅ Chọn CT-08 |
