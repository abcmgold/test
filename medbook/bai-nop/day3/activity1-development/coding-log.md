# Bước 2 — Coding Log (CT-08)

## Coding task đã thực hiện

CT-08 — Gỡ mục chờ an toàn khi chạy đồng thời với Offer Engine, và chặn chấp nhận đề xuất của mục đã gỡ.

## Tóm tắt trước khi code (AI → Human duyệt)

- **Thay đổi**: `waitlistService.removeEntry`, `offerService.accept`, `offerRepository.findPendingByEntry`.
- **Tái sử dụng**: `waitlistRepository.findForUpdate/updateStatus`, `offerToNextOrRelease`, `slotEventRepository.insert`.
- **BR hiện thực**: WL-BR-07, WL-BR-09, WL-BR-16, FR-002, BR-03.
- **Giả định**: A-1, A-2 (development-context.md §7) — đã được xác nhận.

## Các file đã thay đổi

| File | Thay đổi |
| --- | --- |
| `src/repositories/offerRepository.js` | `findPendingByEntry(entryId, client?)` — đọc được trong giao dịch |
| `src/services/waitlistService.js` | Tách `removeEntryOnce`; sau khi khóa mục chờ, **đọc lại** đề xuất pending bằng `client`. Nếu khác slot đã khóa → rollback và làm lại (tối đa 3 lần, quá thì 409 "Mục chờ đang được xử lý, vui lòng thử lại"). Giữ nguyên thứ tự khóa slot → mục chờ → đề xuất, tránh deadlock (TR-3) |
| `src/services/offerService.js` | `accept`: khóa mục chờ sau slot → offer; mục không `waiting` → offer `cancelled` (`entry_removed`), `offerToNextOrRelease` trong cùng giao dịch, commit rồi trả 409 "Đề xuất đã được xử lý" |
| `tests/waitlist.test.js` | +2 test hồi quy cho TR-1, TR-2 (đặt mã R-01, R-02 — cùng mã với `review-report.md`) |

## Quyết định của Human trong khi code

| Đề xuất của AI | Quyết định | Lý do |
| --- | --- | --- |
| Sửa TR-1 bằng cách khóa mục chờ **trước** slot | ❌ Từ chối | Đảo thứ tự khóa → deadlock với `accept` (slot → đề xuất → mục chờ) — TR-3. Human chọn đọc lại trong giao dịch + vòng làm lại (ghi nhận là R-03 ở `review-report.md`) |
| Thêm kiểm tra mục chờ trong `accept` (TR-2) | ✅ Chấp nhận | Phòng thủ lớp hai, kiểm chứng được bằng test xác định |

## Business Rules đã hiện thực

| BR | Bằng chứng |
| --- | --- |
| WL-BR-16 / FR-002 — mục đã gỡ không giữ đề xuất pending | `removeEntryOnce` đọc lại trong giao dịch; test R-01 |
| BR-03 — không tạo lịch cho mục đã gỡ | `accept` kiểm tra `entry.status`; test R-02 |
| WL-BR-09 — mời người kế tiếp | `offerToNextOrRelease` trong nhánh `entryClosed`; test R-02 |
| WL-BR-07 — slot không treo | Slot giữ `held` cho người kế tiếp hoặc về `available` |

## Giả định

- Vòng làm lại tối đa 3 lần là đủ: mỗi vòng chỉ lệch khi engine vừa commit một đề xuất mới cho đúng mục này — hiếm.
- Không thay đổi API contract (`contracts/api.md`), không migration mới.

## Nội dung còn lại (ngoài phạm vi CT-08)

- `PATCH /api/waitlist/:id` (US-10, Should), `GET /api/my-waitlist` (US-03, Could).
- Đổi lịch bởi nhân viên (Q23) và thông báo cho bác sĩ (Q24, WL-BR-12 vế 2) — spec để ngoài MVP.
- `slotService.updateSlot` gọi `countActiveBySlot` ngoài giao dịch (R-04, pre-existing).

## Human Review

- [x] Task hiện thực đầy đủ; tái sử dụng đúng `offerToNextOrRelease`.
- [x] Không thay đổi ngoài Development Context.
- [x] Sẵn sàng Unit Testing.
