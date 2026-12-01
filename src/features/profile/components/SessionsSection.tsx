import { Globe } from "lucide-react";
import { LoadingRows } from "@/components/ui/loading-skeleton";
import { useEffect, useState } from "react";
import { queryErrorMessage } from "@/lib/base-api";
import { Button } from "@/components/ui/button";
import { useConfirmation } from "@/components/ui/confirmation-context";
import { accountApi } from "../api/account-api";
import { useGetAccountSessionsQuery } from "../api/account-query";
import type { AccountSession } from "../types";

const absoluteTime = new Intl.DateTimeFormat("vi", {
  dateStyle: "medium",
  timeStyle: "short",
});
const relativeTime = new Intl.RelativeTimeFormat("vi", { numeric: "always" });

function SessionTime({ value, now }: { value: string; now: number }) {
  const date = new Date(value);
  const minutes = Math.max(
    0,
    Math.floor((now - date.getTime()) / 60_000),
  );
  let label = "Vừa xong";
  if (minutes >= 1_440)
    label = relativeTime.format(-Math.floor(minutes / 1_440), "day");
  else if (minutes >= 60)
    label = relativeTime.format(-Math.floor(minutes / 60), "hour");
  else if (minutes >= 1) label = relativeTime.format(-minutes, "minute");
  return (
    <time dateTime={value} title={absoluteTime.format(date)}>
      {label}
    </time>
  );
}

export function SessionsSection() {
  const { data, error, refetch } = useGetAccountSessionsQuery();
  const [revoking, setRevoking] = useState<string | null>(null);
  const [revokeError, setRevokeError] = useState("");
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const confirm = useConfirmation();
  const sessions = data
    ? [...data.sessions].sort((a, b) => Number(b.current) - Number(a.current))
    : null;

  async function revokeSession(session: AccountSession) {
    const confirmed = await confirm({
      title: session.current ? "Đăng xuất thiết bị này?" : "Đăng xuất thiết bị này từ xa?",
      description: "Thiết bị sẽ cần đăng nhập lại để tiếp tục sử dụng tài khoản.",
      actionLabel: "Đăng xuất",
      destructive: true,
    });
    if (!confirmed) return;

    setRevoking(session.id);
    setRevokeError("");
    try {
      const { currentSessionRevoked } = await accountApi.revokeSession(session.id);
      if (currentSessionRevoked) {
        window.location.assign("/");
        return;
      }
      await refetch();
    } catch (cause) {
      setRevokeError(cause instanceof Error ? cause.message : "Không thể đăng xuất thiết bị.");
    } finally {
      setRevoking(null);
    }
  }

  return (
    <section
      aria-labelledby="account-sessions-heading"
      className="account-grid-accent rounded-md border border-border bg-card p-4 text-card-foreground sm:p-5"
    >
      <h2
        id="account-sessions-heading"
        className="text-base font-semibold tracking-tight"
      >
        Phiên đăng nhập
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Các thiết bị còn đăng nhập vào tài khoản của bạn.
      </p>
      {revokeError && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {revokeError}
        </p>
      )}
      {error && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p role="alert" className="text-sm text-destructive">{queryErrorMessage(error)}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>Thử lại</Button>
        </div>
      )}
      {sessions === null ? (
        !error && <div className="mt-4"><LoadingRows label="Đang tải phiên đăng nhập…" rows={3} /></div>
      ) : sessions.length ? (
        <>
          <ul className="mt-4 divide-y divide-border overflow-hidden rounded-md border border-border">
            {sessions.map((session) => (
              <li
                key={session.id}
                className="grid gap-3 bg-card px-4 py-3 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-center"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Globe
                    className="size-5 shrink-0 text-status-done"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="break-words font-medium">
                      {session.deviceName ?? "Thiết bị chưa xác định"}
                    </p>
                    {session.current && (
                      <p className="mt-1 text-sm font-medium text-status-done-foreground">
                        Thiết bị này
                      </p>
                    )}
                  </div>
                </div>
                <dl className="grid gap-0.5 text-sm sm:contents">
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Hoạt động gần nhất
                    </dt>
                    <dd>
                      <SessionTime value={session.lastActiveAt} now={now} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Đăng nhập lần đầu
                    </dt>
                    <dd>
                      <SessionTime value={session.firstUsedAt} now={now} />
                    </dd>
                  </div>
                </dl>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="justify-self-start"
                  aria-label={session.current ? "Đăng xuất thiết bị này" : `Đăng xuất ${session.deviceName ?? "thiết bị chưa xác định"}`}
                  disabled={revoking !== null}
                  onClick={() => void revokeSession(session)}
                >
                  {revoking === session.id ? "Đang đăng xuất…" : "Đăng xuất"}
                </Button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">
            Hoạt động gần nhất được tính theo lần đăng nhập hoặc làm mới phiên.
          </p>
        </>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">
          Không có phiên đăng nhập đang hoạt động.
        </p>
      )}
    </section>
  );
}
