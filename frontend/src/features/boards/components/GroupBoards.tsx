import { NotificationBox } from "@/shared/components/ui/notification-box";
import { LayoutDashboard, LoaderCircle, Search } from "lucide-react";
import { Input } from "@/shared/components/ui/input";
import KanbanBoard from "@/features/kanban/components/KanbanBoard";
import { useGroupBoards } from "../hooks/useGroupBoards";

export default function GroupBoards({
  groupId,
  canEdit,
  canDelete,
  requireTaskReview,
}: {
  groupId: string;
  canEdit: boolean;
  canDelete: boolean;
  requireTaskReview?: boolean;
}) {
  const {
    boardSearch,
    setBoardSearch,
    boards,
    visibleBoards,
    selectedBoardId,
    setSelectedBoardId,
    selectedBoard,
    loading,
    error,
  } = useGroupBoards(groupId);

  const header = !canEdit ? (
    <div className="flex min-h-10 items-center justify-end border-b border-border bg-card px-4 sm:px-5">
      <span className="border border-border bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">Chỉ xem</span>
    </div>
  ) : null;

  if (loading) {
    return (
      <>
        {header}
        <div
          className="grid min-h-48 place-items-center"
          role="status"
          aria-label="Đang tải bảng công việc"
        >
          <LoaderCircle
            className="size-5 animate-spin text-muted-foreground"
            aria-hidden="true"
          />
        </div>
      </>
    );
  }

  const content = (
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      {error && <NotificationBox key={`error-${error}`} tone="error" message={error} />}
      {boards.length > 1 && (
          <label className="relative mx-4 mt-3 block max-w-64">
            <Search
              className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              aria-label="Tìm bảng công việc"
              placeholder="Tìm bảng..."
              className="pl-9"
              value={boardSearch}
              onChange={(event) => setBoardSearch(event.target.value)}
            />
          </label>
      )}

      {boards.length ? (
        <>
          {boards.length > 1 && visibleBoards.length > 0 && (
          <div className="flex gap-4 overflow-x-auto border-b border-border px-4" role="group" aria-label="Chọn bảng công việc">
            {visibleBoards.map((board) => (
              <button
                type="button"
                key={board.id}
                onClick={() => setSelectedBoardId(board.id)}
                aria-pressed={board.id === selectedBoardId}
                title={board.description || board.name}
                className={`flex min-h-9 max-w-60 shrink-0 items-center gap-2 border-b-2 px-1 py-2 text-left text-sm transition-colors hover:text-foreground ${
                  board.id === selectedBoardId
                    ? "border-primary font-semibold text-foreground"
                    : "border-transparent text-muted-foreground"
                }`}
              >
                <LayoutDashboard className="size-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0 truncate font-medium">{board.name}</span>
              </button>
            ))}
          </div>
          )}

          {!visibleBoards.length && (
            <p
              role="status"
              className="px-4 text-sm text-muted-foreground"
            >
              Không tìm thấy bảng phù hợp.
            </p>
          )}
          {selectedBoard && (
            <KanbanBoard
              key={selectedBoard.id}
              boardId={selectedBoard.id}
              groupId={groupId}
              name={selectedBoard.name}
              canEdit={canEdit}
              canDelete={canDelete}
              requireTaskReview={requireTaskReview}
              columnsLocked={selectedBoard.columnsLocked}
            />
          )}
        </>
      ) : (
        <div className="m-4 rounded-md border border-border bg-card px-6 py-10 text-center">
          <LayoutDashboard className="mx-auto mb-3 size-7 text-muted-foreground" />
          <h2 className="text-base font-semibold">Chưa có bảng</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Bảng sẽ xuất hiện sau khi dự án được khởi tạo.
          </p>
        </div>
      )}
    </div>
  );

  return (
    <>
      {header}
      {content}
    </>
  );
}
