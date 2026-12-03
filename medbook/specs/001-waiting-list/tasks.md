---
description: "Task list — Dynamic Appointment Rescheduling & Waiting List Management (phạm vi Must)"
---

# Tasks: Dynamic Appointment Rescheduling & Waiting List Management

**Input**: `specs/001-waiting-list/` — plan.md, spec.md (Approved 2026-12-01), data-model.md, contracts/api.md, research.md, quickstart.md
**Constitution**: `.specify/memory/constitution.md` (I–VIII)

**Phạm vi (nhóm chốt 2026-12-01)**: chỉ các User Story **Must** trong `bai-nop/day2/ban-code/activity1/PrioritizedBacklog.md`:
US-01, US-02, US-05, US-06, US-07, US-08, US-09. Gỡ mục chờ được làm vì spec FR-002 là MUST.

**Không sinh task cho**: `PATCH /api/waitlist/:id` (US-10, Should) · `GET /api/my-waitlist` (US-03, Could — spec User Story 8) ·
spec User Story 7 (Admin, Won't) · đổi lịch (Q23) · thông báo bác sĩ (Q24) · kiểm tra trùng giờ ở luồng đặt lịch thường (Q27).

**Tests**: BẮT BUỘC — Constitution VIII: mỗi AC có ít nhất một ca kiểm thử; luồng chạm chỉ mục duy nhất có kiểm thử đồng thời.
Test tích hợp HTTP + PostgreSQL thật trong `tests/waitlist.test.js`, theo mẫu `tests/api.test.js`
(`migrateAndSeed({ reset: true })` trước mỗi test, header `X-Demo-User-Id`). Test gọi `offerEngine.tick()` trực tiếp, không chờ timer.

## Format: `[ID] [P?] [Story] Mô tả`

- **[P]**: chạy song song được (file khác nhau, không phụ thuộc task chưa xong)
- **[Story]**: User Story trong spec.md

## Ánh xạ User Story (spec.md ↔ Backlog)

| spec.md | Backlog | Nội dung | Ghi chú phạm vi |
| --- | --- | --- | --- |
| US1 (P1) | US-05 | Staff đưa bệnh nhân vào danh sách chờ | Must |
| US2 (P1) | US-06, US-01 | Tự chọn ứng viên, tạo đề xuất, thông báo | Must |
| US3 (P1) | US-02 | Patient chấp nhận / từ chối | Must |
| US4 (P2) | US-07 | Hết hạn → người kế tiếp | Must |
| US5 (P2) | US-09 (+ FR-002) | Staff xem danh sách chờ, đề xuất; gỡ mục chờ | Must, **không** sửa mức ưu tiên |
| US6 (P2) | US-08 | Xung đột lịch, đồng thời | Must |
| US7, US8 | US-12, US-03 | Admin, Patient xem danh sách chờ | Không làm |

---

## Phase 1: Setup

**Purpose**: Cấu hình và khung thư mục — không đổi hành vi hiện có.

- [X] T001 Tạo `src/config.js` đọc `OFFER_TTL_MINUTES` (mặc định 15), `OFFER_MIN_LEAD_MINUTES` (mặc định 30), `OFFER_ENGINE_INTERVAL_MS` (mặc định 10000) từ biến môi trường; export đối tượng đọc lại giá trị mỗi lần gọi (getter) để test AC-07.3 đổi được TTL lúc chạy (WL-BR-06, WL-BR-10, WL-BR-14)
- [X] T002 [P] Thêm 3 biến trên vào `.env.example` kèm chú thích tiếng Việt
- [X] T003 [P] Tạo thư mục `src/workers/` (file rỗng `offerEngine.js` export `{ tick, start, stop }` tạm thời ném lỗi "chưa hiện thực")

---

## Phase 2: Foundational (chặn mọi User Story)

**Purpose**: Schema, repository nền, outbox sự kiện, thông báo, khung test. **Phải xong trước Phase 3.**

### Schema & seed

- [X] T004 Sửa `src/db/migrate.js`: mở rộng CHECK `slots.status` thành `('available','booked','held')` (drop + add constraint, chạy lại được nhiều lần) — data-model.md §Thay đổi trên bảng hiện có
- [X] T005 Sửa `src/db/migrate.js`: tạo bảng `waitlist_entries` (cột, CHECK `priority in (1,2,3)`, CHECK `status in ('waiting','scheduled','removed')`), unique partial index `one_waiting_entry_per_patient_spec`, index `(specialization_id, status, priority desc, created_at, id)` — data-model.md
- [X] T006 Sửa `src/db/migrate.js`: tạo bảng `appointment_offers`, các index `one_pending_offer_per_slot`, `one_pending_offer_per_entry`, `one_offer_per_entry_slot`, `(status, expires_at)` — data-model.md
- [X] T007 Sửa `src/db/migrate.js`: tạo bảng `slot_release_events` (CHECK reason) và partial index `(created_at) where processed_at is null`; bảng `notifications` với CHECK "đúng một trong `recipient_user_id`, `recipient_role`" — data-model.md
- [X] T008 Sửa `src/db/seed.js`: khi `reset: true` xóa dữ liệu 4 bảng mới theo thứ tự khóa ngoại (notifications → appointment_offers → slot_release_events → waitlist_entries) trước khi xóa bảng cũ; thêm 2–3 mục chờ mẫu (chỉ insert nếu chưa có). Chạy `npm test` để chắc 14 test cũ vẫn xanh (Constitution I)

### Repository nền (SQL tham số hóa — Constitution IV)

- [X] T009 [P] Tạo `src/repositories/slotEventRepository.js`: `insert(client, { slotId, reason })`, `claimNextUnprocessed(client)` (`order by created_at, id limit 1 for update skip locked`), `markProcessed(client, id)`
- [X] T010 [P] Tạo `src/repositories/notificationRepository.js`: `insertForUser(client, { userId, type, message, offerId })`, `insertForRole(client, { role, type, message, offerId })`, `listForUser({ userId, role, since })` (thông báo của chính user + của vai trò nếu là staff)
- [X] T011 [P] Tạo `src/repositories/waitlistRepository.js`: `create(client, …)`, `findById`, `findForUpdate(client, id)`, `listOrdered({ specializationId, status })` (order `priority desc, created_at, id`, join patients/specializations/doctors), `updateStatus(client, id, from, to)` có điều kiện trạng thái nguồn, `findUserIdByPatientId(client, patientId)`
- [X] T012 [P] Tạo `src/repositories/offerRepository.js`: `create(client, …)`, `findForUpdate(client, id)`, `findPendingBySlot(client, slotId)`, `findPendingByEntry(client, entryId)`, `transition(client, id, toStatus, { reason, appointmentId })` dạng `update … where id=$1 and status='pending' returning *`, `listExpiredPending(client)` với `for update skip locked`, `listForPatient(patientId)`, `listForStaff({ status })`
- [X] T013 Sửa `src/repositories/slotRepository.js`: `findForUpdate` trả thêm `date`, `start_time`, `end_time`, `doctor_id`, `specialization_id`; thêm `setStatus(client, id, from, to)` có điều kiện; thêm `updateSlotTx(client, { id, startTime, endTime, status })` dùng client giao dịch
- [X] T014 Sửa `src/repositories/appointmentRepository.js`: thêm `countOverlappingActive(client, { patientId, date, startTime, endTime, excludeSlotId })` (lịch booked/confirmed trùng giờ cùng ngày)

### Outbox & thông báo dùng chung

- [X] T015 Tạo `src/services/notificationService.js`: `listMyNotifications({ user, since })` — chỉ đọc qua `notificationRepository.listForUser` (Patient chỉ thấy của mình — WL-BR-13)
- [X] T016 Tạo `src/routes/notifications.routes.js`: `GET /api/notifications?since=` (patient, staff), gọi `notificationService`; đăng ký route trong `server.js`
- [X] T017 Sửa `src/services/appointmentService.js` `cancelAppointment`: trong cùng giao dịch, sau khi slot về `available`, gọi `slotEventRepository.insert(client, { slotId, reason: 'cancelled' })` (WL-BR-02) — không đổi response
- [X] T018 Sửa `src/services/slotService.js` `createSlot`: ghi sự kiện `created` trong cùng giao dịch (R9) — không đổi response
- [X] T019 Sửa `src/services/slotService.js` `updateSlot`: chuyển sang giao dịch có `findForUpdate` (Constitution V); khi `booked → available` (mở lại) ghi sự kiện `reopened`. Phần slot `held` làm ở T050–T052
- [X] T020 Tạo khung `tests/waitlist.test.js` theo mẫu `tests/api.test.js`: helper `request`, `headers`, `tick()` (gọi `offerEngine.tick()`), helper tạo mục chờ và tạo slot tương lai, helper đặt `expires_at` về quá khứ bằng SQL tham số hóa

**Checkpoint**: `npm run db:migrate && npm test` — 14 test cũ xanh; bảng mới tồn tại.

---

## Phase 3: User Story 1 — Staff đưa bệnh nhân vào danh sách chờ (P1, US-05) 🎯 MVP

**Goal**: Có danh sách chờ trên hệ thống, đúng chuyên khoa, bác sĩ, mức ưu tiên.
**Independent Test**: Staff `POST /api/waitlist` → thấy mục trong `GET /api/waitlist` đúng chuyên khoa, bác sĩ, mức, thời điểm đăng ký.

### Tests

- [X] T021 [P] [US1] Test AC-05.1 (tạo mục `waiting`, có `createdAt`, `createdBy`) và AC-05.2 (lưu `doctorId`) trong `tests/waitlist.test.js`
- [X] T022 [P] [US1] Test AC-05.3 (409 trùng mục chờ cùng chuyên khoa), AC-05.4 (400 bác sĩ khác chuyên khoa / priority sai), AC-05.5 (403 Patient) trong `tests/waitlist.test.js`

### Implementation

- [X] T023 [US1] Tạo `src/services/waitlistService.js` `addEntry({ patientId, specializationId, doctorId, priority, note, user })`: validate priority `urgent|high|normal` → 3/2/1; kiểm tra bệnh nhân, chuyên khoa, bác sĩ tồn tại (404); bác sĩ thuộc chuyên khoa (400); bắt lỗi unique `one_waiting_entry_per_patient_spec` → 409 tiếng Việt (WL-BR-01)
- [X] T024 [US1] Tạo `src/routes/waitlist.routes.js` với `POST /api/waitlist` (`requireRole('staff')`), trả 201 `{ data }`; đăng ký trong `server.js`
- [X] T025 [US1] Sửa `public/js/views/staff.js` + `public/js/api.js`: tab "Danh sách chờ" có form thêm bệnh nhân (bệnh nhân, chuyên khoa, bác sĩ tùy chọn, mức ưu tiên, ghi chú)

**Checkpoint**: US1 chạy độc lập; T021–T022 xanh.

---

## Phase 4: User Story 2 — Tự chọn ứng viên và gửi đề xuất (P1, US-06 + US-01)

**Goal**: Slot được giải phóng → đúng một đề xuất cho đúng bệnh nhân, slot `held`, có thông báo.
**Independent Test**: Hủy một lịch hẹn, gọi `tick()` → một offer `pending` cho bệnh nhân đứng đầu; slot không còn trong `GET /api/slots/available`.

### Tests

- [X] T026 [P] [US2] Test AC-06.1 (offer cho bệnh nhân Khẩn cấp, hạn 15 phút, slot `held`, không còn trong `/slots/available`) và AC-06.2 (cùng mức → đăng ký trước; kích hoạt bằng staff mở lại slot) trong `tests/waitlist.test.js`
- [X] T027 [P] [US2] Test AC-06.3 (hai slot cùng giờ → một bệnh nhân chỉ giữ một offer), AC-06.4 (bỏ qua người có lịch trùng giờ), AC-06.6 (bác sĩ chỉ định khác → không xét; không ứng viên → `slot_unfilled` cho staff) trong `tests/waitlist.test.js`
- [X] T028 [P] [US2] Test AC-06.5 (slot bắt đầu sau 20 phút → không offer, slot `available`) và quickstart #22 (FR-003a: xử lý sự kiện theo thứ tự phát sinh) trong `tests/waitlist.test.js`
- [X] T029 [P] [US2] Test AC-01.1 (Patient thấy thông báo nêu bác sĩ, ngày giờ, hạn), AC-01.3 (Patient khác không thấy), AC-01.4 (lỗi ghi thông báo → rollback: không offer, slot không `held`, sự kiện chưa `processed`) trong `tests/waitlist.test.js`
- [X] T030 [P] [US2] Test AC-08.5 (đang giữ offer 09:00 → bị bỏ qua cho slot 09:00 chuyên khoa khác) và quickstart #19 (mục chờ đang có offer pending không được xét cho slot khác) trong `tests/waitlist.test.js`
- [X] T031 [US2] Test đồng thời quickstart #18: hai `tick()` song song trên cùng sự kiện → đúng một offer pending cho slot (Constitution VIII) trong `tests/waitlist.test.js`

### Implementation

- [X] T032 [US2] Tạo `src/services/offerService.js` `findCandidate(client, slot)`: mục `waiting` đúng chuyên khoa, đúng bác sĩ nếu chỉ định (WL-BR-03); loại mục đang có offer pending (WL-BR-16), mục đã có offer cho slot này (WL-BR-04), bệnh nhân có lịch hoặc offer pending trùng giờ (WL-BR-04, BR-02); thứ tự `priority desc, created_at, id` (WL-BR-05). Mục chờ ở chuyên khoa khác của cùng bệnh nhân xét độc lập (FR-008b)
- [X] T033 [US2] `offerService.offerToNextOrRelease(client, slot)` — hàm nội bộ dùng chung, chạy trong giao dịch của bên gọi, slot đã bị khóa: nếu `start - now < OFFER_MIN_LEAD_MINUTES` → slot `available`, không offer (WL-BR-10); không ứng viên → slot `available`, thông báo staff `slot_unfilled` (WL-BR-10, FR-014); có ứng viên → tạo offer `expires_at = now + OFFER_TTL_MINUTES`, slot `held` (`available → held` hoặc giữ `held → held`), thông báo Patient `offer_created` (bác sĩ, ngày giờ, hạn). Sau đó `offerService.processReleasedSlot(client, event)`: khóa slot; bỏ qua nếu slot không còn `available`; gọi `offerToNextOrRelease`; đánh dấu sự kiện `processed` — **tất cả trong một giao dịch** (AC-01.4)
- [X] T034 [US2] Hiện thực `src/workers/offerEngine.js` `tick()`: lặp `claimNextUnprocessed` (skip locked) → `offerService.processReleasedSlot`, mỗi sự kiện một giao dịch; lỗi một sự kiện thì log và để lần quét sau thử lại. `start()` dùng `setInterval(OFFER_ENGINE_INTERVAL_MS)`, `stop()` xóa timer
- [X] T035 [US2] Sửa `server.js`: gọi `offerEngine.start()` trong `start()` sau migrate/seed; export `offerEngine` cho test; **không** khởi động timer khi `require` từ test
- [X] T036 [US2] Sửa `public/js/views/patient.js` + `public/js/api.js`: khu vực "Thông báo" polling `GET /api/notifications?since=` mỗi 30 giây

**Checkpoint**: US1 + US2 chạy; slot giải phóng tạo đúng một offer.

---

## Phase 5: User Story 3 — Patient phản hồi đề xuất (P1, US-02)

**Goal**: Patient chấp nhận → lịch hẹn `booked`; từ chối → người kế tiếp.
**Independent Test**: Có sẵn offer cho Bình; `POST /api/offers/:id/accept` → appointment `booked`, slot `booked`, entry `scheduled`.

### Tests

- [X] T037 [P] [US3] Test AC-02.1 (accept → appointment `booked`, slot `booked`, offer `accepted`, entry `scheduled`, thông báo Patient + staff `slot_filled`) và AC-02.2 (decline → offer `declined`, Bình vẫn `waiting`, offer mới cho An; Bình không bao giờ được offer lại slot đó) trong `tests/waitlist.test.js`
- [X] T038 [P] [US3] Test AC-02.3 (403 accept offer của người khác; **403 decline offer của người khác**, offer giữ nguyên `pending` — Constitution: mọi kiểm tra quyền sở hữu có test), AC-02.4 (409 "Đề xuất đã hết hạn"), AC-02.5 (staff chặn slot rồi accept → 409 "Khung giờ không còn khả dụng"), AC-02.6 (lịch trùng giờ phát sinh → 409, offer `declined`, offer mới cho An) trong `tests/waitlist.test.js`

### Implementation

- [X] T039 [US3] `offerService.accept({ offerId, user, type })`: giao dịch, khóa theo thứ tự slot → offer (Constitution V); kiểm tra sở hữu ở service (403, WL-BR-13); offer không `pending` → 409 "Đề xuất đã được xử lý"; quá `expires_at` → 409 "Đề xuất đã hết hạn"; slot không `held` → 409 "Khung giờ không còn khả dụng"; trùng giờ → offer `declined` (reason `conflict`) và gọi `offerToNextOrRelease` **trong cùng giao dịch** (slot `held → held` cho người kế tiếp, hoặc `held → available` nếu không còn ai — StateTransition, InteractionFlow E4), commit rồi trả 409 "Bạn đã có lịch trùng giờ"; thành công → tạo appointment `booked` (WL-BR-08), slot `held → booked`, offer `accepted`, **chỉ** entry của offer này `waiting → scheduled` (FR-010a), thông báo Patient + staff
- [X] T040 [US3] `offerService.decline({ offerId, user })`: giao dịch, khóa slot → offer; kiểm tra sở hữu (403); offer `pending → declined`; gọi `offerToNextOrRelease` **trong cùng giao dịch** — slot không lúc nào ở `available` khi còn người kế tiếp (WL-BR-07, WL-BR-09, InteractionFlow A2)
- [X] T041 [US3] Tạo `src/routes/offers.routes.js`: `GET /api/my-offers` (patient, pending trước, mới nhất trước), `POST /api/offers/:id/accept`, `POST /api/offers/:id/decline` (patient); đăng ký trong `server.js`
- [X] T042 [US3] Sửa `public/js/views/patient.js` + `public/js/api.js`: mục "Đề xuất của tôi" — bác sĩ, ngày giờ, thời gian còn lại, nút Chấp nhận / Từ chối (tối đa 2 thao tác — SC-006)

**Checkpoint**: Luồng chính end-to-end: hủy lịch → offer → accept → lịch hẹn mới.

---

## Phase 6: User Story 4 — Hết hạn chuyển người kế tiếp (P2, US-07)

**Goal**: Offer quá hạn tự `expired` trong ≤ 60 giây và mời người kế tiếp.
**Independent Test**: Đặt `expires_at` về quá khứ, `tick()` → offer `expired`, offer mới cho người kế tiếp.

### Tests

- [X] T043 [P] [US4] Test AC-07.1 (hết hạn → offer mới cho An), AC-07.2 (mọi ứng viên từ chối/hết hạn → slot `available`, thông báo staff `slot_unfilled`) trong `tests/waitlist.test.js`
- [X] T044 [P] [US4] Test AC-07.3 (đổi TTL 15 → 10 sau khi tạo offer: offer cũ giữ hạn cũ, offer mới hạn 10 phút) và AC-07.4 (hết hạn khi còn 25 phút → không offer mới, slot `available`) trong `tests/waitlist.test.js`
- [X] T045 [US4] Test đồng thời AC-07.5: accept và `tick()` hết hạn chạy song song → đúng một kết quả, ≤ 1 appointment hoạt động trên slot trong `tests/waitlist.test.js`

### Implementation

- [X] T046 [US4] `offerService.expireDueOffers(client)`: lấy offer `pending` có `expires_at <= now()` (skip locked), khóa slot → offer theo thứ tự chuẩn, `pending → expired` có điều kiện, thông báo Patient `offer_expired`, gọi `offerToNextOrRelease` **trong cùng giao dịch** (InteractionFlow E1); mỗi offer một giao dịch
- [X] T047 [US4] Sửa `src/workers/offerEngine.js` `tick()`: gọi `expireDueOffers` **trước** khi xử lý sự kiện giải phóng slot

**Checkpoint**: Không còn offer treo; AC-07.x xanh.

---

## Phase 7: User Story 6 — Xung đột lịch (P2, US-08)

**Goal**: Một slot không bao giờ có quá một bệnh nhân; slot `held` được bảo vệ khi staff thao tác.
**Independent Test**: Gửi đồng thời thao tác cạnh tranh trên cùng slot/offer → chỉ một thao tác có hiệu lực.

> Đặt trước US5 vì sửa `PUT /api/slots/:id` (đường dẫn hiện có) và chỉ phụ thuộc US2–US3.

### Tests

- [X] T048 [P] [US6] Test AC-08.1 (đặt lịch trực tiếp slot `held` → 409, không tạo appointment), AC-08.2 (accept hai lần đồng thời → một appointment, request còn lại 409 "Đề xuất đã được xử lý") trong `tests/waitlist.test.js`
- [X] T049 [P] [US6] Test AC-08.3 (giữ offer Tim mạch 09:00 và Da liễu 14:00, accept cả hai → hai appointment, hai entry `scheduled`) và AC-08.4 (accept Tim mạch → entry Da liễu vẫn `waiting`) trong `tests/waitlist.test.js`
- [X] T050 [P] [US6] Test AC-06.7 (mở lại slot `held` → 409 "Khung giờ đang giữ cho đề xuất", offer giữ nguyên), AC-02.5 / AC-01.2 (chặn slot `held` → offer `cancelled` reason `slot_blocked`, Patient có thông báo), AC-06.8 (đổi giờ slot `held` → offer `cancelled` reason `slot_adjusted`, slot `available`, có sự kiện; `tick()` tạo offer mới) trong `tests/waitlist.test.js`

### Implementation

- [X] T051 [US6] Sửa `src/services/slotService.js` `updateSlot` (đã có giao dịch từ T019): slot `held` + yêu cầu mở lại → 409 "Khung giờ đang giữ cho đề xuất"; slot `held` + đánh dấu bận → offer `pending → cancelled` (`slot_blocked`), slot `booked`, thông báo Patient `offer_cancelled` (WL-BR-11)
- [X] T052 [US6] Sửa `src/services/slotService.js` `updateSlot`: slot `held` + đổi `startTime`/`endTime` → offer `cancelled` (`slot_adjusted`), thông báo Patient, slot `held → available`, ghi sự kiện `offer_closed` (R12, WL-BR-11). `slotService` chỉ gọi repository, không gọi `offerService` (Constitution III)
- [X] T053 [US6] Kiểm tra `appointmentService.bookAppointment` trả 409 "Khung giờ đã được đặt" cho slot `held` (hành vi hiện có cho mọi slot khác `available`); chỉ sửa nếu test T048 đỏ

**Checkpoint**: Mọi test đồng thời xanh; SC-004 (0 slot có hai bệnh nhân).

---

## Phase 8: User Story 5 — Staff theo dõi danh sách chờ, gỡ mục chờ (P2, US-09 + FR-002)

**Goal**: Staff thấy thứ tự xét, trạng thái đề xuất; gỡ được mục chờ.
**Independent Test**: Có danh sách chờ và một offer đang chạy → staff thấy đúng thứ tự, trạng thái; gỡ một mục → mục không còn được xét.

> Không làm `PATCH /api/waitlist/:id` (sửa mức ưu tiên — US-10, Should).

### Tests

- [X] T054 [P] [US5] Test AC-09.1 (thứ tự Bình → Chi → An, có mức và thời gian đăng ký), AC-09.2 (`GET /api/offers?status=expired` chỉ trả offer hết hạn kèm bệnh nhân, slot), AC-09.3 (403 Patient) trong `tests/waitlist.test.js`
- [X] T055 [P] [US5] Test gỡ mục chờ (spec US5 kịch bản 3): gỡ An khi đang có offer → offer `cancelled` (`entry_removed`), slot nhả + sự kiện; `tick()` mời người kế tiếp; gỡ mục không ở `waiting` → 409 trong `tests/waitlist.test.js`

### Implementation

- [X] T056 [US5] `waitlistService.listEntries({ specializationId, status })` (thứ tự xét, kèm `priority`, `note`, `createdAt`) và `removeEntry({ id, user })`: giao dịch; entry `waiting → removed` có điều kiện (409 nếu không); nếu có offer pending → khóa slot → offer `cancelled` (`entry_removed`), slot `held → available`, ghi sự kiện `offer_closed` (FR-002)
- [X] T057 [US5] Thêm vào `src/routes/waitlist.routes.js`: `GET /api/waitlist?specializationId=&status=`, `POST /api/waitlist/:id/remove` (staff)
- [X] T058 [US5] Thêm vào `src/routes/offers.routes.js`: `GET /api/offers?status=` (staff) — service `offerService.listForStaff`
- [X] T059 [US5] Sửa `public/js/views/staff.js` + `public/js/api.js`: bảng danh sách chờ theo thứ tự xét (mức, thời gian đăng ký, nút Gỡ); bảng đề xuất lọc theo trạng thái; slot `held` hiển thị "Đang giữ cho đề xuất" kèm bệnh nhân, hạn phản hồi (spec US5 kịch bản 2); khu vực "Thông báo" cho staff polling `GET /api/notifications?since=` mỗi 30 giây — hiển thị `slot_filled`, `slot_unfilled` (FR-014, FR-016)

**Checkpoint**: Toàn bộ phạm vi Must hoàn thành.

---

## Phase 9: Polish & Cross-Cutting

- [X] T060 Rà soát truy vết AC → test: mỗi AC trong `bai-nop/day2/ban-code/activity1/AcceptanceCriteria.md` thuộc phạm vi Must có ít nhất một test trỏ về (ghi mã AC trong tên test) — Constitution VIII
- [X] T061 [P] Bắt lỗi vi phạm chỉ mục duy nhất trong các service mới, trả thông báo tiếng Việt, không lộ tên bảng (SecurityReliabilityReview)
- [X] T062 [P] Cập nhật `README.md`: endpoint mới, biến môi trường, cách chạy `offerEngine`
- [X] T063 Chạy `npm test && npm run lint`: 14 test cũ + test waitlist đều xanh (Constitution I); chạy tay các kịch bản trong `quickstart.md`

---

## Dependencies & Execution Order

```text
Phase 1 Setup ──► Phase 2 Foundational ──► US1 ──► US2 ──► US3 ──► US4
                                                     │       │
                                                     │       └──► US6 (cần US2 + US3)
                                                     └──────────► US5 (cần US1, gỡ mục cần US2)
                                                                    └──► Phase 9 Polish
```

- **US1** chỉ cần Phase 2.
- **US2** cần US1 (có mục chờ để chọn).
- **US3, US4** cần US2 (có offer).
- **US6** cần US2 + US3 (slot `held`, accept).
- **US5**: phần xem cần US1; phần gỡ mục có offer cần US2.
- Trong mỗi story: test trước → service → route → giao diện.

## Parallel Opportunities

- Phase 1: T002, T003 song song.
- Phase 2: T009, T010, T011, T012 (4 repository mới) song song; T013, T014 sửa file khác nhau.
- Trong mỗi story: các task test có [P] viết song song (cùng file `tests/waitlist.test.js` nhưng là các khối `test(...)` độc lập — gộp khi commit).
- Sau khi US3 xong: US4 và US6 làm song song (US4 sửa `offerEngine.js` + `offerService.expireDueOffers`; US6 sửa `slotService.js`).

### Ví dụ song song — Phase 2

```text
T009 slotEventRepository.js   T010 notificationRepository.js
T011 waitlistRepository.js    T012 offerRepository.js
```

## Implementation Strategy

1. **MVP lõi**: Phase 1 → 2 → US1 → US2 → US3. Dừng, chạy quickstart #1, #2, #7, #8: hủy lịch → offer → accept.
2. **Tăng dần**: US4 (không treo slot) → US6 (an toàn đồng thời) → US5 (giám sát, gỡ mục chờ).
3. Sau mỗi story: `npm test` — 14 test cũ luôn xanh; nếu phát hiện tài liệu sai, dừng và sửa tài liệu trước (Constitution VII).
