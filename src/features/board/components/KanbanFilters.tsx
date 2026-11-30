import { Search, SlidersHorizontal } from "lucide-react";
import { Popover } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Member } from "@/features/projects";
import { emptyFilters, type BoardFilters } from "../store/kanban-entities";
import type { BoardLabel } from "../types/index";

const selectClass = "h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground outline-none transition-[border-color,box-shadow] focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";

export default function KanbanFilters({ filters, onChange, labels, members, disabled, labelsLoading, membersLoading }: {
  filters: BoardFilters;
  onChange: (filters: BoardFilters) => void;
  labels: BoardLabel[];
  members: Member[];
  disabled: boolean;
  labelsLoading: boolean;
  membersLoading: boolean;
}) {
  const activeCount = [filters.assignee, filters.label, filters.deadline].filter(Boolean).length;

  return (
    <div role="group" aria-label="Tìm và lọc công việc" className="flex min-w-0 flex-1 items-center gap-2">
      <label className="relative min-w-0 flex-1 sm:max-w-72">
        <span className="sr-only">Tìm công việc</span>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          type="search"
          placeholder="Tìm theo tên hoặc mã"
          className="h-8 pl-9"
          disabled={disabled}
          value={filters.search}
          onChange={(event) => onChange({ ...filters, search: event.target.value })}
        />
      </label>
      <Popover.Root>
        <Popover.Trigger asChild>
          <Button type="button" size="sm" variant={activeCount ? "secondary" : "outline"} disabled={disabled}>
            <SlidersHorizontal aria-hidden="true" /> Bộ lọc
            {activeCount > 0 && <span className="tabular-nums">{activeCount}</span>}
          </Button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content aria-label="Bộ lọc công việc" align="end" sideOffset={6} className="z-50 w-64 max-w-[calc(100vw-1rem)] border border-border bg-popover p-3 text-popover-foreground shadow-md">
            <fieldset disabled={disabled} className="grid gap-3">
              <legend className="sr-only">Lọc công việc</legend>
              <label className="grid gap-1 text-xs font-medium">
                Người phụ trách
                <select className={selectClass} value={filters.assignee} disabled={membersLoading} onChange={(event) => onChange({ ...filters, assignee: event.target.value })}>
                  <option value="">{membersLoading ? "Đang tải thành viên…" : "Tất cả"}</option>
                  <option value="unassigned">Chưa phân công</option>
                  {members.map(({ userId, user }) => <option key={userId} value={userId}>{user.fullName}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-xs font-medium">
                Nhãn công việc
                <select className={selectClass} value={filters.label} disabled={labelsLoading} onChange={(event) => onChange({ ...filters, label: event.target.value })}>
                  <option value="">{labelsLoading ? "Đang tải nhãn…" : "Tất cả"}</option>
                  {labels.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-xs font-medium">
                Hạn chót
                <select className={selectClass} value={filters.deadline} onChange={(event) => onChange({ ...filters, deadline: event.target.value as BoardFilters["deadline"] })}>
                  <option value="">Tất cả</option>
                  <option value="overdue">Quá hạn</option>
                  <option value="today">Hôm nay</option>
                  <option value="upcoming">Chưa đến hạn</option>
                  <option value="none">Chưa đặt hạn</option>
                </select>
              </label>
              {activeCount > 0 && (
                <Button type="button" size="xs" variant="ghost" className="justify-self-start" onClick={() => onChange({ ...emptyFilters, search: filters.search })}>Xóa bộ lọc</Button>
              )}
            </fieldset>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
