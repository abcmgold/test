# Bước 3 — Unit Test Report (CT-08)

**Framework**: `node:test` + `node:assert/strict`, chạy qua HTTP với PostgreSQL thật (theo mẫu `tests/api.test.js`; dự án không dùng mock CSDL — ADR-001, Constitution VIII).
**Lệnh**: `npm test` (`node --test --test-concurrency=1 tests/*.test.js`) — tại thời điểm Activity 1 chỉ có `tests/api.test.js` và `tests/waitlist.test.js`; `tests/qa-e2e.test.js` là sản phẩm của Activity 2.

## 1. Scenarios của CT-08

| ID | Scenario | BR / AC | Expected | Mock |
| --- | --- | --- | --- | --- |
| AC-09.1 | Staff xem danh sách chờ theo thứ tự xét | AC-09.1, WL-BR-05 | Thứ tự Bình → Chi → An, có mức, thời gian | Không |
| AC-09.2 | Lọc đề xuất `status=expired` | AC-09.2 | Chỉ offer hết hạn, kèm bệnh nhân, slot | Không |
| AC-09.3 | Patient gọi API staff | AC-09.3, WL-BR-13 | 403 | Không |
| FR-002 | Gỡ mục đang có offer → offer `cancelled/entry_removed`, slot `available`, tick mời người kế; gỡ lại → 409 | FR-002, WL-BR-09 | Như mô tả | Không |
| **R-01** (mới) | Gỡ mục chờ **song song** với `offerEngine.tick()`, lặp 5 vòng | WL-BR-16, FR-002 | Mục `removed`; 0 đề xuất pending cho mục đã gỡ | Không (đồng thời thật) |
| **R-02** (mới) | Mục đã `removed` nhưng offer còn pending → Patient accept | BR-03, WL-BR-09 | 409 "Đề xuất đã được xử lý"; 0 lịch hẹn; offer `cancelled/entry_removed`; slot `held` cho Chi | Trạng thái mục chờ đặt bằng SQL để mô phỏng hậu quả race |

## 2. Kết quả thực thi

```text
tests/api.test.js       14 test  (hồi quy chức năng cũ)
tests/waitlist.test.js  41 test  (39 cũ + R-01, R-02)
ℹ tests 55   ℹ pass 55   ℹ fail 0
npm run lint → 0 lỗi
```

Xác minh test bắt được lỗi: R-02 chạy trên code gốc sẽ nhận 200 và tạo 1 lịch hẹn (assert 409 thất bại), vì `accept` gốc không kiểm tra trạng thái mục chờ.

## 3. Bao phủ

- BR: WL-BR-05, 07, 09, 13, 16; BR-03; FR-002.
- AC: AC-09.1, 09.2, 09.3; spec US5 kịch bản 3.
- Toàn bộ AC phạm vi Must của feature (AC-01.x, 02.x, 05.x, 06.x, 07.x, 08.x, 09.x) vẫn có test trỏ về và xanh.

## 4. Chưa kiểm thử / khó kiểm thử

| Trường hợp | Lý do |
| --- | --- |
| Nhánh "quá 3 lần làm lại → 409" của `removeEntry` | Cần chèn đề xuất mới đúng lúc giữa hai lần đọc, 3 lần liên tiếp; không tái hiện xác định được nếu không thêm hook test vào code |
| R-01 không đảm bảo 100% rơi vào cửa sổ race | Test đồng thời mang tính xác suất; bổ sung bằng R-02 (kiểm chứng xác định lớp phòng thủ thứ hai) |
| UI nút Gỡ | Ngoài unit test; kiểm thủ công ở Activity 2 |

## 5. Giả định / hạn chế

- Test reset CSDL (`migrateAndSeed({ reset: true })`) — **không chạy trên CSDL có dữ liệu thật**.
- Test là integration-level (HTTP + DB) đúng chuẩn dự án; không có unit test thuần với mock.

## Human Review

- [x] Test kiểm hành vi qua API, không phụ thuộc chi tiết cài đặt (trừ R-02 dùng SQL để dựng tiền điều kiện).
- [x] BR quan trọng đã bao phủ. → Sẵn sàng Code Review.
