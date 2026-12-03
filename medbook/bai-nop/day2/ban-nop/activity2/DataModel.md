# Bước 4 — Data Model (Data & State View)

| Entity | Reuse / Extend / New | Purpose | Requirement / Rule |
| --- | --- | --- | --- |
| patients | Reuse | Hồ sơ bệnh nhân trong danh sách chờ | US-05 |
| specializations, doctors | Reuse | Chuyên khoa, bác sĩ của mục chờ và slot | WL-BR-03, BR-01 |
| appointments | Reuse | Lịch hẹn tạo khi bệnh nhân chấp nhận đề xuất; chỉ mục `one_active_appointment_per_slot` giữ nguyên | BR-03, BR-08, WL-BR-08 |
| slots | Extend | Thêm trạng thái `held` (đang giữ cho đề xuất) | WL-BR-07, BR-07 |
| users | Extend | Thêm vai trò `admin` và một tài khoản admin mẫu theo giả định A-01 — Cần xác nhận R-01 (mâu thuẫn BR-12) | WL-BR-14 |
| waitlist_entries | New | Mục chờ: bệnh nhân, chuyên khoa, bác sĩ chỉ định, mức ưu tiên (3/2/1), ghi chú, trạng thái `waiting/scheduled/removed`, người thêm, thời gian đăng ký. Unique: một mục `waiting` cho mỗi bệnh nhân + chuyên khoa | US-05, WL-BR-01, WL-BR-05 |
| appointment_offers | New | Đề xuất: mục chờ, slot, trạng thái `pending/accepted/declined/expired/cancelled`, thời điểm tạo, hạn phản hồi, thời điểm phản hồi, lịch hẹn tạo ra, lý do. Unique: một đề xuất `pending` mỗi slot; một đề xuất `pending` mỗi mục chờ (quyết định thiết kế, vượt WL-BR-04 — Cần xác nhận); một đề xuất mỗi cặp mục chờ + slot | US-02, US-06, US-07, US-08, AC-06.3, WL-BR-04, WL-BR-06, WL-BR-07 |
| slot_release_events | New | Sự kiện slot được giải phóng (outbox): slot, lý do `cancelled/reopened/created/offer_closed`, thời điểm xử lý | US-06, WL-BR-02 |
| notifications | New | Thông báo trong ứng dụng: người nhận (người dùng hoặc vai trò staff), loại, nội dung, đề xuất liên quan | US-01, US-11, WL-BR-12 |
| waitlist_settings | New | Một dòng cấu hình: thời gian phản hồi (mặc định 15 phút), thời gian tối thiểu trước giờ khám (mặc định 30 phút) | US-12, WL-BR-06, WL-BR-10, WL-BR-14 |
