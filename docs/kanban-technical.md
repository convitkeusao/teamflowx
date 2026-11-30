# TeamflowX – đối chiếu kỹ thuật đề Kanban

## Phần A

| Nhóm | Triển khai |
| --- | --- |
| TypeScript | Frontend và backend bật strict. Mỗi tầng khai báo riêng các kiểu hợp đồng API và cần cập nhật cùng nhau khi hợp đồng đổi. Kanban dùng `Pick`, `Omit`, `Record`. API sử dụng type guard `isHttpErrorResponse` để đọc dữ liệu JSON dạng `unknown`. |
| React | Các luồng nằm theo feature. Hai hook generic tự viết là `useFilteredItems` (tìm nhãn) và `useEventCallback` (callback kéo thả ổn định, đọc state mới nhất). Hộp thoại dùng Compound Component của Radix qua `Dialog`, `DialogContent`, `DialogTitle` và các phần ghép khác. Cách này cho phép từng màn hình bố trí nội dung riêng trong khi dùng chung quản lý focus, Escape và khả năng truy cập. |
| State | Redux Toolkit quản lý dữ liệu bảng và hàng đợi cập nhật. RTK Query quản lý cache và đồng bộ REST. Context giữ lựa chọn Kanban/Danh sách khi chuyển bảng và cung cấp API thông báo cho các màn hình. State dữ liệu biến động nhanh nằm trong Redux để selector có thể tính lại theo phần cần dùng. |
| Hiệu năng | Route đăng nhập, dashboard và lời mời tải qua `lazy` và `Suspense`. Thẻ dùng `memo` và chỉ so sánh dữ liệu được render. Các lựa chọn và dữ liệu tổng hợp được memo hóa theo đầu vào. Danh sách Kanban dùng virtualization. |
| Kiểm thử | Suite frontend có 17 ca gồm reducer/selector, RTL + userEvent, API mô phỏng, rollback, lịch sử di chuyển và các ca biên về vị trí. Vitest + V8 đo các module store và hai tiện ích tính vị trí. |
| Xác thực và RBAC | Email OTP tạo tài khoản khi đăng nhập lần đầu. Tuyến dashboard yêu cầu phiên hợp lệ. Backend kiểm tra JWT bằng guard toàn cục, kiểm tra vai trò theo dự án ở `ProjectWriteGuard` và kiểm tra quyền ghi lại ở service của bảng, cột, thẻ và nhãn. |
| Backend | NestJS chia Module, Controller và Service bằng DI. DTO và `ValidationPipe` kiểm tra dữ liệu đầu vào. `HttpExceptionFilter` thống nhất các trường `statusCode`, `error`, `message` và giữ mã nghiệp vụ nếu có. `ActivityInterceptor` ghi nhật ký. Dữ liệu chính đến từ PostgreSQL qua Prisma. |
| Render và SEO | SPA dùng React Router. Route sai hiện trang 404. Title đổi theo màn hình, tên dự án và tab. Bố cục dùng breakpoint responsive. |

### Ma trận phân quyền theo dự án

| Quyền | Owner | Member | Viewer |
| --- | --- | --- | --- |
| Xem dữ liệu dự án, bảng và thẻ | Có | Có | Có |
| Thay đổi bảng, cột, thẻ và nhãn công việc | Có | Có | 403 |
| Gửi công việc đi duyệt khi dự án yêu cầu | Có | Có | 403 |
| Mời thành viên, quản lý nhãn thành viên và quyết định duyệt công việc | Có | — | — |
| Đổi vai trò, chuyển quyền sở hữu, xóa dự án | Có | — | — |

## Phần B

- `createEntityAdapter` chuẩn hóa cột và thẻ, `taskIdsByColumn` lưu thứ tự. `createSelector` chia sẻ kết quả giữa Kanban và Danh sách.
- Kéo thả xếp thay đổi vào hàng đợi và áp dụng ngay lên giao diện. Khi API thành công, cache dùng vị trí trả về từ server. Khi API lỗi, thay đổi đang chờ được bỏ và người dùng thấy thông báo lỗi.
- Guard xác định dự án từ tham số hoặc tra ngược từ ID của board, column, task, checklist và comment. Kiểm thử HTTP xác nhận Viewer nhận 403 khi ghi.
- Các service truyền sự kiện nghiệp vụ vào transaction. Interceptor ghi chúng cùng người thực hiện, trong transaction tương ứng.
- Bằng chứng dùng React Profiler trên Edge với 500 thẻ, 5 cột và API mô phỏng. Ảnh [trước tối ưu](kanban-profiler/before.png) và [sau tối ưu](kanban-profiler/after.png) ghi số lần commit và số component nội dung thẻ khác render. Kết quả đo của lần kéo giữa hai cột là 499 → 0 thẻ khác render trong lúc kéo và 499 → 0 tính đến sau khi thả. Wrapper kéo thả vẫn xử lý tọa độ và hiệu ứng vị trí. Thời gian dài nhất giảm từ 138,1 ms xuống 52,9 ms trong hai lượt đo ở chế độ phát triển.

## Phần C

- Socket.IO Gateway xác thực bằng JWT và kiểm tra quyền khi vào phòng của bảng. Trước mỗi lần phát sự kiện, backend kiểm tra phiên và tư cách thành viên của những người đang ở trong phòng. Frontend gom các sự kiện để cập nhật cache, kể cả thay đổi từ tab khác của cùng tài khoản.
- Hoàn tác và làm lại lưu lịch sử của thao tác di chuyển task đã lưu thành công, theo từng bảng trong phiên. Cả hai dùng cùng hàng đợi optimistic với thao tác kéo.
- Dashboard nhắc công việc đã giao cho tài khoản hiện tại, chưa hoàn thành và đến hạn trong 24 giờ tới.

## Chạy kiểm thử

Từ thư mục `frontend`, dùng `npm test` cho Node test runner và `npm run test:coverage:local` để đo store và hàm tính vị trí Kanban bằng Node V8. Với Vitest, cài gói kiểm thử bằng `npm install --prefix test/vitest`, rồi dùng `npm run test:vitest` hoặc `npm run test:coverage`. Lệnh coverage xuất báo cáo HTML tại `frontend/coverage/index.html`.

## Cấu trúc mã nguồn

- `frontend/src/pages/` chứa các điểm vào màn hình. Router trong `frontend/src/app/router.tsx` tải các route cần thiết qua `lazy`. Mỗi feature công khai những gì feature khác cần qua `frontend/src/features/<feature>/index.ts`. Oxlint kiểm tra đường dẫn import theo ranh giới này. Các primitive Radix nằm trong `frontend/src/components/ui/`.
- `frontend/src/features/board/store/` tách adapter, reducer thứ tự, selector và thunk. `frontend/src/features/board/utils/` chứa hàm thuần tính vị trí. RTK Query dùng chung HTTP client và API slice trong `frontend/src/lib/`.
- `backend/src/modules/` chứa module nghiệp vụ. Module thẻ giữ các route công khai và gọi các service bình luận, checklist và truy vấn Việc của tôi. Quản lý thành viên nằm trong module dự án. Guard, interceptor và filter được đặt trong `backend/src/common/`. Module Prisma nằm tại `backend/src/prisma/`.
- Kiểu hợp đồng API nằm tại `frontend/src/types/api-contracts.ts` và `backend/src/common/types/api-contracts.ts`. Hai tầng biên dịch độc lập. Backend sử dụng import tương đối với đuôi `.js` theo NodeNext.

### Kiểm tra lại sau khi đổi cấu trúc

Từ `frontend`:

```powershell
npx tsc -p tsconfig.app.json --noEmit
npm run lint
npm run test:coverage
npm run build
```

Từ `backend`:

```powershell
npx tsc -p tsconfig.json --noEmit
npm run lint
$specs = rg --files src -g '*.spec.ts' | Where-Object { $_ -notmatch 'project-roles.guard' }
npx tsx --test @specs
npm run test:project-access
npm run build
```

Ca HTTP phân quyền chạy trên JavaScript do TypeScript emit để dùng metadata decorator của NestJS. Trong file `*.spec.ts`, lint theo kiểu cho phép gọi hàm đăng ký ca `test` của `node:test` ở cấp module. Node quản lý Promise của các ca này. Quy tắc phát hiện Promise bị bỏ qua vẫn áp dụng cho những lời gọi khác.
