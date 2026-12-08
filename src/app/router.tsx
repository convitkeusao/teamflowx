import { lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { loadAuthPage } from "@/features/auth";
import { loadDashboardPage } from "@/features/dashboard";
import { loadInvitationPage } from "@/features/invitations";
import { loadLandingPage } from "@/features/landing";
import { useGetAccountQuery } from "@/features/profile";
import NotFoundPage from "../pages/NotFoundPage";
import { projectRoute } from "./project-path";
import { useDocumentTitle } from "@/hooks/use-document-title";
import { LoadingSkeleton, Skeleton } from "@/components/ui/loading-skeleton";
import RouteErrorBoundary from "./RouteErrorBoundary";

const AuthPage = lazy(loadAuthPage);
const LandingPage = lazy(loadLandingPage);
const DashboardPage = lazy(loadDashboardPage);
const InvitationPage = lazy(loadInvitationPage);

function LegacyProjectRedirect() {
  const { pathname, search, hash } = useLocation();
  const projectId = pathname.split("/")[2];
  return <Navigate replace to={{ pathname: projectId ? `/project/${projectId}` : "/dashboard", search, hash }} />;
}

function LegacyInvitationRedirect() {
  const { search, hash } = useLocation();
  return <Navigate replace to={{ pathname: "/accept-project-invitation", search, hash }} />;
}

function LandingRoute() {
  useDocumentTitle("Quản lý công việc");
  const { search, hash } = useLocation();
  const params = new URLSearchParams(search);
  const auth = params.get("auth");
  if (auth !== "login" && auth !== "callback" && auth !== "mfa") return <LandingPage />;

  params.delete("auth");
  const pathname = auth === "login" ? "/auth" : `/auth/${auth}`;
  return <Navigate replace to={{ pathname, search: params.toString(), hash }} />;
}

function LegacyAuthRedirect() {
  const { search, hash } = useLocation();
  return <Navigate replace to={{ pathname: "/auth", search, hash }} />;
}

function RouteLoading() {
  return (
    <div className="min-h-dvh bg-background">
      <LoadingSkeleton label="Đang tải trang…" className="mx-auto grid max-w-6xl gap-4 px-4 py-6 sm:px-6">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-3 w-56 max-w-full" />
        <Skeleton className="h-36 w-full" />
      </LoadingSkeleton>
    </div>
  );
}

function AuthRoute() {
  useDocumentTitle("Đăng nhập");
  const { currentData, isFetching, isSuccess } = useGetAccountQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  if (isFetching) return <RouteLoading />;
  if (isSuccess && currentData?.user) return <Navigate replace to="/dashboard" />;
  return <AuthPage />;
}

function TitledPage({ title, children }: { title: string; children: ReactNode }) {
  useDocumentTitle(title);
  return children;
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <RouteErrorBoundary>
        <Suspense fallback={<RouteLoading />}>
          <Routes>
            <Route path="/" element={<LandingRoute />} />
            <Route path="/home" element={<LandingRoute />} />
            <Route path="/auth" element={<AuthRoute />} />
            <Route path="/login" element={<LegacyAuthRedirect />} />
            <Route path="/register" element={<LegacyAuthRedirect />} />
            <Route path="/auth/callback" element={<TitledPage title="Xác thực đăng nhập"><AuthPage mode="callback" /></TitledPage>} />
            <Route path="/auth/mfa" element={<TitledPage title="Xác thực hai bước"><AuthPage mode="mfa" /></TitledPage>} />
            <Route element={<DashboardPage />}>
              <Route path="/dashboard" />
              <Route path={projectRoute} />
              <Route path="/account" />
              <Route path="/settings" />
            </Route>
            <Route path="/my-tasks" element={<Navigate replace to="/dashboard" />} />
            <Route path="/dashboard/:groupId" element={<LegacyProjectRedirect />} />
            <Route path="/groups/*" element={<LegacyProjectRedirect />} />
            <Route
              path="/accept-invitation"
              element={<LegacyInvitationRedirect />}
            />
            <Route
              path="/accept-project-invitation"
              element={<TitledPage title="Lời mời tham gia dự án"><InvitationPage /></TitledPage>}
            />
            <Route
              path="/accept-group-invitation"
              element={<LegacyInvitationRedirect />}
            />
            <Route path="*" element={<TitledPage title="Không tìm thấy trang"><NotFoundPage /></TitledPage>} />
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
    </BrowserRouter>
  );
}
