# State Transition

## Appointment Offer

| Từ | Sang | Sự kiện | Rule |
| --- | --- | --- | --- |
| — | pending | Hệ thống chọn được bệnh nhân phù hợp cho slot | WL-BR-03, WL-BR-04, WL-BR-05 |
| pending | accepted | Bệnh nhân chấp nhận khi còn hạn, slot còn giữ, không trùng giờ | WL-BR-08 |
| pending | declined | Bệnh nhân từ chối, hoặc chấp nhận nhưng đã có lịch trùng giờ | WL-BR-09, BR-02 |
| pending | expired | Quá hạn phản hồi | WL-BR-06 |
| pending | cancelled | Nhân viên đánh dấu slot bận, đổi giờ slot, hoặc gỡ mục chờ | WL-BR-11 |

`accepted`, `declined`, `expired`, `cancelled` là trạng thái cuối. Mọi chuyển trạng thái chỉ thành công khi đề xuất đang `pending`.

## Waitlist Entry

| Từ | Sang | Sự kiện | Rule |
| --- | --- | --- | --- |
| — | waiting | Medical Staff đưa bệnh nhân vào danh sách chờ | WL-BR-01 |
| waiting | scheduled | Bệnh nhân chấp nhận đề xuất | WL-BR-08 |
| waiting | removed | Medical Staff gỡ khỏi danh sách chờ | US-10 |

## Slot

| Từ | Sang | Sự kiện | Rule |
| --- | --- | --- | --- |
| booked | available | Hủy lịch, nhân viên mở lại slot (hiện có) → phát SlotReleased | BR-08, WL-BR-02 |
| available | held | Tạo đề xuất | WL-BR-07 |
| held | held | Từ chối / hết hạn và có bệnh nhân kế tiếp | WL-BR-09 |
| held | booked | Bệnh nhân chấp nhận; hoặc nhân viên đánh dấu bận | WL-BR-08, WL-BR-11 |
| held | available | Hết bệnh nhân phù hợp; còn < 30 phút; mục chờ đang có đề xuất bị gỡ; hoặc nhân viên đổi giờ slot | WL-BR-10, WL-BR-11 |
| held | available (bởi nhân viên) | Không cho phép — 409 | WL-BR-07 |

## Slot Release Event

| Từ | Sang | Sự kiện |
| --- | --- | --- |
| — | chưa xử lý | Slot được giải phóng |
| chưa xử lý | đã xử lý | offerEngine xử lý xong (tạo được hoặc không tạo được đề xuất) |
