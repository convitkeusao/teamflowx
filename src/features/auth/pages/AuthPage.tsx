
import { useSearchParams } from "react-router-dom";
import AuthScreen from "../components/AuthScreen";
import type { AuthMode } from "../types";
import "../styles/auth.css";

export default function AuthPage({ mode = "email" }: { mode?: AuthMode }) {
  const [params] = useSearchParams();
  const callbackError = mode === "callback" ? params.get("error") : null;
  const initialEmail = mode === "email" ? params.get("email") ?? "" : "";
  const autoRequestOtp = mode === "email" && params.get("autoOtp") === "1";

  return (
    <div className="auth-page">
      <main className="auth-main">
        <div className="auth-content">
          <AuthScreen
            key={`${mode}:${callbackError ?? ""}:${initialEmail}`}
            mode={mode}
            callbackError={callbackError}
            initialEmail={initialEmail}
            autoRequestOtp={autoRequestOtp}
          />
        </div>
      </main>
    </div>
  );
}
