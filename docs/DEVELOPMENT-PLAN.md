# Kế hoạch phát triển theo mốc

Quân đã duyệt phát triển cục bộ ngày 18/12/2026. Triển khai các phần độc lập với token song song với adapter. Trạng thái kiểm thử thực tế được ghi ở [PROGRESS](PROGRESS.md).

| Mốc | Người phụ trách | Phụ thuộc | Tiêu chí xong |
|---|---|---|---|
| M0 Duyệt | Quân + điều phối | Bộ giai đoạn 1–6 | Chốt tiêu chí dữ liệu/độ phủ và quyền dùng WeMap |
| M1 Spike WeMap | Agent tích hợp | M0, token/origin hợp lệ | Nền, polygon, điểm, tương tác live, có log kiểm thử |
| M2 Dữ liệu | GIS + Data | M0; song song M1 | Cùng phiên bản địa giới; phủ đường/POI trong phạm vi nguồn; xác minh DN |
| M3 Explorer | Frontend + UI | M1 và hợp đồng dữ liệu | Sáu công tắc, tìm không dấu, lọc, legend, popup, desktop/mobile |
| M4 Phân tích | Frontend + BA | M2–M3 | Dân số/mật độ đúng đơn vị; số quan sát đúng vùng và nguồn |
| M5 QA/demo | QA + điều phối | M3–M4 | Fresh run, benchmark, test độc lập, README/demo và phần thiếu |

Chỉ cân nhắc vector tiles hoặc API/PostGIS sau số đo thật cho thấy GeoJSON tĩnh không đạt. Cập nhật cùng một manifest; không để mỗi agent đặt ID riêng. Sau M0 dùng Astra 6.3 · High theo yêu cầu Quân.
