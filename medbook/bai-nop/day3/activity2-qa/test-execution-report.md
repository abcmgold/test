# Bước 2 — Test Design & Execution Report

**Môi trường**: macOS, Node 26, PostgreSQL 16 (Docker `medbook-db-1`, cổng 55432), ngày chạy 2026-12-02.
**Lệnh**: `npm test` → chạy `tests/api.test.js`, `tests/waitlist.test.js`, `tests/qa-e2e.test.js`.
**Test source mới**: `tests/qa-e2e.test.js` — chỉ dùng HTTP API công khai; `offerEngine.tick()` thay cho chờ timer.

## 1. Test Scenarios — API End-to-End

| ID | Mục tiêu | BR / AC | Test data / Preconditions | Expected | Kết quả |
| --- | --- | --- | --- | --- | --- |
| E2E-01 | Luồng chính: staff tạo slot → Linh đặt rồi hủy → tick → Bình nhận đề xuất + thông báo → slot ẩn khỏi danh sách trống, Linh đặt lại 409 → Bình accept → `my-appointments` có lịch → staff confirm → mục chờ `scheduled`, staff có `slot_filled` | WL-BR-02/07/08, AC-06.1, AC-01.1, AC-08.1, AC-02.1 | Seed; Bình `urgent` Tim mạch; slot BS Hùng +3 ngày 09:00 | Như mô tả | ✅ Pass |
| E2E-02 | Bình từ chối → An nhận ngay (slot vẫn ẩn) → An từ chối → slot về trống, staff `slot_unfilled`, Linh đặt thường được 201 | WL-BR-09/10, AC-02.2, AC-07.2 | Bình `urgent`, An `normal` | Như mô tả | ✅ Pass |
| E2E-03 | Phân quyền: Linh/staff accept offer của Bình → 403; Linh decline → 403; Patient gọi `GET/POST /waitlist`, `GET /offers` → 403; không header → 401; Linh không thấy thông báo/đề xuất của Bình; offer vẫn pending | WL-BR-13, AC-02.3, AC-01.3, AC-05.5, AC-09.3 | Offer pending của Bình | 403/401, dữ liệu không rò | ✅ Pass |
| E2E-04 | Staff mở lại slot `held` → 409; chặn slot → offer `cancelled`, Bình accept → 409 "Khung giờ không còn khả dụng" | WL-BR-11, AC-06.7, AC-02.5 | Offer pending của Bình | Như mô tả | ✅ Pass |
| E2E-05 | Gỡ Bình khi đang có đề xuất → Bình accept 409 → tick → An được mời | FR-002, WL-BR-16 | Bình `urgent`, An `high` | Như mô tả | ✅ Pass |

## 2. Integration & Regression (đã có, chạy lại)

| Bộ | Số test | Pass | Fail |
| --- | --- | --- | --- |
| `tests/api.test.js` — hồi quy chức năng cũ | 14 | 14 | 0 |
| `tests/waitlist.test.js` — mỗi AC một test, gồm đồng thời (AC-07.5, AC-08.2, quickstart #18, R-01) | 41 | 41 | 0 |
| `tests/qa-e2e.test.js` — E2E API | 5 | 5 | 0 |
| **Tổng** | **60** | **60** | **0** |

```text
ℹ tests 60
ℹ pass 60
ℹ fail 0
```

## 3. Defects / hành vi bất thường

| ID | Mô tả | Phát hiện ở |
| --- | --- | --- |
| DEF-01 | (Đã sửa ở Activity 1) Gỡ mục chờ song song Offer Engine để lại đề xuất pending cho mục đã gỡ; accept tạo được lịch | Activity 1: nhận diện ở Bước 1 (TR-1/TR-2), sửa ở Bước 2, xác nhận ở code review (R-01/R-02) — QA xác minh lại bằng E2E-05 trên bản đã sửa |
| OBS-01 | Thông báo `slot_unfilled` sinh cho mỗi slot staff tạo khi danh sách chờ trống (thấy trong E2E-01 — `staffCreatesSlot`) | E2E-01/02 |
| OBS-02 | Playwright không mở được phiên trình duyệt ổn định trên máy chạy test → chưa chạy được UI E2E | Môi trường |

Không có test fail trong lần chạy này.

## 4. Acceptance Criteria đã xác minh

Toàn bộ AC phạm vi Must (AC-01.x, 02.x, 05.x, 06.x, 07.x, 08.x, 09.x) qua integration test; AC-01.1, 01.3, 02.1, 02.2, 02.3, 02.5, 05.5, 06.1, 06.7, 07.2, 08.1, 09.3 và FR-002 được **xác minh thêm** bằng E2E API.

## 5. Chưa kiểm thử

- UI trình duyệt (tab Danh sách chờ, Đề xuất, Thông báo polling 30 giây).
- Thời gian thực SC-001/SC-005 với timer 10 giây.
- Nhiều tiến trình app cùng chạy Offer Engine (chỉ kiểm hai `tick()` song song trong một tiến trình).
- Ngoài phạm vi: US-10, US-03, đổi lịch, thông báo bác sĩ.
