# Đặc tả thành phần UI

Tên logic để bàn giao, không ép cấu trúc file nếu stack hiện tại dùng quy ước khác. Thành phần trình bày không trực tiếp tải token hoặc tự chuyển đổi tọa độ.

| Thành phần | Đầu vào / sự kiện | Trạng thái và yêu cầu |
|---|---|---|
| AppShell | tiêu đề, trạng thái map, layout breakpoints | Desktop panel + map; mobile sheet đổi nội dung, giữ ngữ cảnh và focus |
| AdminSearch | danh mục đơn vị, query, selectedId → onSelect/onClear | Loading, trống, có kết quả, lỗi; tên có dấu gốc, truy vấn không dấu; bàn phím đổi dòng/chọn/thoát |
| LayerPanel | manifest, visible IDs, trạng thái từng lớp → toggle/retry | Sáu lớp, nhãn độ phủ và số đối tượng, nút bật/tắt được đọc tên rõ; chỉ disable lớp thật sự unavailable và giải thích |
| LayerFilters | loại POI/ngành nếu có, selectedWard, activeFilters → onFilterChange | Bộ lọc set/reset; với mẫu phản ánh số khớp **trong mẫu**; không tự mất khi đóng panel |
| MapViewport / WeMapAdapter | bounds, style, data URLs, lớp và trạng thái chọn → onReady/onError/onFeatureSelect | Init 1 lần, cleanup listener/map, retry không lặp layer ID, điều hướng có padding cho panel. Không tự lọc dữ liệu khác state app |
| MapControls | viewport, bounds, options → zoom/reset/jump | Hiện điều khiển zoom/về toàn cảnh; phím Tab và click; phím tắt không khi nhập search |
| Legend | lớp bật, chỉ tiêu dân số, bins, màu → onMetricChange | Chỉ hiện phần đang bật; có “Chưa có dữ liệu”; legend đúng đơn vị, dễ đọc khi thu gọn |
| WardDetail | wardCode, dân số, diện tích, mốc, số điểm nếu có | Không có số liệu không lặp “0”; giải thích số đếm là đã thu thập/đang lọc; link tới nguồn |
| PointDetail | tên, vị trí, nguồn địa chỉ/tọa độ, độ chính xác | Nhãn rõ POI hay công ty; đóng bằng nút/Esc; text thoát HTML; không hiện thông tin cá nhân không cần thiết |
| SourcePanel | metadata 6 lớp, link, license, hạn chế | Có khác biệt “mốc dữ liệu” vs “ngày lấy”; không che attribution nhà cung cấp; mở được cả khi bản đồ lỗi |
| StatusNotice | severity, scope, message, retry | Lỗi một lớp hiện tại dòng đó; map lỗi cần banner có hướng khắc phục; trạng thái tải cập nhật ngắn, tránh spam thông báo hỗ trợ đọc màn hình |

**Nguồn sự thật:** state ứng dụng giữ lựa chọn lớp/vùng/bộ lọc/mode dân số; adapter phản chiếu vào SDK. Tọa độ search lấy từ geometry/hợp đồng dữ liệu; không đảo trật tự tọa độ giữa các thành phần. Cập nhật counts từ đúng tập đã lọc, không lấy số đánh dấu trong viewport rồi gọi là tổng xã.
