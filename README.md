# TeamflowX frontend

React + TypeScript frontend for the TeamflowX API.

## Chạy frontend local

1. Dùng Node.js 24.15 trở lên trong nhánh 24 cùng npm. [Cài và chạy backend](https://github.com/convitkeusao/teamflowx-api) ở terminal riêng rồi kiểm tra `http://localhost:3000/health/ready`.
2. Ở thư mục gốc của repo frontend (`frontend` trong workspace chung), chạy `npm ci`. Frontend mặc định gọi `http://localhost:3000`. Nếu cần đổi địa chỉ API, tạo `.env.local` từ `.env.example` bằng `Copy-Item .env.example .env.local` trong PowerShell hoặc `cp .env.example .env.local` trên macOS/Linux, rồi sửa `VITE_API_URL`.
3. Chạy `npm run dev` và mở `http://localhost:5173`. Nếu Vite dùng cổng khác, cập nhật `FRONTEND_URL` trong `.env` của backend theo đúng địa chỉ Vite in ra rồi khởi động lại backend. Backend dùng origin này cho CORS và xác thực qua cookie HTTP-only.

Để đăng nhập bằng email trên máy local, [chạy mail worker](https://github.com/convitkeusao/teamflowx-mail-worker#chạy-mail-worker-local) và lấy mã OTP từ terminal của worker.

Để xem thử bản build, chạy `npm run build` rồi `npm run preview`. Vite Preview dùng `http://localhost:4173` theo mặc định. Thêm origin này vào `FRONTEND_URL` của backend, phân cách các origin bằng dấu phẩy, nếu cần gọi API từ bản preview.

## Realtime deployment

Socket.IO uses WebSocket only. For Railway with the frontend on Vercel, build
with `VITE_API_URL=https://api.example.com`, where the API custom domain and
frontend domain (for example, `app.example.com`) share the same site. REST
and OAuth then establish the host-only API cookies on the hostname that also
accepts `wss://api.example.com/socket.io/`. Include the HTTPS frontend origin
in Railway's `FRONTEND_URL` and configure the OAuth callback URLs for the API
hostname. Sign in again when switching from the Vercel proxy to the API host.

The relative `/api` build is for an ingress that forwards WebSocket upgrades
from `/api/socket.io/` to `/socket.io/` and preserves cookies and Origin.
Verify HTTP 101 in staging. Set `VITE_REALTIME_TIMING=true` to log board join
round-trip time and success in the browser console.

## Included features

- Registration, login, two-factor login, email verification, password reset, and group-invitation acceptance.
- Group and board creation, group-member and invitation administration, member tags, and ownership/role actions.
- Kanban columns and tasks: create, edit, assign multiple group members, drag to move/reorder tasks, reorder columns, and delete. Board deletion clearly confirms cascading removal; deleting a non-empty column is disabled and the API remains authoritative.
- Session management and two-factor setup/disable with recovery-code display.

## Source structure

```text
src/
  app/              # Router, Redux store, application providers
  assets/           # Logos and shared images
  components/
    layout/         # Shared brand and site footer
    ui/             # Reusable controls and grid background
  features/
    activity/       # Project activity
    auth/           # Authentication pages, forms, hooks, styles
    board/          # Kanban UI, endpoints, state, types, utilities
    dashboard/      # Dashboard page, navigation, metrics, styles
    invitations/    # Invitation page, acceptance, token storage
    landing/        # Landing page, sections, hooks, styles
    list-view/      # Task list view
    members/        # Memberships, invitations, member tags
    my-tasks/       # Assigned tasks and due-date notifications
    profile/        # Account page, profile, sessions, two-factor settings
    projects/       # Project lists, settings, endpoints, permissions
  hooks/            # Hooks shared across features
  lib/              # HTTP client, API errors, and RTK Query base API
  pages/            # Feature-independent fallback pages (404)
  styles/           # Global tokens, grid surface, base styles
  types/            # Shared API contracts
api/                # Deployment API proxy
public/             # Static public assets
```

Keep feature-specific pages, components, hooks, API clients, state, types and styles
inside that feature. Use a feature's `index.ts` for public exports; export loader
functions that dynamically import route pages so lazy routes remain separate
chunks. Shared layout components belong in `components/layout`, and reusable
controls belong in `components/ui`.
Global styles define the light palette and shared grid surface.

Task detail content lives in `features/board/components/task-details/`. The
dialog starts its API request as it opens and loads the editor, checklist, and
comments on demand. Project tabs for overview, members, tags, activity, and
settings also load on demand.

The HTTP client keeps the backend status, error code, and validation details in
`ApiError`. RTK Query forwards the same fields to the UI. Sign-in refresh
requests share a single in-flight request.

## Routes

- `/` and `/home`: landing page.
- `/auth`, `/auth/callback`, `/auth/mfa`: sign-in, OAuth callback, MFA.
- `/login` and `/register`: redirects to `/auth`.
- `/dashboard`: projects; `/project/:groupId`: project workspace.
- `/account` and `/settings`: account settings in the dashboard.
- `/accept-project-invitation`: invitation acceptance; `/accept-invitation` redirects here.
- Legacy `/dashboard/:groupId` and `/groups/*` URLs redirect to the current dashboard routes.

## Validation

```sh
npm run typecheck
npm run build
npm run lint
```

If your workspace includes the separate regression suite in `test/`, run `npm --prefix test ci` followed by `npm test`.
