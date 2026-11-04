import { Tooltip } from "@/components/ui/tooltip";
import type { ReactElement } from "react";

export default function DashboardMenuTooltip({
  label,
  enabled,
  container,
  children,
}: {
  label: string;
  enabled: boolean;
  container: HTMLElement | null;
  children: ReactElement;
}) {
  return (
    <Tooltip.Root open={enabled ? undefined : false} disableHoverableContent>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal container={container}>
        <Tooltip.Content
          side="right"
          sideOffset={10}
          collisionPadding={12}
          className="pointer-events-none z-50 max-w-56 rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs font-medium break-words text-popover-foreground shadow-sm"
        >
          {label}
          <Tooltip.Arrow className="fill-popover" />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
