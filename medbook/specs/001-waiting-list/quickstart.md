# Quickstart: kiểm chứng Waiting List

```bash
docker compose up db -d
export DATABASE_URL="postgres://medbook:medbook@localhost:55432/medbook"
npm ci && npm run db:migrate && npm run db:seed
npm test && npm run lint      # 14 test cũ + test waitlist đều xanh
```

## Kịch bản kiểm thử (trỏ về AC)

| # | AC | Kịch bản | Kỳ vọng |
| --- | --- | --- | --- |
| 1 | AC-06.1 | Staff thêm Bình (urgent), An (high) vào Tim mạch; Linh hủy lịch S1; gọi `offerEngine.tick()` | Đúng một offer pending cho Bình; S1 `held`; `GET /slots/available` không có S1; Bình có notification |
| 2 | AC-06.2 | An, Chi cùng high; staff mở lại S1 | Offer cho An |
| 3 | AC-06.3 | S1, S2 cùng giờ được giải phóng | Bình chỉ giữ một offer |
| 4 | AC-06.4 | Bình có lịch trùng giờ | Offer cho An |
| 5 | AC-06.5 | S1 bắt đầu sau 20 phút | Không offer; S1 `available` |
| 6 | AC-06.6 | Không có ứng viên phù hợp | Không offer; notification `slot_unfilled` cho staff |
| 7 | AC-02.1 | Bình accept | Appointment `booked`; S1 `booked`; entry `scheduled` |
| 8 | AC-02.2 | Bình decline | Offer mới cho An; không bao giờ offer lại S1 cho Bình |
| 9 | AC-02.3 | An accept offer của Bình | 403 |
| 10 | AC-02.4 | Accept sau `expires_at` | 409 "Đề xuất đã hết hạn" |
| 11 | AC-02.5 | Staff chặn S1 rồi Bình accept | 409; offer `cancelled` |
| 12 | AC-02.6 | Bình đặt lịch trùng giờ rồi accept | 409; offer `declined`; offer mới cho An |
| 13 | AC-07.1 | Đặt `expires_at` về quá khứ; `tick()` | Offer `expired`; offer mới cho An |
| 14 | AC-07.2 | Mọi ứng viên từ chối/hết hạn | S1 `available`; notification staff |
| 15 | AC-07.3 | Đổi TTL 15 → 10 sau khi tạo offer | Offer cũ giữ hạn cũ; offer mới hạn 10 phút |
| 16 | AC-07.4 | Hết hạn khi còn 25 phút | Không offer mới; S1 `available` |
| 17 | AC-07.5 | Gửi đồng thời accept và `tick()` hết hạn | Đúng một kết quả; ≤ 1 appointment hoạt động trên S1 |
| 18 | Đồng thời | Hai `tick()` chạy song song trên cùng event | Đúng một offer pending cho S1 |
| 19 | US-08 | Mục chờ của Bình đang có offer pending cho S1; S2 (khác giờ, cùng chuyên khoa) được giải phóng | Không tạo offer S2 cho Bình; offer S2 cho người kế tiếp |
| 20 | Idempotency | Bình accept hai lần; accept offer đã `cancelled` | 409 "Đề xuất đã được xử lý"; 409 "Khung giờ không còn khả dụng"; chỉ một appointment |
| 21 | WL-BR-11 | Staff đổi giờ S1 khi Bình đang có offer pending | Offer `cancelled`; Bình có notification; S1 `available` và có sự kiện giải phóng slot; vòng quét sau tạo offer mới với giờ mới |
| 22 | FR-003a | S1 (09:00) được giải phóng trước S2 (14:00), cùng chuyên khoa; Bình ưu tiên cao nhất | Bình nhận offer S1; S2 được xét sau và đề xuất cho An (mục chờ của Bình đang có offer pending) |
