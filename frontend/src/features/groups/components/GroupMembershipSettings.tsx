import { Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/shared/components/ui/button";
import { useConfirmation } from "@/shared/components/ui/confirmation-dialog";
import { groupsApi } from "../api/groups-api";
import type { GroupsState } from "../hooks/useGroups";
import type { Group } from "../types";

type Props = Pick<
  GroupsState,
  "isOwner" | "busy" | "performGroupAction" | "groups" | "setGroups"
> & { selectedGroup: Group };

export default function GroupMembershipSettings({
  selectedGroup,
  isOwner,
  busy,
  performGroupAction,
  groups,
  setGroups,
}: Props) {
  const navigate = useNavigate();
  const confirm = useConfirmation();

  return (
    <div className="grid gap-4">
      {isOwner && (
        <section className="rounded-md border border-border bg-card p-4 sm:p-5">
          <h2 className="text-base font-semibold">Quy trình hoàn thành</h2>
          <label className="mt-3 flex w-fit items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              className="accent-primary"
              checked={selectedGroup.requireTaskReview ?? false}
              disabled={busy}
              aria-describedby="project-review-help"
              onChange={(event) => {
                const requireTaskReview = event.target.checked;
                void performGroupAction(async () => {
                  const updated = await groupsApi.update(selectedGroup.id, { requireTaskReview });
                  setGroups((current) => current.map((group) => group.id === updated.id ? { ...group, ...updated } : group));
                }, "Đã cập nhật quy trình hoàn thành.");
              }}
            />
            Yêu cầu duyệt trước khi hoàn thành
          </label>
          <p id="project-review-help" className="mt-2 text-sm text-muted-foreground">
            Công việc mới được đánh dấu hoàn thành sẽ chuyển sang Chờ duyệt. Chủ dự án có thể duyệt hoặc yêu cầu chỉnh sửa. Công việc đang chờ vẫn có thể được xử lý sau khi tắt tùy chọn.
          </p>
        </section>
      )}
      <section className={`flex flex-wrap items-center justify-between gap-4 rounded-md border p-4 sm:p-5 ${isOwner ? "border-destructive/30 bg-status-overdue-muted" : "border-border bg-card"}`}>
        <div>
          <h2 className="text-base font-semibold">{isOwner ? "Xóa dự án" : "Rời dự án"}</h2>
          <p className="mt-1.5 max-w-xl text-sm leading-5 text-muted-foreground">
            {isOwner
              ? "Thao tác này không thể hoàn tác."
              : "Bạn sẽ mất quyền truy cập vào bảng công việc của dự án."}
          </p>
        </div>
        {isOwner ? (
          <Button
            type="button"
            variant="destructive"
            disabled={busy}
            onClick={async () => {
              if (
                await confirm({
                  title: `Xóa dự án “${selectedGroup.name}”?`,
                  description: "Thao tác này không thể hoàn tác.",
                  actionLabel: "Xóa dự án",
                  requiredText: "delete",
                  destructive: true,
                })
              ) {
                void performGroupAction(
                  () => groupsApi.delete(selectedGroup.id),
                  "Đã xóa dự án.",
                ).then((deleted) => {
                  if (!deleted) return;
                  const remaining = groups.filter(
                    (group) => group.id !== selectedGroup.id,
                  );
                  setGroups(remaining);
                  navigate("/dashboard");
                });
              }
            }}
          >
            <Trash2 className="size-4" />
            Xóa dự án
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={async () => {
              if (await confirm({
                title: `Rời dự án “${selectedGroup.name}”?`,
                description: "Bạn sẽ mất quyền truy cập vào bảng công việc của dự án.",
                actionLabel: "Rời dự án",
              })) {
                void performGroupAction(
                  () => groupsApi.leave(selectedGroup.id),
                  "Bạn đã rời dự án.",
                ).then((left) => {
                  if (!left) return;
                  const remaining = groups.filter(
                    (group) => group.id !== selectedGroup.id,
                  );
                  setGroups(remaining);
                  navigate("/dashboard");
                });
              }
            }}
          >
            Rời dự án
          </Button>
        )}
      </section>
    </div>
  );
}
