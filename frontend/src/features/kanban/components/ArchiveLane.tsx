import { useDroppable } from "@dnd-kit/core";
import { Archive, ArrowRight, LoaderCircle } from "lucide-react";
import { Button } from "@/shared/components/ui/button";

export default function ArchiveLane({ canEdit, disabled, saving, onOpen }: {
  canEdit: boolean;
  disabled: boolean;
  saving: boolean;
  onOpen: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: "board-archive-drop-zone",
    data: { kind: "archive", name: "cột lưu trữ" },
    disabled: !canEdit || disabled,
  });

  return (
    <section ref={setNodeRef} aria-label="Cột lưu trữ" className={`grid w-[min(18rem,86vw)] shrink-0 gap-3 border border-dashed p-3 transition-colors ${isOver ? "border-primary bg-accent ring-2 ring-primary/20" : "border-border bg-card/85"}`}>
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        {saving ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Archive className="size-4 text-muted-foreground" aria-hidden="true" />}
        Lưu trữ
      </h2>
      {canEdit && <p className="grid min-h-12 items-center border-t border-border pt-2 text-xs text-muted-foreground">
        {saving ? "Đang lưu trữ công việc…" : "Thả công việc vào đây để lưu trữ."}
      </p>}
      <Button type="button" size="sm" variant="ghost" className="justify-start px-0" onClick={onOpen}>
        Xem kho lưu trữ <ArrowRight aria-hidden="true" />
      </Button>
    </section>
  );
}
