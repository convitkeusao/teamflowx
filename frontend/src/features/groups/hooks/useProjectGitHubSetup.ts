import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { queryErrorMessage } from "@/shared/api/base-api";
import { useNotification } from "@/shared/notifications/useNotification";
import { groupsApi } from "../api/groups-api";

const invitationKey = "teamflowx-github-invitation";
type PendingInvitation = { projectId: string; invitationId: string; state: string };

export async function authorizeGitHubInvitation(projectId: string, invitationId: string) {
  const setup = await groupsApi.startGitHubSetup();
  sessionStorage.setItem(invitationKey, JSON.stringify({ projectId, invitationId, state: setup.state } satisfies PendingInvitation));
  window.location.assign(setup.authorizationUrl);
}

export function useGitHubInvitationCallback(showInvitations: (projectId: string) => void) {
  const notify = useNotification();
  const [params, setParams] = useSearchParams();
  const handledState = useRef<string | null>(null);

  useEffect(() => {
    const state = params.get("state");
    const code = params.get("code");
    const denied = params.has("error");
    if (!state || handledState.current === state || (!code && !denied)) return;

    const saved = sessionStorage.getItem(invitationKey);
    if (!saved) return;

    let invitation: PendingInvitation | null;
    try {
      invitation = JSON.parse(saved) as PendingInvitation | null;
    } catch {
      sessionStorage.removeItem(invitationKey);
      return;
    }
    if (invitation?.state !== state) return;

    handledState.current = state;
    sessionStorage.removeItem(invitationKey);
    const clean = new URLSearchParams(params);
    for (const key of ["code", "state", "error", "error_description", "error_uri"]) clean.delete(key);
    setParams(clean, { replace: true });

    const finish = async ({ projectId, invitationId }: PendingInvitation) => {
      try {
        if (denied || !code) throw new Error("Lời mời TeamflowX đã được lưu. GitHub chưa cấp quyền gửi lời mời vào repo.");
        const { ticket } = await groupsApi.exchangeGitHubSetup(code, state);
        const result = await groupsApi.sendGitHubInvitation(projectId, invitationId, ticket);
        notify(result.status === "sent" ? "Đã gửi lời mời GitHub." : "Tài khoản đã có quyền vào repo GitHub.", "success");
      } catch (cause) {
        notify(queryErrorMessage(cause), "error");
      } finally {
        showInvitations(projectId);
      }
    };

    void finish(invitation);
  }, [params, setParams, notify, showInvitations]);
}
