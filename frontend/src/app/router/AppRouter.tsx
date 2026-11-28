import { lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import LandingPage from "@/features/landing/pages/LandingPage";
import { useGetAccountQuery } from "@/features/profile/api/account-query";
import NotFoundPage from "./NotFoundPage";
import { projectRoute } from "./project-path";
import { useDocumentTitle } from "@/shared/hooks/use-document-title";

const AuthPage = lazy(() => import("@/features/auth/pages/AuthPage"));
const DashboardPage = lazy(() => import("@/features/dashboard/pages/DashboardPage"));
const InvitationPage = lazy(() => import("@/features/invitations/pages/InvitationPage"));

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
  return <div role="status" className="grid min-h-dvh place-items-center bg-background text-sm text-muted-foreground">Đang tải…</div>;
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
    </BrowserRouter>
  );
}
