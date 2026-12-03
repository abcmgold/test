# Bước 3 — Test Analysis Report

## Test Execution Summary

60/60 pass (14 regression, 41 integration, 5 E2E API). Không test nào fail ở lần chạy cuối.

## Defects Identified

| ID | Mức | BR / AC bị ảnh hưởng | Trạng thái |
| --- | --- | --- | --- |
| DEF-01 — đề xuất pending cho mục chờ đã gỡ; accept tạo lịch cho bệnh nhân đã bị gỡ | **High** | FR-002, WL-BR-16, BR-03, WL-BR-09 | Nhận diện ở Activity 1 Bước 1 (TR-1/TR-2), sửa ở Bước 2, xác nhận ở code review (R-01/R-02); QA xác minh lại bằng E2E-05 — **Đóng** |
| OBS-01 — nhiễu thông báo `slot_unfilled` khi tạo slot hàng loạt | Low | FR-014 (hành vi đúng spec) | Mở — đề xuất cải tiến UX |
| OBS-02 — chưa có UI E2E | Medium (khoảng trống kiểm thử) | SC-006 (≤ 2 thao tác) chưa xác minh trên UI | Mở |

## Impact Assessment

- **DEF-01**: khi xảy ra, slot bị giữ cho người không còn chờ tới hết TTL (15 phút); người kế tiếp bị trễ; nếu bệnh nhân đã gỡ vẫn bấm Chấp nhận → lịch hẹn ngoài ý muốn của staff. Xác suất thấp (cửa sổ race vài ms) nhưng hậu quả nghiệp vụ rõ.
- **OBS-01**: không sai dữ liệu; ảnh hưởng trải nghiệm staff.
- **OBS-02**: logic backend đã được kiểm kỹ; rủi ro còn lại nằm ở hiển thị/gọi API của frontend.

## Possible Root Causes

- DEF-01: đọc trạng thái ("check") ngoài giao dịch trước khi khóa ("act") — mẫu TOCTOU; `updateStatus` có điều kiện nhưng kết quả không được kiểm tra trong `accept`.
- OBS-01: `offerToNextOrRelease` không phân biệt lý do giải phóng `created` với `cancelled`.

## Regression Testing Recommendations

1. Giữ R-01 (đồng thời, lặp 5 vòng), R-02 (xác định) và E2E-05 trong CI (`.github/workflows/ci.yml` đã chạy `npm test`).
2. Khi sửa R-04 (`countActiveBySlot` trong giao dịch): chạy lại AC-06.7, AC-06.8, E2E-04.
3. Khi thêm UI test: ưu tiên luồng Patient chấp nhận đề xuất (SC-006) và staff Gỡ mục chờ.

## Open Issues

- OBS-01, OBS-02, KI-1/KI-2 trong `development-handoff.md`.
- OQ-QA-1 (SC-003 chưa có baseline).

## Human Decision

| Nội dung | Quyết định của nhóm QA |
| --- | --- |
| DEF-01 | ✅ Xác nhận mức **High**; nguyên nhân TOCTOU đúng; **đóng** vì R-01, R-02, E2E-05 đều pass trên bản đã sửa |
| OBS-01 | ✅ Xác nhận **Low**, hành vi đúng FR-014 → đưa vào backlog UX, không chặn phát hành |
| OBS-02 | ✅ Xác nhận **Medium** (khoảng trống kiểm thử) → bù bằng kiểm thủ công UI dựa trên các kịch bản trong `specs/001-waiting-list/quickstart.md` (luồng Patient chấp nhận đề xuất, staff gỡ mục chờ) |
| Regression | ✅ Giữ R-01, R-02, E2E-05 trong `npm test` (CI) |
| Chuyển sang Bước 4 — QA Assessment | ✅ Đủ điều kiện: không còn defect Critical/High mở |
