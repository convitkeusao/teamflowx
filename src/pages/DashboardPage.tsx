import { ConfirmationProvider } from "@/components/ui/confirmation-dialog";
import { NotificationBox } from "@/components/ui/notification-box";
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Menu, PanelLeftClose, PanelLeftOpen, Search, X } from "lucide-react";
import { BoardLoading, LoadingRows, Skeleton } from "@/components/ui/loading-skeleton";
import { Tooltip } from "@/components/ui/tooltip";
import { useLocation, useMatch } from "react-router-dom";
import { GroupsOverview, loadGroupDetails, roleName, useGroups } from "@/features/projects";
import Brand from "@/components/layout/Brand";
import SiteFooterBottom from "@/components/layout/SiteFooterBottom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DashboardAccountMenu } from "@/features/dashboard";
import { DashboardMenuTooltip } from "@/features/dashboard";
import { DashboardSidebar } from "@/features/dashboard";
import { useDashboard } from "@/features/dashboard";
import "@/styles/dashboard.css";
import { useDocumentTitle } from "@/hooks/use-document-title";
import { loadMyTasksPage, useDueSoonNotification } from "@/features/my-tasks";
import { projectRoute } from "@/app/project-path";

const loadAccountPage = () => import("@/features/profile/pages/AccountPage");
const AccountPage = lazy(loadAccountPage);
const GroupDetails = lazy(loadGroupDetails);
const MyTasksPage = lazy(loadMyTasksPage);

const projectTabTitle = {
  boards: "Bảng dự án",
  overview: "Tổng quan",
  members: "Thành viên",
  tags: "Nhãn thành viên",
  activity: "Nhật ký hoạt động",
  settings: "Cài đặt dự án",
};

export default function DashboardPage() {
  const { pathname } = useLocation();
  const isProjectRoute = useMatch(projectRoute) !== null;
  const [menuOpen, setMenuOpen] = useState(() => window.matchMedia("(min-width: 64rem)").matches);
  const [projectSearch, setProjectSearch] = useState("");
  const [myTasksPath, setMyTasksPath] = useState<string | null>(null);
  const myTasksOpen = myTasksPath === pathname;
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLElement>(null);
  const {
    accountOpen,
    dashboardRoot,
    setDashboardRoot,
    user,
    loading: dashboardLoading,
    error: dashboardError,
    retryAccount,
    signOut,
  } = useDashboard();
  const groupState = useGroups(!accountOpen);
  useEffect(() => {
    // Start the route's download while its account and project requests are in flight.
    if (accountOpen) void loadAccountPage().catch(() => {});
    else if (isProjectRoute) void loadGroupDetails().catch(() => {});
  }, [accountOpen, isProjectRoute]);
  useDueSoonNotification(user?.id);
  const {
    groups,
    selectedGroup,
    loading,
    busy,
    error: groupError,
    groupName,
    showCreateGroup,
    setGroupName,
    setShowCreateGroup,
    createGroup,
    selectGroup,
  } = groupState;
  const showGroups = !accountOpen;
  const showProjectMenu = showGroups && !dashboardLoading && selectedGroup !== null;
  const pendingProject = showGroups && isProjectRoute && (dashboardLoading || (!selectedGroup && loading));
  const showBoardCanvas = pendingProject || (showProjectMenu && !myTasksOpen && groupState.tab === "boards");
  const showProjectOverview = showGroups && !myTasksOpen && selectedGroup === null && !isProjectRoute;
  const creatingGroup = showGroups && !myTasksOpen && !selectedGroup && showCreateGroup;
  const error = dashboardError || (showGroups && !creatingGroup ? groupError : "");
  useDocumentTitle(
    accountOpen ? "Tài khoản" : myTasksOpen ? "Việc của tôi"
      : selectedGroup ? `${projectTabTitle[groupState.tab]} · ${selectedGroup.name}`
      : "Dự án",
  );

  useLayoutEffect(() => {
    contentRef.current?.scrollTo(0, 0);
  }, [pathname, groupState.tab]);

  function closeMenuOnMobile() {
    if (!window.matchMedia("(min-width: 64rem)").matches) {
      setMenuOpen(false);
      contentRef.current?.focus({ preventScroll: true });
    }
  }

  return (
    <main
      ref={setDashboardRoot}
      className="dashboard-page flex h-dvh flex-col overflow-hidden bg-background text-foreground"
      onKeyDown={(event) => {
        if (event.key === "Escape" && menuOpen && !window.matchMedia("(min-width: 64rem)").matches) {
          setMenuOpen(false);
          menuToggleRef.current?.focus();
        }
      }}
    >
      <ConfirmationProvider container={dashboardRoot}>
        <header className="shrink-0 border-b border-border bg-card">
          <div className={`flex ${showProjectOverview ? "min-h-14 flex-wrap sm:grid sm:h-14 sm:grid-cols-[minmax(max-content,1fr)_minmax(0,28rem)_minmax(max-content,1fr)]" : "h-14"} items-center justify-between gap-3 px-4 py-1.5 sm:px-5 [@media(max-height:480px)]:min-h-12`}>
            <div className="flex shrink-0 items-center justify-self-start gap-1.5">
              {showProjectMenu && (
                <Button
                  ref={menuToggleRef}
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-10 lg:hidden"
                  aria-controls="dashboard-menu"
                  aria-expanded={menuOpen}
                  aria-label={menuOpen ? "Đóng menu dự án" : "Mở menu dự án"}
                  onClick={() => setMenuOpen((open) => !open)}
                >
                  {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
                </Button>
              )}
              <Brand to="/dashboard" onClick={closeMenuOnMobile} />
            </div>
            {showProjectOverview && (
              <div className="relative order-3 min-w-0 basis-full flex-1 sm:order-none sm:basis-auto">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  type="search"
                  aria-label="Tìm dự án"
                  placeholder="Tìm dự án…"
                  className="pl-8"
                  value={projectSearch}
                  onChange={(event) => setProjectSearch(event.target.value)}
                />
              </div>
            )}
            <div className="ml-auto flex shrink-0 items-center justify-self-end gap-1.5">
              {dashboardLoading ? <div aria-hidden="true" className="flex min-h-11 items-center gap-2 px-1.5">
                <Skeleton className="size-7 shrink-0 rounded-full" />
                <Skeleton className="hidden h-3 w-24 sm:block" />
                <Skeleton className="size-3 shrink-0" />
              </div> : <DashboardAccountMenu
                user={user}
                dashboardRoot={dashboardRoot}
                accountOpen={accountOpen}
                signOut={signOut}
                onNavigate={closeMenuOnMobile}
              />}
            </div>
          </div>
        </header>

        <div className="relative flex min-h-0 w-full flex-1">
          {pendingProject && <div aria-hidden="true" className={`hidden shrink-0 space-y-3 border-r border-sidebar-border bg-sidebar p-3 lg:block ${menuOpen ? "w-56" : "w-14"}`}>
            {[0, 1, 2, 3].map((row) => <Skeleton key={row} className="h-8 w-full" />)}
          </div>}
          {showProjectMenu && menuOpen && (
            <div aria-hidden="true" className="absolute inset-0 z-10 touch-none bg-black/25 lg:hidden" onClick={closeMenuOnMobile} />
          )}
          {showProjectMenu && (
            <Tooltip.Provider delayDuration={250}>
              <div
                className={`flex min-h-0 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground [@media(max-height:480px)]:py-1 ${menuOpen
                  ? "absolute inset-y-0 left-0 z-20 w-56 max-w-[85vw] p-3 shadow-sm lg:static lg:z-auto lg:max-w-none lg:shadow-none"
                  : "hidden w-14 p-2 lg:flex"
                  }`}
              >
                <div id="dashboard-menu" className="min-h-0 flex-1 overflow-y-auto">
                  <DashboardSidebar
                    groupState={groupState}
                    portalContainer={dashboardRoot}
                    onNavigate={closeMenuOnMobile}
                    compact={!menuOpen}
                    myTasksOpen={myTasksOpen}
                    onSelectMyTasks={() => setMyTasksPath(pathname)}
                    onSelectProjectSection={() => setMyTasksPath(null)}
                  />
                </div>
                <div className="flex shrink-0 justify-center border-t border-sidebar-border pt-2">
                  <DashboardMenuTooltip label="Mở menu" enabled={!menuOpen} container={dashboardRoot}>
                    <Button
                      type="button"
                      size={menuOpen ? "sm" : "icon-sm"}
                      variant="ghost"
                      className={menuOpen ? "w-full justify-start text-[11px]" : undefined}
                      aria-controls="dashboard-menu"
                      aria-expanded={menuOpen}
                      aria-label={menuOpen ? "Thu" : "Mở"}
                      onClick={() => setMenuOpen((open) => !open)}
                    >
                      {menuOpen ? <PanelLeftClose aria-hidden="true" /> : <PanelLeftOpen aria-hidden="true" />}
                      {menuOpen && "Thu"}
                    </Button>
                  </DashboardMenuTooltip>
                </div>
              </div>
            </Tooltip.Provider>
          )}

          <section
            ref={contentRef}
            tabIndex={0}
            aria-label="Nội dung Dashboard"
            className={`min-h-0 min-w-0 flex-1 overflow-auto overscroll-contain [scrollbar-gutter:stable] ${showProjectOverview
              ? "bg-muted/40 px-4 py-5 sm:px-6 sm:py-7"
              : showBoardCanvas
                ? "flex flex-col bg-muted"
                : "bg-muted/30 px-4 py-5 sm:px-6 sm:py-7"
              }`}
          >
            <Suspense fallback={showBoardCanvas ? <BoardLoading /> : <LoadingRows label="Đang tải nội dung…" />}>
              {accountOpen ? (
                dashboardLoading ? <LoadingRows label="Đang tải tài khoản…" /> : user ? <AccountPage user={user} /> : dashboardError && (
                  <div className="mx-auto grid w-full max-w-6xl justify-items-start gap-3">
                    <h1 className="text-2xl font-semibold tracking-tight">Tài khoản</h1>
                    <p role="alert" className="text-sm text-destructive">{dashboardError}</p>
                    <Button type="button" variant="outline" onClick={retryAccount}>Thử lại</Button>
                  </div>
                )
              ) : myTasksOpen ? (
                <MyTasksPage groups={groups} portalContainer={dashboardRoot} />
              ) : pendingProject ? (
                <BoardLoading />
              ) : !selectedGroup ? (
                <GroupsOverview
                  groups={groups}
                  search={projectSearch}
                  onSearchChange={setProjectSearch}
                  roleName={roleName}
                  busy={busy}
                  groupName={groupName}
                  showCreateGroup={showCreateGroup}
                  portalContainer={dashboardRoot}
                  error={groupError}
                  loading={loading || dashboardLoading}
                  listError={groupState.listError}
                  onRetry={groupState.retryGroups}
                  onGroupNameChange={setGroupName}
                  onShowCreateGroup={setShowCreateGroup}
                  onCreateGroup={createGroup}
                  onSelectGroup={selectGroup}
                />
              ) : (
                <GroupDetails
                  groupState={groupState}
                  selectedGroup={selectedGroup}
                />
              )}
            </Suspense>
          </section>
        </div>
        {!showProjectMenu && !pendingProject && (
          <footer className="shrink-0 border-t border-border bg-card px-4 sm:px-6">
            <div className="mx-auto max-w-7xl">
              <SiteFooterBottom />
            </div>
          </footer>
        )}
      </ConfirmationProvider>
      {error && (
        <aside aria-label="Thông báo" className="pointer-events-none fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-40 grid justify-items-center px-4 [&>*]:pointer-events-auto">
          <NotificationBox key={error} tone="error" message={error} autoHideMs={5000} />
        </aside>
      )}
    </main>
  );
}
