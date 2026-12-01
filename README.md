# TeamflowX frontend

React + TypeScript frontend for the TeamflowX API.

## Run locally

1. Start the backend from the repository root with `npm run start:dev`.
2. Ensure the backend `.env` contains `FRONTEND_URL="http://localhost:5173"` (the API uses this origin for CORS and cookie-origin protection).
3. In this directory, run:

   ```sh
   npm install
   npm run dev
   ```

4. Open `http://localhost:5173`. The frontend calls `http://localhost:3000` by default.

To use another API origin, create `.env.local` from `.env.example` and set `VITE_API_URL`. Authentication uses the backend's HTTP-only cookies; the frontend does not store access or refresh tokens in browser storage.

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

Task labels, comments, and task activity history are not shown because the current API does not expose those features.

## Source structure

```text
src/
  main.tsx                       # React entry point
  app/
    router/                      # Route definitions and 404 page
    styles/                      # Global stylesheet and theme
  features/
    auth/                        # Sign-in, registration, OAuth callback, and MFA
    boards/                      # Board list and board CRUD
    dashboard/                   # Dashboard layout, account menu, and theme
    groups/                      # Groups, memberships, invitations, and member tags
    invitations/                 # Invitation acceptance and token storage
    kanban/                      # Columns, tasks, labels, and their APIs
    landing/                     # Public site and interactive board preview
    profile/                     # Account settings and two-factor management
  shared/
    api/                         # HTTP client
    assets/                      # Shared logo
    components/
      brand/                     # Brand components
      ui/                        # Reusable UI primitives
```

Route-level screens live in each feature's `pages/` directory. Feature-specific endpoint clients live in `api/` and reusable controls live in `components/`.

- `/` and `/home` show the landing page.
- Authentication opens in a dialog on the landing page. Old login URLs and OAuth callbacks redirect to that dialog.
- `/dashboard` and its subpaths open the dashboard. Older `/groups` URLs redirect there.
- `/account` and `/settings` open account settings.
- `/accept-invitation` and `/accept-group-invitation` open invitation acceptance.
