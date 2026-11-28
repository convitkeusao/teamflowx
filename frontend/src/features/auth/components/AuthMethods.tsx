import { Button } from "@/shared/components/ui/button";
import type { OAuthProvider } from "@/shared/api/api";
import googleMark from "@/shared/assets/google.svg";

function GitHubMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 fill-current">
      <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.1c-3.1.67-3.75-1.32-3.75-1.32-.5-1.28-1.24-1.62-1.24-1.62-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15 1 1.7 2.61 1.21 3.25.93.1-.72.39-1.21.71-1.49-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.15a10.6 10.6 0 0 1 5.55 0c2.11-1.45 3.04-1.15 3.04-1.15.61 1.54.23 2.68.12 2.96.71.78 1.14 1.78 1.14 3.01 0 4.29-2.61 5.23-5.1 5.5.4.35.76 1.03.76 2.08v3.06c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />
    </svg>
  );
}

export default function AuthMethods({ busy, onSelect }: { busy: boolean; onSelect: (provider: OAuthProvider) => void }) {
  return (
    <div className="mt-5">
      <div className="mb-4 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        hoặc
        <span className="h-px flex-1 bg-border" />
      </div>
      <div className="grid gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          className="w-full gap-2 rounded-sm"
          onClick={() => onSelect("google")}
        >
          <img src={googleMark} alt="" width={18} height={18} className="shrink-0" />
          Tiếp tục với Google
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          className="auth-github-button w-full gap-2 rounded-sm"
          onClick={() => onSelect("github")}
        >
          <GitHubMark />
          Tiếp tục với GitHub
        </Button>
      </div>
    </div>
  );
}
