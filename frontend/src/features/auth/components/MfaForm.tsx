import { ArrowRight, Loader2 } from "lucide-react";
import { useEffect, useRef, type FormEvent } from "react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";

type Props = {
  code: string;
  busy: boolean;
  error?: string;
  onCodeChange: (code: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export default function MfaForm({
  code,
  busy,
  error,
  onCodeChange,
  onSubmit,
}: Props) {
  const codeInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!busy) codeInput.current?.focus();
  }, [busy]);

  return (
    <div>
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="mfa-code" className="text-foreground">Mã xác thực</Label>
          <Input
            id="mfa-code"
            ref={codeInput}
            type="text"
            autoComplete="one-time-code"
            maxLength={32}
            value={code}
            onChange={(event) => onCodeChange(event.target.value)}
            required
            readOnly={busy}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "mfa-field-error" : undefined}
            className="h-10 rounded-md bg-background text-sm text-foreground"
          />
        </div>
        {error && <p id="mfa-field-error" role="alert" className="text-sm text-destructive">{error}</p>}
        <Button
          type="submit"
          className="w-full font-semibold"
          disabled={busy || !code.trim()}
        >
          {busy ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" />
              Đang xác thực...
            </>
          ) : (
            <>
              Hoàn tất đăng nhập <ArrowRight className="ml-2 size-4" />
            </>
          )}
        </Button>
      </form>
    </div>
  );
}
