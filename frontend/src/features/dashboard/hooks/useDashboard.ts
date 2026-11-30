import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useGetAccountQuery } from "@/features/profile";
import { queryErrorMessage } from "@/lib/base-api";
import { api } from "@/lib/http";

export function useDashboard() {
  const { pathname } = useLocation();
  const accountOpen = /^\/(account|settings)\/?$/i.test(pathname);
  const [dashboardRoot, setDashboardRoot] = useState<HTMLElement | null>(null);
  const account = useGetAccountQuery();
  const user = account.currentData?.user ?? null;
  const [error, setError] = useState("");

  useEffect(() => {
    const error = account.error;
    if (error && "status" in error && error.status === 401)
      window.location.replace("/auth");
  }, [account.error]);

  const signOut = async () => {
    try {
      await api("/auth/logout", { method: "POST" });
      window.location.replace("/");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể đăng xuất.");
    }
  };

  return {
    accountOpen,
    dashboardRoot,
    setDashboardRoot,
    user,
    loading: account.isLoading,
    retryAccount: () => void account.refetch(),
    error: error || (account.error ? queryErrorMessage(account.error) : ""),
    setError,
    signOut,
  };
}

export type DashboardState = ReturnType<typeof useDashboard>;
