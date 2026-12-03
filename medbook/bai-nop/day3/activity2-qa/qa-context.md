# Bước 1 — QA Context

## Feature Summary

Dynamic Appointment Rescheduling & Waiting List Management (phạm vi Must): khi slot được giải phóng (hủy lịch, tạo slot, mở lại, đóng đề xuất), Offer Engine chọn bệnh nhân phù hợp nhất trong danh sách chờ, giữ slot (`held`) và gửi đề xuất có hạn; bệnh nhân chấp nhận/từ chối; hết hạn → người kế tiếp. Input: `../activity1-development/development-handoff.md` (PASS).

## QA Scope

| Trong phạm vi | Ngoài phạm vi |
| --- | --- |
| US-01, 02, 05, 06, 07, 08, 09 + FR-002 (gỡ mục chờ) | US-10 PATCH ưu tiên, US-03 my-waitlist, Admin (US-12) |
| 10 endpoint mới + 5 endpoint cũ bị ảnh hưởng (`api-specification.md`) | Đổi lịch (Q23), thông báo bác sĩ (Q24) |
| Offer Engine (`tick`) | Hiệu năng/tải, UI chi tiết |

## Components Under Test

`waitlist.routes` / `waitlistService` · `offers.routes` / `offerService` · `workers/offerEngine` · `notifications.routes` · `slotService.updateSlot` · `appointmentService.cancel/book` · bảng `waitlist_entries`, `appointment_offers`, `slot_release_events`, `notifications`, `slots.status = held`.

## Critical Business Rules

| BR | Vì sao quan trọng |
| --- | --- |
| BR-03 / WL-BR-07 — một slot tối đa một bệnh nhân, slot `held` không đặt trực tiếp | Vi phạm = hai bệnh nhân một giờ khám (SC-004) |
| WL-BR-05 — thứ tự ưu tiên | Công bằng y tế |
| WL-BR-09 — từ chối/hết hạn → người kế tiếp | Mục tiêu lấp slot |
| WL-BR-10 — không đề xuất slot < 30 phút | Tránh đề xuất không thể đến kịp |
| WL-BR-11 — staff chặn/đổi giờ slot `held` hủy đề xuất | Tính nhất quán lịch bác sĩ |
| WL-BR-13 — Patient chỉ thấy/phản hồi đề xuất của mình | Bảo mật dữ liệu bệnh nhân |
| WL-BR-16 / FR-002 — mục đã gỡ không giữ đề xuất | Lỗi R-01 vừa sửa ở Activity 1 |

## Acceptance Criteria to Verify

AC-01.1–01.4, AC-02.1–02.6, AC-05.1–05.5, AC-06.1–06.8, AC-07.1–07.5, AC-08.1–08.5, AC-09.1–09.3 (`bai-nop/day2/ban-code/activity1/AcceptanceCriteria.md`).

## High-Risk Areas

1. **Đồng thời**: accept ↔ hết hạn, accept ×2, gỡ mục ↔ tick (R-01).
2. **Tích hợp với luồng cũ**: hủy lịch / tạo slot / `PUT /slots` phải sinh sự kiện; slot `held` với `POST /appointments`.
3. **Phân quyền**: offer của người khác, API staff gọi bằng Patient.
4. **Thời gian**: TTL, lead time, múi giờ Asia/Ho_Chi_Minh.

## Recommended Testing Strategy

| Loại | Áp dụng | Lý do |
| --- | --- | --- |
| Integration (HTTP + PostgreSQL thật) | ✅ Đã có — `tests/waitlist.test.js` (41) | Bao phủ từng AC, kể cả đồng thời |
| **API End-to-End theo luồng nghiệp vụ** | ✅ **Chọn** — `tests/qa-e2e.test.js` | Chỉ qua API công khai, nối nhiều vai trò, xác minh tích hợp với luồng cũ |
| Regression | ✅ `tests/api.test.js` (14) | Chức năng cũ không vỡ |
| UI E2E (trình duyệt) | ⚠ Thủ công / ngoài phạm vi | Không có framework UI test trong dự án |

## Open Questions

- OQ-QA-1: Mức tăng mục tiêu SC-003 chưa có số liệu hiện trạng — **Cần xác nhận**, không kiểm được.
- OQ-QA-2: SC-001/SC-005 (≤ 60 giây) phụ thuộc `OFFER_ENGINE_INTERVAL_MS = 10s`; test gọi `tick()` trực tiếp, không đo thời gian thực.
