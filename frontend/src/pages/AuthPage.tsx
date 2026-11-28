
import { useSearchParams } from "react-router-dom";
import AuthScreen from "../features/auth/components/AuthScreen";
import type { AuthMode } from "../features/auth/types";
import ActivityGridBackground from "@/components/ui/activity-grid-background";
import SiteFooterBottom from "@/components/layout/SiteFooterBottom";
import "@/features/landing/styles/landing.css";
import "../features/auth/styles/auth.css";

export default function AuthPage({ mode = "email" }: { mode?: AuthMode }) {
  const [params] = useSearchParams();
  const callbackError = mode === "callback" ? params.get("error") : null;
  const initialEmail = mode === "email" ? params.get("email") ?? "" : "";

  return (
    <div className="landing-page auth-page">
      <main className="auth-main">
        <ActivityGridBackground className="auth-activity-background" />
        <div className="auth-content">
          <AuthScreen
            key={`${mode}:${callbackError ?? ""}:${initialEmail}`}
            mode={mode}
            callbackError={callbackError}
            initialEmail={initialEmail}
          />
        </div>
      </main>
      <footer className="landing-footer border-t px-5 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <SiteFooterBottom />
        </div>
      </footer>
    </div>
  );
}
