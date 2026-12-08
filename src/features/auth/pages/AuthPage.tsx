
import { useSearchParams } from "react-router-dom";
import AuthScreen from "../components/AuthScreen";
import type { AuthMode } from "../types";
import TeamflowWorm from "@/components/layout/TeamflowWorm";
import "../styles/auth.css";

export default function AuthPage({ mode = "email" }: { mode?: AuthMode }) {
  const [params] = useSearchParams();
  const callbackError = mode === "callback" ? params.get("error") : null;
  const initialEmail = mode === "email" ? params.get("email") ?? "" : "";

  return (
    <div className="auth-page">
      <main className="auth-main">
        <div className="auth-content">
          <AuthScreen
            key={`${mode}:${callbackError ?? ""}:${initialEmail}`}
            mode={mode}
            callbackError={callbackError}
            initialEmail={initialEmail}
          />
        </div>
      </main>
      <footer className="auth-footer" aria-label="TeamflowX">
        <TeamflowWorm className="auth-footer-worm" />
      </footer>
    </div>
  );
}
