# Bước 4 — QA Assessment

## QA Summary

Feature waiting list (phạm vi Must) đã qua 3 lớp kiểm thử: regression (14), integration theo AC (41), E2E API theo luồng nghiệp vụ (5) — **60/60 pass**. Defect High duy nhất (DEF-01) được nhận diện từ Activity 1 (TR-1 → R-01/R-02), đã sửa, có regression test và được QA xác minh lại bằng E2E-05.

## Test Coverage Summary

| Loại | Thực hiện | Ghi chú |
| --- | --- | --- |
| API / Integration | ✅ | PostgreSQL thật, kể cả đồng thời |
| E2E API | ✅ | 5 luồng đa vai trò |
| Regression | ✅ | Chức năng cũ không đổi |
| UI E2E | ❌ | Chưa có |
| Performance / thời gian thực | ❌ | Ngoài phạm vi |

## Acceptance Criteria Verification

| Nhóm AC | Đã xác minh | Bằng chứng | Rủi ro còn lại |
| --- | --- | --- | --- |
| AC-05.x — thêm danh sách chờ | ✅ | waitlist.test AC-05.1–05.5; E2E-03 (403) | — |
| AC-06.x — chọn ứng viên, giữ slot | ✅ | AC-06.1–06.8; E2E-01, E2E-04 | Thời gian thực ≤ 1 phút chưa đo |
| AC-01.x — thông báo | ✅ | AC-01.1–01.4; E2E-01, E2E-03 | Polling UI chưa kiểm |
| AC-02.x — chấp nhận / từ chối | ✅ | AC-02.1–02.6; E2E-01/02/03/04 | SC-006 trên UI chưa kiểm |
| AC-07.x — hết hạn | ✅ | AC-07.1–07.5 | Timer thực chưa đo |
| AC-08.x — xung đột, đồng thời | ✅ | AC-08.1–08.5, quickstart #18 | Nhiều tiến trình app chưa kiểm |
| AC-09.x + FR-002 — staff theo dõi, gỡ mục | ✅ | AC-09.1–09.3, FR-002, R-01, R-02, E2E-05 | — |

## Remaining Risks

1. Không có UI E2E (OBS-02) — Medium.
2. SC-001/SC-005 chỉ suy ra từ cấu hình (10 giây/vòng), chưa đo.
3. Known Issues Minor: KI-1 (R-04), KI-2 (R-06), OBS-01.

## Recommendations

- Kiểm thủ công UI dựa trên các kịch bản trong `specs/001-waiting-list/quickstart.md` (luồng Patient chấp nhận đề xuất, staff gỡ mục chờ) trước demo/release (30 phút).
- Thêm cảnh báo khởi động khi `OFFER_TTL_MINUTES ≥ OFFER_MIN_LEAD_MINUTES` (KI-2).
- Backlog: sửa R-04, giảm nhiễu `slot_unfilled`.

## QA Assessment

**Khuyến nghị của AI: Ready with Known Risks.**

Căn cứ: mọi AC Must đã có bằng chứng kiểm thử tự động và pass; không còn defect Critical/High mở; rủi ro còn lại nằm ở lớp UI và thời gian thực, không ảnh hưởng tính đúng của dữ liệu (SC-004 — 0 slot có hai bệnh nhân — được kiểm bằng các test đồng thời).

**Quyết định của Human** (2026-12-03): ☐ Ready for Next Stage ☑ **Ready with Known Risks** ☐ Not Ready

Căn cứ: đồng ý với khuyến nghị của AI — toàn bộ AC Must có bằng chứng tự động và pass, DEF-01 đã đóng. Rủi ro được chấp nhận kèm điều kiện:

1. Kiểm thủ công UI dựa trên các kịch bản trong `specs/001-waiting-list/quickstart.md` (luồng Patient chấp nhận đề xuất, staff gỡ mục chờ) trước demo/release — OBS-02.
2. KI-1 (R-04), KI-2 (R-06), OBS-01 đưa vào backlog, không chặn giai đoạn tiếp theo.
3. SC-001/SC-005 cần đo thời gian thực ở môi trường staging.
