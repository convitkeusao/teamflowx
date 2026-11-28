import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { CircleAlert } from "lucide-react";
import { isTaskOverdue, selectListRows, type KanbanLane } from "../../board/store/kanban-entities";

const rowHeight = 52;
const overscan = 4;
const rowLayout = "grid min-w-[42rem] grid-cols-[minmax(12rem,2fr)_minmax(7rem,1fr)_minmax(8rem,1fr)_7rem_7rem] items-center gap-3 px-3";
const dateFormat = new Intl.DateTimeFormat("vi", { dateStyle: "medium" });
const priorities = { LOW: "Thấp", MEDIUM: "Trung bình", HIGH: "Cao" };
const priorityClasses = {
  LOW: "text-status-backlog-foreground",
  MEDIUM: "text-status-progress-foreground",
  HIGH: "text-status-warning-foreground",
};

export default function KanbanList({ columns, now, onOpenTask }: {
  columns: KanbanLane[];
  now: number;
  onOpenTask: (id: string) => void;
}) {
  const rows = selectListRows(columns);
  const hasRows = rows.length > 0;
  const viewport = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef<number | null>(null);
  const [focusedId, setFocusedId] = useState<string>();
  const [activeId, setActiveId] = useState<string>();
  const [range, setRange] = useState({ top: 0, height: 0 });
  const visibleCount = Math.ceil(range.height / rowHeight) + 1;
  const first = Math.max(0, Math.min(Math.floor(range.top / rowHeight), rows.length - visibleCount) - overscan);
  const last = Math.min(rows.length, first + visibleCount + 2 * overscan);
  const indices = Array.from({ length: last - first }, (_, offset) => first + offset);
  const focusedIndex = focusedId ? rows.findIndex(({ task }) => task.id === focusedId) : -1;
  if (focusedIndex >= 0 && (focusedIndex < first || focusedIndex >= last)) {
    indices.push(focusedIndex);
    indices.sort((left, right) => left - right);
  }

  useLayoutEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const measure = () => setRange({ top: element.scrollTop, height: element.clientHeight });
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(element);
    return () => resize.disconnect();
  }, [hasRows]);

  useLayoutEffect(() => {
    const index = pendingFocus.current;
    if (index === null) return;
    const button = viewport.current?.querySelector<HTMLButtonElement>(`[data-row-button="${index}"]`);
    if (!button) return;
    pendingFocus.current = null;
    button.focus({ preventScroll: true });
  });

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = event.key === "ArrowDown" ? index + 1
      : event.key === "ArrowUp" ? index - 1
      : event.key === "Home" ? 0
      : event.key === "End" ? rows.length - 1
      : index;
    const element = viewport.current;
    if (next === index || next < 0 || next >= rows.length || !element) return;
    event.preventDefault();
    const button = element.querySelector<HTMLButtonElement>(`[data-row-button="${next}"]`);
    if (button) {
      button.focus();
    } else {
      pendingFocus.current = next;
      element.scrollTop = next * rowHeight;
      setRange({ top: element.scrollTop, height: element.clientHeight });
    }
  }

  if (!hasRows) return <p className="px-3 py-6 text-sm text-muted-foreground">Không có công việc để hiển thị.</p>;

  const activeIndex = rows.findIndex(({ task }) => task.id === activeId);
  const tabIndex = indices.includes(activeIndex) ? activeIndex : first;
  return (
    <div
      ref={viewport}
      role="table"
      aria-label="Danh sách công việc"
      aria-rowcount={rows.length + 1}
      className="mx-3 mb-3 h-[min(65dvh,36rem)] overflow-auto scroll-pt-10 rounded-md border border-border bg-background text-sm"
      onScroll={(event) => setRange({ top: event.currentTarget.scrollTop, height: event.currentTarget.clientHeight })}
    >
      <div role="row" aria-rowindex={1} className={`${rowLayout} sticky top-0 z-10 h-10 border-b bg-muted font-medium`}>
        {["Công việc", "Cột", "Người phụ trách", "Hạn chót", "Ưu tiên"].map((heading) => (
          <span key={heading} role="columnheader">{heading}</span>
        ))}
      </div>
      <div role="rowgroup" className="relative min-w-[42rem]" style={{ height: rows.length * rowHeight }}>
        {indices.map((index) => {
          const { task, columnName } = rows[index];
          return (
            <div
              key={task.id}
              role="row"
              aria-rowindex={index + 2}
              className={`${rowLayout} absolute inset-x-0 border-b`}
              style={{ top: index * rowHeight, height: rowHeight }}
            >
              <div role="cell" className="min-w-0">
                <button
                  type="button"
                  aria-haspopup="dialog"
                  data-row-button={index}
                  tabIndex={index === tabIndex ? 0 : -1}
                  className="block w-full truncate rounded-sm text-left font-medium hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                  title={task.title}
                  onFocus={() => { setFocusedId(task.id); setActiveId(task.id); }}
                  onBlur={() => setFocusedId(undefined)}
                  onKeyDown={(event) => navigate(event, index)}
                  onClick={() => onOpenTask(task.id)}
                >
                  {task.title}
                  {task.reviewPending && <span className="ml-2 text-xs text-status-warning-foreground">Chờ duyệt</span>}
                  {task.isCompleted && <span className="sr-only">, đã hoàn thành</span>}
                </button>
              </div>
              <span role="cell" className="truncate" title={columnName}>{columnName}</span>
              <span role="cell" className="truncate" title={task.assignee?.fullName}>{task.assignee?.fullName ?? "Chưa phân công"}</span>
              <span role="cell">
                {task.dueDate ? (
                  isTaskOverdue(task, now)
                    ? <span className="inline-flex items-center gap-1 rounded-full bg-status-overdue-muted px-2 py-1 font-medium text-status-overdue-foreground"><CircleAlert className="size-3.5" aria-hidden="true" /> Quá hạn · <time dateTime={task.dueDate}>{dateFormat.format(new Date(task.dueDate))}</time></span>
                    : <time dateTime={task.dueDate}>{dateFormat.format(new Date(task.dueDate))}</time>
                ) : "—"}
              </span>
              <span role="cell" className={`font-medium ${priorityClasses[task.priority]}`}>{priorities[task.priority]}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
