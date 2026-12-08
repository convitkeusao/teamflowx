import { ChevronDown, LogOut, Settings, UserRound } from "lucide-react";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Link } from "react-router-dom";
import { MemberAvatar } from "@/features/projects";
import type { DashboardState } from "../hooks/useDashboard";

type Props = Pick<
  DashboardState,
  "user" | "dashboardRoot" | "accountOpen" | "signOut"
> & { onNavigate: () => void };

export default function DashboardAccountMenu({
  user,
  dashboardRoot,
  accountOpen,
  signOut,
  onNavigate,
}: Props) {
  const name = user?.fullName || user?.email || "Tài khoản";

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={user ? `${name} · Tài khoản` : "Tài khoản"}
          className="flex min-h-11 w-11 shrink-0 items-center justify-center border border-border bg-card text-left transition-colors hover:bg-muted aria-expanded:bg-muted sm:w-auto sm:justify-start sm:gap-2.5 sm:px-2 sm:pr-3"
        >
          {user ? (
            <MemberAvatar name={name} image={user.avatarUrl ?? null} compact square />
          ) : (
            <span className="grid size-7 place-items-center bg-muted text-muted-foreground">
              <UserRound className="size-4" aria-hidden="true" />
            </span>
          )}
          <span className="hidden max-w-36 truncate text-sm font-semibold sm:block">{name}</span>
          <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal container={dashboardRoot}>
        <DropdownMenu.Content
          side="bottom"
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] w-72 max-w-[calc(100vw-1.5rem)] overflow-y-auto border border-border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {user && (
            <div className="mb-1 flex items-center gap-3 border-b border-border px-3 py-3">
              <MemberAvatar name={name} image={user.avatarUrl ?? null} square />
              <div className="min-w-0">
                <p className="truncate font-semibold">
                  {name}
                </p>
                {user.fullName && user.email && (
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {user.email}
                  </p>
                )}
                {user.username && <p className="truncate text-xs text-muted-foreground">{user.username}</p>}
              </div>
            </div>
          )}
          <DropdownMenu.Item asChild>
            <Link
              to="/account"
              onClick={onNavigate}
              aria-current={accountOpen ? "page" : undefined}
              className="flex min-h-9 cursor-pointer items-center gap-2.5 px-3 py-2 outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground"
            >
              <Settings className="size-4" aria-hidden="true" /> Cài đặt tài khoản
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item
            onSelect={() => void signOut()}
            className="flex min-h-9 cursor-pointer items-center gap-2.5 px-3 py-2 text-destructive outline-none data-[highlighted]:bg-status-overdue-muted"
          >
            <LogOut className="size-4" aria-hidden="true" /> Đăng xuất
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
