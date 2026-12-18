# Nghiên cứu WeMap Web SDK

- Dùng đúng [WeMap GL JS Web SDK](https://docs.wemap.asia/web-sdk/guides). Tài liệu chính thức minh họa gói `wemap-gl-js` + CSS, `wemapgl.Map`, access token, style `wemap://osm-bright/style.json`, và tọa độ [lng,lat]. Chốt phiên bản SDK từ phiên bản cài chạy được, rồi khóa phiên bản thay vì CDN latest khi triển khai.
- Đợi sự kiện `load` trước khi thêm source/layer; sẽ có sáu công tắc logic (một lớp nghiệp vụ có thể có nhiều style layer). Vùng hành chính dùng fill/line; dân số đọc màu từ giá trị; đường line theo zoom; POI/doanh nghiệp point/cluster. Giữ attribution của nền và dữ liệu bên ngoài.
- Tách adapter WeMap khỏi dữ liệu, lọc và thống kê. Khi SDK/token/network lỗi, giải thích bằng tiếng Việt, giữ thông tin nguồn và khả năng xem danh mục; không giả lập thành công.
- **Chưa xác minh:** token của nhóm, quyền domain/style, hạn mức bản đồ/geocoding, giá và quyền cache/tái sử dụng kết quả geocode. Kiểm tra trong tài khoản/tài liệu WeMap của nhóm trước khi cấu hình công khai hoặc phát sinh chi phí. Không lưu token vào Git. Nghiên cứu nguồn không phải test live.
- Sau khi được duyệt, chạy spike tối thiểu: local origin + token hợp lệ → style hiển thị → thêm một polygon và một điểm → click đúng thuộc tính → mở log lỗi và network → đo tải. Ghi SDK version, trình duyệt, origin và kết quả, không ghi token.
