import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { AlertDialog } from "radix-ui";
import { useLocation } from "react-router-dom";
import { Button } from "./button";
import { Input } from "./input";

type Confirmation = {
  title: string;
  description: string;
  actionLabel: string;
  destructive?: boolean;
  requiredText?: string;
};

type Request = Confirmation & {
  locationKey: string;
  resolve: (confirmed: boolean) => void;
  opener: HTMLElement | null;
};

const ConfirmationContext = createContext<((options: Confirmation) => Promise<boolean>) | null>(null);

export function useConfirmation() {
  const confirm = useContext(ConfirmationContext);
  if (!confirm) throw new Error("ConfirmationProvider is required.");
  return confirm;
}

export function ConfirmationProvider({ children, container }: {
  children: ReactNode;
  container: HTMLElement | null;
}) {
  const { key } = useLocation();
  const pending = useRef<Request | null>(null);
  const [request, setRequest] = useState<Request | null>(null);
  const [confirmationText, setConfirmationText] = useState("");
  const canConfirm = request?.requiredText === undefined || confirmationText === request.requiredText;

  useEffect(() => {
    setRequest((current) => current?.locationKey === key ? current : null);
    return () => {
      pending.current?.resolve(false);
      pending.current = null;
    };
  }, [key]);

  function confirm(options: Confirmation) {
    if (pending.current) return Promise.resolve(false);
    setConfirmationText("");
    return new Promise<boolean>((resolve) => {
      const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      pending.current = { ...options, resolve, opener, locationKey: key };
      setRequest(pending.current);
    });
  }

  function finish(confirmed: boolean) {
    const current = pending.current;
    pending.current = null;
    setRequest(null);
    current?.resolve(confirmed);
  }

  return (
    <ConfirmationContext.Provider value={confirm}>
      {children}
      {request?.locationKey === key && (
        <AlertDialog.Root open onOpenChange={(open) => { if (!open) finish(false); }}>
          <AlertDialog.Portal container={container}>
            <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
            <AlertDialog.Content
              className="fixed top-1/2 left-1/2 z-50 grid w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 gap-4 rounded-md border border-border bg-popover p-4 text-popover-foreground shadow-lg shadow-black/10 sm:p-5"
              onCloseAutoFocus={(event) => {
                event.preventDefault();
                request.opener?.focus();
              }}
            >
              <AlertDialog.Title className="break-words text-lg font-semibold">{request.title}</AlertDialog.Title>
              <AlertDialog.Description className="break-words text-sm leading-5 text-muted-foreground">{request.description}</AlertDialog.Description>
              {request.requiredText !== undefined && (
                <label className="grid gap-2 text-sm font-medium">
                  <span>Nhập <code className="font-semibold">{request.requiredText}</code> để xác nhận.</span>
                  <Input
                    value={confirmationText}
                    onChange={(event) => setConfirmationText(event.target.value)}
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                  />
                </label>
              )}
              <div className="flex flex-wrap justify-end gap-2">
                <AlertDialog.Cancel asChild>
                  <Button type="button" variant="outline">Hủy</Button>
                </AlertDialog.Cancel>
                <AlertDialog.Action asChild>
                  <Button type="button" variant={request.destructive ? "destructive" : "default"} disabled={!canConfirm} onClick={() => { if (canConfirm) finish(true); }}>
                    {request.actionLabel}
                  </Button>
                </AlertDialog.Action>
              </div>
            </AlertDialog.Content>
          </AlertDialog.Portal>
        </AlertDialog.Root>
      )}
    </ConfirmationContext.Provider>
  );
}
