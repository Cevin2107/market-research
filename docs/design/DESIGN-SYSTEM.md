# Design system · Atlas sáng

Đây là bộ token chính thức cho bản thiết kế Atlas sáng trong giai đoạn 1–6; cần kiểm tra khi có nền WeMap thật. Không đổi tên logic của lớp khi đổi màu. Các panel là mặt phẳng đặc: không gradient, glass hoặc hiệu ứng trong mờ.

| Nhóm | Token / giá trị đề xuất | Cách dùng |
|---|---|---|
| Nền | page `#F3F6F8`, surface `#FFFFFF`, divider `#CBD5E1` | Panel trắng, một viền hoặc bóng nhẹ, không dùng cả hai quá đậm |
| Văn bản | primary navy `#14283F`, secondary `#475569` | Chữ thường 14–16 px, chi tiết tối thiểu 12–13 px, không dùng xám quá nhạt |
| Tương tác | accent/chọn teal `#087F8C`, focus `#1D4ED8`, error `#B42318`, warn nâu `#B45309` | Công tắc/pill có văn bản/icon độc lập với màu; viền focus 2 px |
| Địa giới | province `#173D5D`; wards `#64748B` | Viền thành phố đậm hơn; viền xã mảnh. Vùng đang chọn có halo/tương phản; không đổi màu dân số sang một giá trị khác |
| Dân số | `#DEEBF7`, `#C6DBEF`, `#9ECAE1`, `#4292C6`, `#084594`; thiếu `#CBD5E1` | Dải màu tịnh tiến; chú giải ghi đơn vị và khoảng; màu thiếu có nhãn riêng, có thể dùng hatch trong legend |
| Đường | chính `#425B76`; nhánh/ngõ `#74879B` | Dày hơn khi zoom lớn; chỉnh alpha để không che nhãn nền |
| Điểm | POI amber `#B45309` hình tròn; doanh nghiệp tím `#6D28D9` hình vuông | Cả hai loại điểm có halo sáng. Cụm ghi tổng số trong cụm. Màu không phải tín hiệu duy nhất |

- **Chữ:** Be Vietnam Pro, fallback Segoe UI, Arial, sans-serif, tiêu đề 20–24 px; tên khu vực 16–20 px; line-height khoảng 1.4–1.5. Dùng định dạng vi-VN và thêm đơn vị “người”, “người/km²”, “km²”.
- **Khoảng cách:** grid 4/8 px; lề panel 12–16 px; khoảng giữa các phần 16–24 px; bo 8–10 px cho panel/tooltip; giữ thứ tự hẹp trên mobile.
- **Bàn phím:** Tab theo thứ tự tiêu đề/tra cứu/lớp/map controls/chi tiết/nguồn; Enter/Space có chức năng đúng; Esc đóng gợi ý/chi tiết theo cấp; trả focus về nút mở.
- **Chuyển động:** 120–200 ms cho panel; ưu tiên chuyển camera ít và hỗ trợ giảm chuyển động. Không nảy hiệu ứng khi cuộn map hoặc lấy số liệu.
- **Dải chú giải:** các ngưỡng lấy từ tập dữ liệu và phương pháp ổn định trước demo; ghi phương pháp, không tự đổi mỗi lần viewport thay đổi. Khi đổi đơn vị số người ↔ mật độ, cập nhật cả nhãn, giá trị và dải màu.

- **Tương phản:** chữ thường đạt ít nhất 4,5:1 trên nền đích. Navy `#14283F` trên trắng khoảng 14,95:1, nâu `#B45309` trên trắng khoảng 5,02:1; không dùng mẫu màu ramp dân số làm chữ thường. Kiểm tra nhãn/halo trên nền WeMap thật ở các mức thu phóng.
