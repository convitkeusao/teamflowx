
import { useSearchParams } from "react-router-dom";
import { AuthScreen } from "@/features/auth";
import type { AuthMode } from "@/features/auth";
import ActivityGridBackground from "@/components/ui/activity-grid-background";
import SiteFooter from "@/components/layout/SiteFooter";
import "@/features/landing/styles/landing.css";
import "@/features/auth/styles/auth.css";

export default function AuthPage({ mode = "email" }: { mode?: AuthMode }) {
  const [params] = useSearchParams();
  const callbackError = mode === "callback" ? params.get("error") : null;
  const initialEmail = mode === "email" ? params.get("email") ?? "" : "";

  return (
    <div className="landing-page auth-page">
      <main className="auth-main">
        <ActivityGridBackground className="auth-activity-background" trackPointerOnParent />
        <div className="auth-content">
          <AuthScreen
            key={`${mode}:${callbackError ?? ""}:${initialEmail}`}
            mode={mode}
            callbackError={callbackError}
            initialEmail={initialEmail}
          />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
