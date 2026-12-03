# Data Model: Dynamic Appointment Rescheduling & Waiting List Management

## Thay đổi trên bảng hiện có

| Bảng | Thay đổi | Lý do |
| --- | --- | --- |
| `slots` | CHECK `status in ('available','booked','held')` | Giữ slot cho đề xuất (WL-BR-07) |
| `users` | Không đổi — giữ 2 vai trò patient, staff (BR-12) | Admin để phiên bản sau |
| `appointments` | Không đổi | Lịch tạo từ đề xuất giống lịch đặt thường (WL-BR-08) |

## Bảng mới

### `waitlist_entries`

| Cột | Kiểu | Ràng buộc |
| --- | --- | --- |
| id | serial | PK |
| patient_id | integer | FK patients, not null |
| specialization_id | integer | FK specializations, not null |
| doctor_id | integer | FK doctors, null |
| priority | smallint | not null, CHECK in (1,2,3) — 3 Khẩn cấp, 2 Cao, 1 Thường |
| note | varchar(500) | null |
| status | varchar(20) | not null default 'waiting', CHECK in ('waiting','scheduled','removed') |
| created_by | integer | FK users, not null |
| created_at | timestamptz | not null default now() |
| updated_at | timestamptz | not null default now() |

- Unique partial index `one_waiting_entry_per_patient_spec (patient_id, specialization_id) where status = 'waiting'` (WL-BR-01).
- Index `(specialization_id, status, priority desc, created_at, id)` cho truy vấn chọn ứng viên.
- Kiểm tra ở service: `doctor_id` (nếu có) thuộc `specialization_id`.

### `appointment_offers`

| Cột | Kiểu | Ràng buộc |
| --- | --- | --- |
| id | serial | PK |
| waitlist_entry_id | integer | FK waitlist_entries, not null |
| slot_id | integer | FK slots, not null |
| status | varchar(20) | not null default 'pending', CHECK in ('pending','accepted','declined','expired','cancelled') |
| created_at | timestamptz | not null default now() |
| expires_at | timestamptz | not null |
| responded_at | timestamptz | null |
| appointment_id | integer | FK appointments, null |
| reason | varchar(50) | null — `conflict`, `slot_blocked`, `slot_adjusted`, `entry_removed` |

- Unique partial index `one_pending_offer_per_slot (slot_id) where status = 'pending'` (WL-BR-07).
- Unique partial index `one_pending_offer_per_entry (waitlist_entry_id) where status = 'pending'` — một mục chờ không giữ hai đề xuất cùng lúc (WL-BR-16, FR-008a, US-08, AC-06.3).
- Unique index `one_offer_per_entry_slot (waitlist_entry_id, slot_id)` — không đề xuất lại đúng slot (WL-BR-04).
- Index `(status, expires_at)` cho vòng quét hết hạn.

### `slot_release_events`

| Cột | Kiểu | Ràng buộc |
| --- | --- | --- |
| id | serial | PK |
| slot_id | integer | FK slots, not null |
| reason | varchar(30) | CHECK in ('cancelled','reopened','created','offer_closed') |
| created_at | timestamptz | not null default now() |
| processed_at | timestamptz | null |

- Index partial `(created_at) where processed_at is null`.
- offerEngine lấy sự kiện chưa xử lý theo `created_at, id` tăng dần (FR-003a, Q8).

### `notifications`

| Cột | Kiểu | Ràng buộc |
| --- | --- | --- |
| id | serial | PK |
| recipient_user_id | integer | FK users, null |
| recipient_role | varchar(20) | null — 'staff' cho thông báo chung của nhân viên |
| type | varchar(40) | not null — `offer_created`, `offer_accepted`, `offer_cancelled`, `offer_expired`, `slot_filled`, `slot_unfilled` |
| message | varchar(300) | not null |
| offer_id | integer | FK appointment_offers, null |
| created_at | timestamptz | not null default now() |

- CHECK: đúng một trong `recipient_user_id`, `recipient_role` khác null.

### Cấu hình (không dùng bảng)

Biến môi trường `OFFER_TTL_MINUTES` (mặc định 15) và `OFFER_MIN_LEAD_MINUTES` (mặc định 30), đọc qua `src/config.js` (WL-BR-06, WL-BR-10, WL-BR-14).

## State Transitions

**WaitlistEntry**: `waiting → scheduled` (đề xuất được chấp nhận) · `waiting → removed` (Medical Staff gỡ).

**AppointmentOffer**: `pending → accepted` · `pending → declined` (từ chối hoặc trùng giờ khi chấp nhận) · `pending → expired` (quá `expires_at`) · `pending → cancelled` (slot bị chặn, slot bị đổi giờ, mục chờ bị gỡ). Các trạng thái khác là trạng thái cuối. Mọi chuyển trạng thái dùng `update … where status = 'pending'`.

**Slot**: `available → held` (tạo đề xuất) · `held → booked` (chấp nhận, hoặc staff chặn giờ) · `held → available` (nhân viên đổi giờ slot — ghi sự kiện `offer_closed` để xét lại; từ chối/hết hạn và không còn ứng viên; hoặc dưới thời gian tối thiểu) · `held → held` (chuyển sang người kế tiếp) · `booked → available` (hủy lịch, mở lại — hiện có).
