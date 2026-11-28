import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initials } from "@/features/projects/utils/group-display";
import type { User } from "../types";

export function ProfileSection({ user }: { user: User }) {
  const fields = [
    ["Tên hiển thị", user.fullName],
    ["Email", user.email],
    ["Tên người dùng", user.username],
    ["URL ảnh đại diện", user.avatarUrl],
  ];

  return (
      <section aria-labelledby="profile-heading" className="account-grid-accent rounded-md border border-border bg-card p-4 text-card-foreground sm:p-5">
        <header className="flex items-center gap-3">
          <Avatar className="size-12 shrink-0">
            {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
            <AvatarFallback>{initials(user.fullName || user.email || "TeamflowX")}</AvatarFallback>
          </Avatar>
          <h2 id="profile-heading" className="text-base font-semibold">Thông tin cá nhân</h2>
        </header>
        <dl className="mt-5 grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
          {fields.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
              <dd className="mt-1 [overflow-wrap:anywhere]">{value || "Chưa có"}</dd>
            </div>
          ))}
        </dl>
      </section>

  );
}
