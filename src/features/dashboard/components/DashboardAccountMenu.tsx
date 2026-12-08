import { ChevronDown, LogOut, Settings, UserRound } from "lucide-react";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Link } from "react-router-dom";
import Brand from "@/components/layout/Brand";
import { MemberAvatar } from "@/features/projects";
import type { DashboardState } from "../hooks/useDashboard";

type Props = Pick<
  DashboardState,
  "user" | "dashboardRoot" | "accountOpen" | "signOut"
> & { onNavigate: () => void; variant?: "toolbar" | "profile" };

export default function DashboardAccountMenu({
  user,
  dashboardRoot,
  accountOpen,
  signOut,
  onNavigate,
  variant = "toolbar",
}: Props) {
  const name = user?.fullName || user?.email || "Tài khoản";
  const isProfile = variant === "profile";
  return (
    <DropdownMenu.Root>
      {isProfile ? (
        <div className="border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <MemberAvatar name={name} image={user?.avatarUrl ?? null} large />
            <Brand to="/dashboard" onClick={onNavigate} />
          </div>
          <div className="mt-4 grid min-w-0 gap-1">
            <p className="truncate font-semibold">{name}</p>
            {user?.username && (
              <p className="truncate text-sm text-muted-foreground">@{user.username}</p>
            )}
            {user?.fullName && user.email && (
              <p className="truncate text-sm text-muted-foreground">{user.email}</p>
            )}
          </div>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              aria-label={`${name} · Tài khoản và cài đặt`}
              className="mt-4 flex min-h-10 w-full items-center justify-between border-t border-border pt-3 text-left text-sm text-muted-foreground hover:text-foreground"
            >
              Tài khoản và cài đặt
              <ChevronDown className="size-4" aria-hidden="true" />
            </button>
          </DropdownMenu.Trigger>
        </div>
      ) : (
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            aria-label={user ? `${name} · Tài khoản` : "Tài khoản"}
            className="flex min-h-11 shrink-0 items-center gap-2 border border-transparent px-1.5 text-left transition-colors hover:border-border hover:bg-muted"
          >
            {user ? (
              <MemberAvatar
                name={name}
                image={user.avatarUrl ?? null}
                compact
              />
            ) : (
              <UserRound className="size-4" aria-hidden="true" />
            )}
            <span className="hidden max-w-32 truncate font-semibold sm:block">{name}</span>
            <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </button>
        </DropdownMenu.Trigger>
      )}
      <DropdownMenu.Portal container={dashboardRoot}>
        <DropdownMenu.Content
          side="bottom"
          align={isProfile ? "start" : "end"}
          sideOffset={8}
          collisionPadding={12}
          className="z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] w-72 max-w-[calc(100vw-1.5rem)] overflow-y-auto border border-border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {user && (
            <div className="mb-1 flex items-center gap-3 border border-border bg-muted/50 px-3 py-3">
              <MemberAvatar
                name={user.fullName || user.email || "Tài khoản"}
                image={user.avatarUrl ?? null}
              />
              <div className="min-w-0">
                <p className="truncate font-semibold">
                  {user.fullName || user.email}
                </p>
                {user.fullName && user.email && (
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {user.email}
                  </p>
                )}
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
              <Settings className="size-4" aria-hidden="true" /> Cài đặt tài
              khoản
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
