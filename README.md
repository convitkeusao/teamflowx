# TeamflowX frontend

React + TypeScript frontend for the TeamflowX API.

## Run locally

1. Start the TeamflowX backend in its own checkout with `npm run start:dev`.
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
  lib/              # HTTP client and RTK Query base API
  pages/            # Feature-independent fallback pages (404)
  styles/           # Global tokens, grid surface, base styles
  types/            # Shared API contracts
api/                # Deployment API proxy
public/             # Static public assets
test/               # Node and Vitest regression suites
```

Keep feature-specific pages, components, hooks, API clients, state, types and styles
inside that feature. Use a feature's `index.ts` for shared exports; import route
pages directly so lazy routes remain separate chunks. Shared layout components
belong in `components/layout`, and reusable controls belong in `components/ui`.
Global styles define the light palette and shared grid surface.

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
npm test
npm run lint
```
