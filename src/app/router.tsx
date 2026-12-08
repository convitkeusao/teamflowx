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
import RouteErrorBoundary from "./RouteErrorBoundary";

const LandingPage = lazy(loadLandingPage);
const DashboardPage = lazy(loadDashboardPage);
const InvitationPage = lazy(loadInvitationPage);
const AuthPage = lazy(loadAuthPage);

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

function AuthRoute() {
  useDocumentTitle("Đăng nhập");
  const { currentData, isSuccess } = useGetAccountQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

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
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<LandingRoute />} />
            <Route path="/home" element={<LandingRoute />} />
            <Route path="/auth" element={<AuthRoute />} />
            <Route path="/login" element={<LegacyAuthRedirect />} />
            <Route path="/register" element={<LegacyAuthRedirect />} />
            <Route path="/auth/callback" element={<TitledPage title="Xác thực đăng nhập"><AuthPage mode="callback" /></TitledPage>} />
            <Route path="/auth/mfa" element={<TitledPage title="Xác thực hai bước"><AuthPage mode="mfa" /></TitledPage>} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path={projectRoute} element={<DashboardPage />} />
            <Route path="/account" element={<DashboardPage />} />
            <Route path="/settings" element={<DashboardPage />} />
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
