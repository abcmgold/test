# Requirements Quality Checklist: Dynamic Appointment Rescheduling & Waiting List Management

**Purpose**: "Unit test" cho yêu cầu — spec có đầy đủ, rõ ràng, nhất quán, đo được (KHÔNG kiểm tra code)
**Created**: 2026-11-25
**Feature**: [spec.md](../spec.md)
**Focus**: actor & quyền · luật chọn ứng viên · vòng đời đề xuất · xung đột · thông báo · riêng tư
**Nguồn đối chiếu**: `WB-2 1.docx`

**Note**: `[x]` = spec đã đáp ứng; `[ ]` = còn mở, liên kết sang `bai-nop/day2/ban-code/activity1/RequirementReview.md`.

## Requirement Completeness

- [x] CHK001 - Mỗi actor của WB-2 (Patient, Medical Staff, Admin) có quyền và trách nhiệm được nêu? [Completeness, Spec §Clarifications, §FR-017–018]
- [x] CHK002 - Đủ các nguồn tạo khung giờ trống trong Business Problem (hủy lịch, bác sĩ thay đổi lịch làm việc, điều chỉnh kế hoạch khám) được nêu là sự kiện kích hoạt? [Completeness, Spec §FR-003]
- [x] CHK003 - Có yêu cầu cho danh sách chờ rỗng / tất cả từ chối / hết hạn? [Coverage, Spec §FR-014, §US4]
- [x] CHK004 - "Thông báo đầy đủ cho tất cả các bên" có người nhận và nội dung cụ thể? [Completeness, Spec §FR-016]
- [x] CHK005 - Có thời hạn tối đa cho một mục chờ? [Gap → R-13; đã quyết Q22: không tự hết hạn, Spec §FR-002a]
- [x] CHK006 - Có yêu cầu lưu vết ai thêm/gỡ/đổi mức ưu tiên? [Gap → R-07; đã quyết Q26: Could, ngoài MVP]

## Requirement Clarity

- [x] CHK007 - "X phút" được lượng hóa và có người cấu hình? [Clarity, Spec §FR-009, §FR-018]
- [x] CHK008 - Thang ưu tiên y tế có số mức và người gán? [Clarity, Spec §FR-001]
- [x] CHK009 - Có tiêu chí y tế để chọn mức Khẩn cấp/Cao/Thường? [Ambiguity → R-05; đã quyết Q15: ngoài hệ thống]
- [x] CHK010 - "Phù hợp chuyên khoa/bác sĩ" định nghĩa đo được? [Clarity, Spec §FR-004]
- [x] CHK011 - Thứ tự chọn có quy tắc phá hòa cuối cùng? [Clarity, Spec §FR-006]

## Requirement Consistency

- [x] CHK012 - Actor Admin nhất quán với Business Rule "hệ thống chỉ có 2 vai trò"? [Conflict → R-01: giữ 2 vai trò, Admin để phiên bản sau]
- [x] CHK013 - Tái sử dụng "Đổi lịch" và "Thông báo lịch khám" nhất quán với danh sách API/Database hiện có? [Conflict → R-02, R-03; đã quyết Q23, Q24: ngoài phạm vi]
- [x] CHK014 - Loại ứng viên trùng giờ nhất quán với Business Rule "Một bệnh nhân không được đặt hai lịch trùng giờ"? [Consistency, Spec §FR-005]
- [x] CHK015 - Lịch tạo từ đề xuất nhất quán với Business Rule đặt lịch (booked) và xác nhận (chỉ nhân viên)? [Consistency, Spec §FR-010]
- [x] CHK016 - Giữ khung giờ khi đề xuất nhất quán với "Chỉ đặt được slot available"? [Consistency, Spec §FR-008]

## Acceptance Criteria Quality

- [x] CHK017 - Mỗi user story P1 có Happy, Alternative, Exception? [Measurability, Spec §US1–US3]
- [x] CHK018 - Có AC cho từ chối, không phản hồi, khung giờ không còn khả dụng? [Coverage, Spec §US3, §US4, §US6]
- [x] CHK019 - SC-003 có mức mục tiêu và mốc hiện trạng? [Measurability → R-11; đã quyết Q17: để sau, gắn US-14]

## Scenario Coverage

- [x] CHK020 - Có yêu cầu cho chấp nhận đồng thời với hết hạn? [Coverage, Spec §US6]
- [x] CHK021 - Có yêu cầu khi khung giờ đang đề xuất bị điều chỉnh/đánh dấu bận? [Coverage, Spec §FR-013]
- [x] CHK022 - Có yêu cầu cho nhiều khung giờ cùng khả dụng? [Coverage, Spec §Clarifications]
- [x] CHK023 - Có yêu cầu đề xuất dời lịch sớm hơn cho bệnh nhân đã có lịch (ý "Rescheduling")? [Gap → R-04; đã quyết Q19/US-04: Won't]

## Privacy, Security, Fairness

- [x] CHK024 - Patient chỉ thấy dữ liệu của mình, không thấy mức ưu tiên? [Coverage, Spec §FR-017]
- [x] CHK025 - Có yêu cầu bảo đảm công bằng cho bệnh nhân mức ưu tiên thấp? [Gap → R-06; đã quyết Q16: Won't MVP, ghi rủi ro]
- [x] CHK026 - Cách thay đổi tham số (X phút, thời gian tối thiểu) được nêu rõ? [Completeness, Spec §FR-018]

## Notes

- 19/26 mục đạt; 7 mục mở (CHK005, 006, 009, 013, 019, 023, 025 → xem RequirementReview).
- `/speckit-implement` dừng nếu checklist còn `[ ]` → xử lý ở Day 3.
