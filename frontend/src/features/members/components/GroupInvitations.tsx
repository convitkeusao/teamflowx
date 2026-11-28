import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { projectPanel } from "../../projects/components/project-page-layout";
import { Input } from "@/components/ui/input";
import { formatDate } from "../../projects/utils/group-display";
import { Button } from "@/components/ui/button";
import { useConfirmation } from "@/components/ui/confirmation-dialog";
import { groupsApi } from "../../projects/api/groups-api";
import type { GroupsState } from "../../projects/hooks/useGroups";
import type { Group } from "../../projects/types/index";
import { authorizeGitHubInvitation } from "../../projects/hooks/useProjectGitHubSetup";
import { queryErrorMessage } from "@/lib/base-api";

const gitHubStatus = {
  sent: "Đã gửi lời mời",
  access_granted: "Đã có quyền truy cập",
  failed: "Gửi thất bại",
};

type Props = Pick<
  GroupsState,
  | "busy"
  | "createInvitation"
  | "inviteEmail"
  | "setInviteEmail"
  | "invitations"
  | "runMutation"
> & { selectedGroup: Group };

export default function GroupInvitations({
  selectedGroup,
  busy,
  createInvitation,
  inviteEmail,
  setInviteEmail,
  invitations,
  runMutation,
}: Props) {
  const confirm = useConfirmation();
  const allowGitHub = selectedGroup.role === "OWNER" && Boolean(selectedGroup.githubRepositoryName);
  const [alsoInvite, setAlsoInvite] = useState(false);
  const [username, setUsername] = useState("");
  const [permission, setPermission] = useState<"push" | "pull">("push");
  const [openingGitHub, setOpeningGitHub] = useState(false);
  const [githubError, setGithubError] = useState("");

  async function sendToGitHub(invitationId: string) {
    setOpeningGitHub(true);
    setGithubError("");
    try {
      await authorizeGitHubInvitation(selectedGroup.id, invitationId);
    } catch (cause) {
      setGithubError(queryErrorMessage(cause));
      setOpeningGitHub(false);
    }
  }

  return (
    <section aria-labelledby="project-invitations-heading" className={`${projectPanel} grid gap-4`}>
      <h2 id="project-invitations-heading" className="text-base font-semibold">Mời thành viên</h2>
      <form className="grid gap-4" onSubmit={async (event) => {
        const github = allowGitHub && alsoInvite ? { githubUsername: username.trim(), githubPermission: permission } : undefined;
        const invitationId = await createInvitation(event, github);
        if (invitationId && github) await sendToGitHub(invitationId);
      }}>
        <label className="text-sm font-medium" htmlFor="invite-email">
          Email thành viên
        </label>
        <div className="-mt-2 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <Input
            id="invite-email"
            className="h-10"
            type="email"
            value={inviteEmail}
            onChange={(event) => setInviteEmail(event.target.value)}
            placeholder="ten@congty.com"
            required
            disabled={busy || openingGitHub}
          />
          <Button type="submit" size="lg" disabled={busy || openingGitHub || !inviteEmail.trim() || (allowGitHub && alsoInvite && !username.trim())}>
            {busy || openingGitHub
              ? <Loader2 aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />
              : <Send aria-hidden="true" className="size-4" />}
            {openingGitHub ? "Đang mở GitHub…" : "Gửi lời mời"}
          </Button>
        </div>
        {allowGitHub && (
          <div className="grid gap-3 rounded-lg border border-border bg-muted/30 p-3">
            <label className="flex items-start gap-2 text-sm font-medium">
              <input type="checkbox" checked={alsoInvite} disabled={busy || openingGitHub} onChange={(event) => setAlsoInvite(event.target.checked)} />
              Mời vào kho mã {selectedGroup.githubRepositoryName}
            </label>
            {alsoInvite && (
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="grid gap-1 text-sm font-medium">
                  Username GitHub
                  <Input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="octocat" autoComplete="off" maxLength={39} required disabled={busy || openingGitHub} />
                </label>
                <label className="grid gap-1 text-sm font-medium">
                  Quyền trên repo
                  <select value={permission} onChange={(event) => setPermission(event.target.value === "pull" ? "pull" : "push")} disabled={busy || openingGitHub} className="min-h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring">
                    <option value="push">Cộng tác · Write</option>
                    <option value="pull">Chỉ đọc · Read (repo tổ chức)</option>
                  </select>
                </label>
              </div>
            )}
          </div>
        )}
        {githubError && <p role="alert" className="text-sm text-destructive">{githubError}</p>}
      </form>
      <div className="space-y-2 border-t border-border pt-4">
        <h3 className="mb-3 text-sm font-semibold">Lời mời đã gửi</h3>
        {invitations.map((invitation) => (
          <div
            key={invitation.id}
            className="flex flex-wrap items-center gap-3 rounded-md border border-border px-3 py-2.5"
          >
            <div className="min-w-0 flex-1">
              <p className="break-all text-sm font-medium">{invitation.email}</p>
              <p className="text-xs text-muted-foreground">
                {invitation.acceptedAt ? "TeamflowX · Đã tham gia" : `TeamflowX · Chờ chấp nhận · Hết hạn ${formatDate(invitation.expiresAt)}`}
              </p>
              {invitation.githubUsername && (
                <p className="text-xs text-muted-foreground">GitHub · @{invitation.githubUsername} · {invitation.githubStatus ? gitHubStatus[invitation.githubStatus] : "Chưa gửi"}</p>
              )}
              {invitation.githubError && <p className="text-xs text-destructive">{invitation.githubError}</p>}
            </div>
            {allowGitHub && invitation.githubUsername && (!invitation.githubStatus || invitation.githubStatus === "failed") && (
              <Button type="button" size="sm" variant="outline" disabled={busy || openingGitHub} onClick={() => void sendToGitHub(invitation.id)}>
                {invitation.githubStatus === "failed" ? "Thử lại GitHub" : "Gửi lời mời GitHub"}
              </Button>
            )}
            {!invitation.acceptedAt && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={async () => {
                if (await confirm({
                  title: "Thu hồi lời mời?",
                  description: invitation.githubUsername
                    ? `Lời mời TeamflowX của ${invitation.email} sẽ hết hiệu lực. Quyền và lời mời trên repo được quản lý trong GitHub.`
                    : `${invitation.email} sẽ không thể dùng lời mời này để tham gia dự án.`,
                  actionLabel: "Thu hồi",
                })) {
                  void runMutation(
                    () =>
                      groupsApi.revokeInvitation(
                        selectedGroup.id,
                        invitation.id,
                      ),
                    "Đã thu hồi lời mời.",
                  );
                }
              }}
            >
              Thu hồi
            </Button>
            )}
          </div>
        ))}
        {!invitations.length && (
          <p className="rounded-md bg-muted px-3 py-4 text-center text-sm text-muted-foreground">
            Chưa có lời mời nào.
          </p>
        )}
      </div>
    </section>
  );
}
