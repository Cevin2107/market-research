# Market Research Hải Phòng: quy tắc làm việc

## Phạm vi và phê duyệt
Dự án hiện có của Quân, địa giới Hải Phòng sau sáp nhập, SDK bắt buộc WeMap GL JS. Chỉ làm giai đoạn 1–6 trước khi Quân duyệt. **Không viết app, tạo backend/database, push/merge/deploy, chia sẻ công khai hoặc mua dịch vụ trong giai đoạn này.** Pipeline dữ liệu và kiểm định mẫu nằm trong giai đoạn 2. Sau khi Quân bật đèn xanh, giao code cho tác nhân Astra 6.3 · High nếu lựa chọn vẫn khả dụng.

## Bắt đầu
- Xác nhận đúng CWD, quyền ghi, trạng thái Git, stack và lệnh đang có. Giữ thay đổi của nhóm. Nếu repo đã có AGENTS.md, hợp nhất quy tắc thay vì ghi đè.
- Đọc docs/PRD.md, docs/architecture/system-design.md, docs/design/UI-UX-SPEC.md, docs/data/source-registry.md và docs/DEVELOPMENT-PLAN.md. Static-first là đề xuất, chưa phải app đã triển khai.
- docs/ cho tài liệu, data/raw/ cho nguồn thu gọn, data/processed/ cho bản đã chuẩn hóa và scripts/data/ cho pipeline. Sau duyệt, tách map adapter, lớp dữ liệu, UI, thống kê và test. Một lockfile; bảo toàn stack đang dùng nếu có.

## WeMap, dữ liệu, UI và bảo mật
- Dùng chính thức WeMap GL JS, chỉ add source/layer sau khi load, cleanup instance/listeners. Bảo toàn attribution. Không đổi SDK hay làm mock thành bản đồ thật.
- GeoJSON WGS84 [lng,lat]; mã hành chính là chuỗi; kiểm hình học, join theo mã, hợp đồng manifest có phiên bản. Không thay dữ liệu thiếu bằng 0. Ghi mốc, nguồn, vùng phủ và giấy phép; bản đồ cộng đồng không phải hồ sơ địa giới pháp lý. Công ty có nguồn tọa độ và trạng thái xác minh; không đưa điểm tâm xã giả.
- Không commit token thật, credentials, PII hoặc nguyên liệu có quyền phân phối chưa rõ; cấu hình client theo quy định của WeMap. Trình duyệt chỉ đọc dữ liệu phát hành đã kiểm; không gọi nguồn thô mỗi lần click. Nếu bổ sung DB sau duyệt, dùng migration, spatial index và query có tham số.
- UI tiếng Việt, map-first; sidebar desktop, panel dưới trên mobile, Tab/focus, chú giải bằng chữ lẫn màu. Lỗi một lớp không làm mất lớp khác. Không suy rộng chỉ số pilot.

## Phối hợp và điều kiện hoàn thành
Điều phối giữ manifest, phân vùng file cho data/GIS, UI/adapter và QA độc lập, duyệt diff trước hợp nhất. Không đổi schema lén hoặc sửa chồng file. Mỗi mốc ghi lệnh test, kết quả, giới hạn, bước sau vào docs/PROGRESS.md. Definition of Done: dữ liệu/nguồn khớp hợp đồng, test tương ứng thực sự chạy, docs/UI nhất quán, dữ liệu mẫu được dán nhãn; WeMap live chưa test thì ghi rõ. Không ghi đạt chỉ vì có file.
