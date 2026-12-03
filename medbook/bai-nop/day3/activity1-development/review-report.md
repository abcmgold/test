# Bước 4 — Code Review Report

**Phạm vi review**: toàn bộ code feature waiting list (`offerService`, `waitlistService`, `slotService`, `offerEngine`, routes, repositories) + test. Ưu tiên rủi ro đồng thời và tuân thủ BR.

> **Truy vết**: R-01, R-02 chính là rủi ro TR-1, TR-2 đã nhận diện ở Bước 1 (`development-context.md` §6) và đã sửa ở Bước 2 (`coding-log.md`). Bước 4 review lại toàn bộ code (kể cả bản sửa), phân loại mức độ chính thức và xác nhận bản sửa đúng. R-03 ghi lại đề xuất sửa ban đầu của AI ở Bước 2 đã bị Human từ chối. R-04 … R-07 là phát hiện mới của Bước 4.

## 1. Issues

| ID | Vị trí | Mức | Vấn đề | Tác động | Đề xuất |
| --- | --- | --- | --- | --- | --- |
| R-01 | `waitlistService.removeEntry` (bản gốc dòng 89) | **Critical** | `findPendingByEntry` đọc ngoài giao dịch, không khóa. Offer Engine có thể tạo đề xuất cho mục giữa lúc đọc và lúc khóa | Mục `removed` vẫn có đề xuất `pending`, slot `held` cho người đã bị gỡ tới khi hết hạn; người kế tiếp không được mời | Đọc lại trong giao dịch sau khi khóa mục chờ; lệch thì rollback và làm lại |
| R-02 | `offerService.accept` | **Major** | Không kiểm tra `waitlist_entries.status`; `updateStatus(waiting→scheduled)` trả null nhưng không bị kiểm tra | Kết hợp R-01: tạo lịch hẹn cho bệnh nhân đã bị gỡ khỏi danh sách chờ | Khóa và kiểm tra mục chờ; không `waiting` → hủy đề xuất, mời người kế tiếp, 409 |
| R-03 | AI đề xuất sửa R-01 bằng cách khóa mục chờ trước slot | Major (đề xuất sai) | Đảo thứ tự khóa | Deadlock với `accept` (slot → offer → entry) | **Từ chối** — giữ thứ tự chuẩn, dùng vòng làm lại |
| R-04 | `slotService.updateSlot` → `countActiveBySlot(slotId)` | Minor | Đếm lịch hẹn qua pool, ngoài giao dịch | Thấp: slot đã bị khóa `FOR UPDATE` nên mọi luồng đặt lịch đều chờ | Truyền `client`; pre-existing, để sau |
| R-05 | `offerToNextOrRelease` | Minor | Mỗi slot mới tạo mà danh sách chờ trống đều sinh thông báo `slot_unfilled` cho staff | Nhiễu thông báo khi staff tạo hàng loạt slot | Giữ — FR-014 yêu cầu; ghi nhận cho UX sau |
| R-06 | `config.js` | Minor | Không kiểm tra `OFFER_TTL_MINUTES < OFFER_MIN_LEAD_MINUTES` | Nếu cấu hình sai, bệnh nhân có thể chấp nhận sau giờ bắt đầu khám | Ghi vào Known Issues; thêm cảnh báo khi khởi động (sau) |
| R-07 | `offerService.accept` | Minor | `type` không hợp lệ được chuẩn hóa thành `in_person` thay vì 400 | Không đáng kể | Từ chối — nhất quán với `appointmentService.bookAppointment` hiện có |

**Kiểm tra bảo mật**: mọi route mới có `demoAuth` + `requireRole`; kiểm tra quyền sở hữu đề xuất ở service (`loadOwnedOffer`, 403); SQL tham số hóa toàn bộ; lỗi 23505 được bọc, không lộ tên chỉ mục. Không phát hiện vấn đề.

## 2. Human Decision

| ID | Quyết định | Lý do |
| --- | --- | --- |
| R-01 | ✅ Chấp nhận, sửa | Vi phạm FR-002/WL-BR-16 |
| R-02 | ✅ Chấp nhận, sửa | Phòng thủ nhiều lớp; rẻ, xác định được bằng test |
| R-03 | ❌ Từ chối cách sửa của AI | Gây deadlock; Human chọn vòng làm lại |
| R-04 | ⏸ Hoãn | Pre-existing, rủi ro thấp, ngoài phạm vi CT-08 |
| R-05 | ❌ Không sửa | Đúng spec |
| R-06 | ⏸ Ghi nhận Known Issue | Cấu hình mặc định (15 < 30) an toàn |
| R-07 | ❌ Không sửa | Nhất quán với hệ thống cũ |

## 3. Issues đã xử lý (sửa ở Bước 2, Bước 4 xác nhận)

- R-01: `removeEntryOnce` + vòng làm lại (`src/services/waitlistService.js`), `findPendingByEntry(entryId, client)`.
- R-02: kiểm tra mục chờ trong `accept` (`src/services/offerService.js`).

## 4. Kết quả chạy lại

```text
ℹ tests 55  ℹ pass 55  ℹ fail 0
eslint: 0 lỗi
```

Không có regression: 14 test cũ (`api.test.js`) và 39 test waitlist cũ vẫn xanh.

## 5. Rủi ro còn lại

- R-04, R-06 (Minor), nhánh 409 sau 3 lần làm lại chưa có test xác định.
