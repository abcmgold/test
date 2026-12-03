# Implementation Plan: Dynamic Appointment Rescheduling & Waiting List Management

**Branch**: `001-waiting-list` | **Date**: 2026-11-26 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/001-waiting-list/spec.md`

## Summary

Thêm danh sách chờ và cơ chế đề xuất khung giờ vào MedBook. Khi một khung giờ được giải phóng
(hủy lịch, mở lại, tạo mới), service hiện có ghi một **sự kiện giải phóng slot** vào CSDL trong
cùng giao dịch. Một **Offer Engine chạy trong cùng tiến trình** (vòng quét định kỳ) đọc sự kiện,
chọn bệnh nhân phù hợp theo mức ưu tiên → thời gian đăng ký, tạo **đề xuất** có hạn, chuyển slot
sang trạng thái **`held`** và ghi **thông báo trong ứng dụng**. Bệnh nhân chấp nhận/từ chối qua
API mới; đề xuất quá hạn được vòng quét chuyển `expired` và mời người kế tiếp. CSDL là nguồn sự
thật duy nhất; không giữ trạng thái trong bộ nhớ (phương án B — xem [research.md](./research.md)).

## Technical Context

**Language/Version**: Node.js 20 (CommonJS)
**Primary Dependencies**: Express 4, `pg` 8 — không thêm dependency runtime
**Storage**: PostgreSQL 16, SQL thuần tham số hóa
**Testing**: `node --test` + `node:assert`, test tích hợp HTTP + PostgreSQL thật
**Target Platform**: Linux container (`node:20-alpine`) qua `docker compose up`
**Project Type**: Web application một tiến trình (Express phục vụ API + frontend tĩnh)
**Performance Goals**: Đề xuất tạo ≤ 1 phút sau khi slot trống; đề xuất quá hạn xử lý ≤ 60 giây
**Constraints**: Giữ nguyên 16 endpoint và 14 test; mọi thay đổi `slots.status` trong giao dịch có khóa dòng; giờ khám hiểu theo `Asia/Ho_Chi_Minh`
**Scale/Scope**: Một bệnh viện, quy mô demo (hàng chục bác sĩ, hàng trăm slot/ngày); 1 bản ứng dụng, thiết kế vẫn đúng khi chạy nhiều bản

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Nguyên tắc | Đánh giá (trước / sau thiết kế) |
| --- | --- |
| I. Không phá hợp đồng đang chạy | ✅ / ✅ Chỉ thêm endpoint mới. Endpoint cũ giữ request/response; `GET /slots` có thể trả thêm giá trị `held` (mở rộng, không đổi giá trị cũ); `PUT /slots/:id` mở lại slot `held` trả 409 mới — cả hai là ngoại lệ có chủ đích, ghi trong FR-019 và Complexity Tracking |
| II. Không thêm dependency runtime | ✅ / ✅ Vòng quét dùng `setInterval` của Node; không broker, không cron ngoài |
| III. Phân lớp, service không gọi service | ✅ / ✅ `appointmentService`, `slotService` chỉ gọi `slotEventRepository`; `offerService` chỉ gọi repository; `offerEngine` (worker) gọi `offerService` |
| IV. SQL tham số hóa | ✅ / ✅ Repository mới theo mẫu hiện có |
| V. Đồng thời an toàn | ✅ / ✅ Khóa `slots` → `appointment_offers` theo cùng thứ tự; chỉ mục duy nhất `one_pending_offer_per_slot`, `one_pending_offer_per_entry`, `one_offer_per_entry_slot`, `one_waiting_entry_per_patient_spec`; `for update skip locked` cho vòng quét |
| VI. Luật có mã và nguồn | ✅ / ✅ WL-BR-01…16 (`bai-nop/day2/ban-code/activity1/BusinessRules.md`); điểm chưa chốt ghi "Cần xác nhận" |
| VII. Tài liệu trước code | ✅ spec → plan → tasks |
| VIII. Test từ AC | ✅ / ✅ Quickstart liệt kê kịch bản theo AC-06.x, AC-02.x, AC-07.x; có test đồng thời |

## Project Structure

### Documentation (this feature)

```text
specs/001-waiting-list/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── api.md
└── checklists/
```

### Source Code (repository root)

```text
server.js                                   # SỬA: khởi động offerEngine sau migrate/seed
src/
├── config.js                               # MỚI: OFFER_TTL_MINUTES, OFFER_MIN_LEAD_MINUTES
├── db/migrate.js                           # SỬA: bảng mới, mở rộng CHECK slots.status
├── db/seed.js                              # SỬA: dữ liệu mẫu danh sách chờ (chỉ insert nếu chưa có)
├── repositories/
│   ├── slotRepository.js                   # SỬA: setHeld, findForUpdate trả thêm date/time/doctor
│   ├── appointmentRepository.js            # SỬA: countOverlappingActive(patientId, slot)
│   ├── waitlistRepository.js               # MỚI
│   ├── offerRepository.js                  # MỚI
│   ├── slotEventRepository.js              # MỚI (outbox sự kiện giải phóng slot)
│   └── notificationRepository.js           # MỚI
├── services/
│   ├── appointmentService.js               # SỬA: cancel → ghi slot_release_event
│   ├── slotService.js                      # SỬA: create/reopen → ghi event; chặn slot held → hủy offer; đổi giờ slot held → hủy offer, nhả slot, ghi event; updateSlot trong giao dịch
│   ├── waitlistService.js                  # MỚI
│   ├── offerService.js                     # MỚI (chọn ứng viên, accept/decline/expire)
│   └── notificationService.js              # MỚI
├── workers/offerEngine.js                  # MỚI (vòng quét: xử lý event theo thứ tự phát sinh + hết hạn)
└── routes/
    ├── waitlist.routes.js                  # MỚI
    ├── offers.routes.js                    # MỚI
    └── notifications.routes.js             # MỚI
public/js/views/patient.js                  # SỬA: mục "Đề xuất của tôi", thông báo
public/js/views/staff.js                    # SỬA: tab "Danh sách chờ", trạng thái held
tests/waitlist.test.js                      # MỚI
```

**Structure Decision**: Giữ nguyên cấu trúc một dự án phân lớp route → service → repository
(ADR-006); thêm thư mục `src/workers/` cho Offer Engine.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
| --- | --- | --- |
| `slots.status` thêm giá trị `held` (endpoint staff có thể thấy giá trị mới) | WL-BR-07: slot phải được giữ, không đặt trực tiếp trong lúc đề xuất | Giữ `available` + kiểm tra bảng offer: phải sửa truy vấn `GET /slots/available`, `GET /doctors/:id/slots` và `bookAppointment` → đổi hành vi nhiều endpoint hơn |
| `PUT /api/slots/:id` trả 409 mới "Khung giờ đang giữ cho đề xuất" khi mở lại slot `held` | WL-BR-07: không cho slot đang giữ bị nhả khi đề xuất còn hiệu lực | Cho mở lại rồi tự hủy đề xuất: nhân viên vô tình làm mất đề xuất của bệnh nhân; giữ trả 200: slot lệch trạng thái với đề xuất |
| `slotService.updateSlot` chuyển vào giao dịch có khóa | Constitution V; mở lại / chặn slot giờ kích hoạt hoặc hủy đề xuất | Giữ kiểm-rồi-ghi hai bước: khe hở đồng thời đã biết |
