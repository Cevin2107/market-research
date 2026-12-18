# Kế hoạch kiểm thử

| Case | Bài kiểm | Kỳ vọng |
|---|---|---|
| DATA-01 | Tái chạy pipeline, đọc manifest | Lớp/đếm/version/nguồn khớp; 114 mã duy nhất, 67/45/2, 4.664.124 đúng mốc 2025 |
| DATA-02 | So đô thị Hải Dương cũ, bờ biển, đặc khu; kiểm chồng/lệch | Báo topology và sai khác giữa polygon thành phố và hợp xã; không suy diện tích pháp lý từ polygon |
| DATA-03 | Đường cắt biên, đường ngõ, POI lặp, điểm thiếu mã | Đúng kiểu, giữ ngõ, dedupe theo nguồn, báo điểm chưa ghép |
| DATA-04 | Kiểm DN trùng tên/chi nhánh, thiếu điểm | Có nguồn và mức xác minh; không gom hoặc vẽ đại |
| MAP-01 | WeMap live token/origin đúng; bật/tắt 6 lớp | Từng lớp độc lập, popup/legend/attribution đúng |
| MAP-02 | Tìm Hai Duong hoặc Bach Long Vi, đổi lọc | Fit đúng phạm vi, thẻ và số liệu nhất quán |
| MAP-03 | Thiếu token, 404 một lớp, hoặc mất mạng | Báo cụ thể; không hiện dữ liệu hay 0 giả; các lớp còn lại không sập |
| UX-01 | 1440×900 và 390×844, click/cảm ứng/Tab | Không tràn ngang, focus nhìn thấy, panel không che điều khiển |
| PERF-01 | 3 lần cache lạnh, cấu hình và tốc độ mạng ghi rõ | Chỉ tiêu đề xuất ≤5 giây tới map dùng được trên mạng 10 Mbps; toggle lớp đã tải ≤300 ms; đo median, không coi như SLA |
| SEC-01 | Quét diff/log và đầu vào popup | Không key/PII/HTML thô; các nguồn có điều kiện công bố rõ |
| RUN-01 | Chạy theo README từ môi trường mới | Thực thi được; ghi lệnh, phiên bản, test đã/ chưa chạy |

Giai đoạn 1–6 chỉ thực hiện kiểm định bộ dữ liệu và tài liệu. Các ca cần app/SDK live chờ giai đoạn sau.
