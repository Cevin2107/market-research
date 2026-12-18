# Tech stack và căn cứ chọn

| Thành phần | Ưu tiên ban đầu | Khi đổi |
|---|---|---|
| Web | TypeScript + Vite, dùng lại framework nếu dự án hiện hữu đã có | Không chuyển stack vì sở thích; chỉ thêm thư viện nếu có nhu cầu cụ thể |
| GIS web | WeMap GL JS, package wemap-gl-js và CSS theo hướng dẫn của hãng | Không thay SDK; ghi blocker khi thiếu quyền/token |
| Xử lý GIS offline | GDAL/OGR, Python; công cụ osmium cho trích PBF khi có nguồn hoàn chỉnh | Giữ phụ thuộc có phiên bản; không đòi service nếu script chạy cục bộ |
| Trao đổi dữ liệu | GeoJSON RFC 7946, CSV UTF-8; manifest JSON | Vector tiles khi đường/POI lớn; CSV không đưa geometry lên browser |
| Lưu trữ phục vụ MVP | Tệp phát hành versioned, riêng raw và processed | PostGIS khi cần lọc không gian động và/hoặc cập nhật nhiều |
| Kiểm thử | Test đơn vị data/logic, QA GIS, smoke test build và browser desktop/mobile | Playwright hoặc test runner sẵn có khi bắt đầu code |

## Đánh đổi
- GeoJSON dễ demo/kiểm lại nhưng phải parse nhiều; dùng khả năng cluster của SDK, gộp request hợp lý, tải theo layer/zoom và giữ đường ngõ ở zoom cao. Tách đọc metadata khỏi tải geometry lớn.
- Topo/simplification sai dễ mất đảo nhỏ, phá ranh chung; cất hình học gốc, tạo bản nhẹ theo zoom và so khớp ranh/sai số trước phát hành.
- PBF/tiles phục vụ lớp dày; không bắt người xem tải PBF toàn quốc. Dùng bản chụp nguồn và lưu sha256/date khi lấy dữ liệu.
- Chọn phiên bản SDK đã kiểm tra và khóa dependency ở giai đoạn code; tài liệu hiện không thay cho thử nghiệm thực với token và browser của nhóm.

## Ngân sách đề xuất, chưa đo
- Kiểm tra UI 390 px và desktop, cold cache với điều kiện mạng/thiết bị được ghi. Mục tiêu đề xuất: shell + dữ liệu ranh mặc định tải dưới 1 MB nén và có trạng thái tương tác trong 3 giây trên cấu hình test đã ghi (không gộp thời gian sự cố bên WeMap); vị trí và cỡ các tệp là số kiểm thử, không phải kết quả hiện có.
- Khi vượt ngân sách: đo tách thời gian mạng/parse/render, lazy-load lớp điểm và đường, sau đó thử vector tiles; lặp lại cùng tình huống và dữ liệu. Với bộ công ty chưa đầy đủ, không scale dựa trên ba điểm mẫu.

