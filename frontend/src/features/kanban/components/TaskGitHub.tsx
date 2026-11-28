import { useState } from "react";
import { skipToken } from "@reduxjs/toolkit/query";
import { ExternalLink, GitPullRequest } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { queryErrorMessage } from "@/shared/api/base-api";
import { useGetTaskGitHubPullRequestQuery, useUpdateTaskDetailsMutation } from "../api/kanban-query";

const labels = { draft: "Bản nháp", open: "Đang mở", merged: "Đã merge", closed: "Đã đóng" };

export default function TaskGitHub({ taskId, boardId, url, canEdit }: {
  taskId: string;
  boardId: string;
  url: string | null;
  canEdit: boolean;
}) {
  const [draft, setDraft] = useState(url ?? "");
  const [save, mutation] = useUpdateTaskDetailsMutation();
  const details = useGetTaskGitHubPullRequestQuery(url ? { taskId, url } : skipToken, {
    refetchOnMountOrArgChange: true,
  });
  const request = details.currentData;

  return (
    <section aria-labelledby="task-github-heading" className="grid min-w-0 gap-3 rounded-xl border p-4">
      <h3 id="task-github-heading" className="flex items-center gap-2 font-semibold">
        <GitPullRequest className="size-4" aria-hidden="true" /> Pull request GitHub
      </h3>
      {url ? (
        <div className="grid gap-2 text-sm">
          <a href={url} target="_blank" rel="noreferrer" className="inline-flex w-fit max-w-full items-center gap-2 font-medium underline underline-offset-2 [overflow-wrap:anywhere]">
            {request ? `PR #${request.number} · ${request.title}` : "Mở pull request trên GitHub"}
            <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
          </a>
          {request && !details.isError && <p role="status">{labels[request.status]}</p>}
          {details.isFetching && <p role="status" className="text-muted-foreground">Đang lấy trạng thái PR…</p>}
          {details.isError && <p role="alert" className="text-destructive">{queryErrorMessage(details.error)}</p>}
          <Button type="button" size="sm" variant="outline" disabled={details.isFetching} className="justify-self-start" onClick={() => void details.refetch()}>
            Làm mới trạng thái
          </Button>
        </div>
      ) : <p className="text-sm text-muted-foreground">Chưa liên kết PR.</p>}
      {canEdit && (
        <form className="grid gap-2" onSubmit={(event) => {
          event.preventDefault();
          if (mutation.isLoading || draft.trim() === (url ?? "")) return;
          void save({ taskId, boardId, changes: { githubPullRequestUrl: draft.trim() || null } });
        }}>
          <label htmlFor="task-github-url" className="text-sm font-medium">URL pull request</label>
          <Input id="task-github-url" type="url" inputMode="url" maxLength={300} placeholder="https://github.com/owner/repo/pull/42" value={draft} disabled={mutation.isLoading} onChange={(event) => { setDraft(event.target.value); mutation.reset(); }} />
          {mutation.isError && <p role="alert" className="text-sm text-destructive">{queryErrorMessage(mutation.error)}</p>}
          <Button type="submit" size="sm" disabled={mutation.isLoading || draft.trim() === (url ?? "")} className="justify-self-end">
            {mutation.isLoading ? "Đang lưu…" : !draft.trim() && url ? "Gỡ liên kết" : "Lưu liên kết"}
          </Button>
        </form>
      )}
    </section>
  );
}
