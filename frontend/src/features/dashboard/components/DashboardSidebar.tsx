import { ChartColumn, History, LayoutDashboard, ListTodo, Settings, Tag, Users } from "lucide-react";
import type { GroupsState } from "@/features/projects/hooks/useGroups";
import DashboardMenuTooltip from "./DashboardMenuTooltip";

const row = "flex min-h-9 w-full items-center gap-3 rounded-md border-l-2 border-transparent px-2.5 text-left text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground [@media(max-height:480px)]:min-h-8 [@media(max-height:480px)]:py-1";

const groupItems = [
  { tab: "boards", label: "Bảng dự án", icon: LayoutDashboard },
  { tab: "overview", label: "Tổng quan", icon: ChartColumn },
  { tab: "members", label: "Thành viên", icon: Users },
  { tab: "tags", label: "Nhãn thành viên", icon: Tag },
  { tab: "activity", label: "Nhật ký hoạt động", icon: History },
  { tab: "settings", label: "Cài đặt dự án", icon: Settings },
] as const;

export default function DashboardSidebar({ groupState, portalContainer, onNavigate, compact, myTasksOpen, onSelectMyTasks, onSelectProjectSection }: {
  groupState: GroupsState;
  portalContainer: HTMLElement | null;
  onNavigate: () => void;
  compact: boolean;
  myTasksOpen: boolean;
  onSelectMyTasks: () => void;
  onSelectProjectSection: () => void;
}) {
  const { selectedGroup, tab, setTab } = groupState;
  const navRow = compact ? `${row} justify-center` : `${row} px-2`;

  return (
    <aside className="min-w-0">
      <nav aria-label="Không gian làm việc">
        <div className="space-y-0.5 [@media(max-height:480px)]:space-y-0">
          {groupItems.map(({ tab: target, label, icon: Icon }) => (
            <DashboardMenuTooltip key={target} label={label} enabled={compact} container={portalContainer}>
              <button
                type="button"
                disabled={!selectedGroup}
                aria-current={!myTasksOpen && selectedGroup && tab === target ? "page" : undefined}
                onClick={() => {
                  onSelectProjectSection();
                  setTab(target);
                  onNavigate();
                }}
                className={`${navRow} disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent`}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span className={compact ? "sr-only" : "text-sm leading-5 font-medium"}>{label}</span>
              </button>
            </DashboardMenuTooltip>
          ))}
        </div>
        <div className="mt-2 border-t border-sidebar-border pt-2">
          <DashboardMenuTooltip label="Việc của tôi" enabled={compact} container={portalContainer}>
            <button
              type="button"
              aria-current={myTasksOpen ? "page" : undefined}
              onClick={() => {
                onSelectMyTasks();
                onNavigate();
              }}
              className={navRow}
            >
              <ListTodo className="size-4 shrink-0" aria-hidden="true" />
              <span className={compact ? "sr-only" : "text-sm leading-5 font-medium"}>Việc của tôi</span>
            </button>
          </DashboardMenuTooltip>
        </div>
      </nav>
    </aside>
  );
}
