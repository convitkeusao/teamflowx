import { Button } from "./button";

export function PageControls({ page, totalPages, busy, onChange }: {
  page: number;
  totalPages: number;
  busy: boolean;
  onChange: (page: number) => void;
}) {
  if (page === 1 && totalPages <= 1) return null;
  return (
    <nav aria-label="Phân trang" className="flex flex-wrap items-center gap-2">
      <Button type="button" size="sm" variant="outline" disabled={busy || page === 1} onClick={() => onChange(page - 1)}>Trang trước</Button>
      <span className="text-sm text-muted-foreground">Trang {page}{totalPages > 0 ? ` / ${totalPages}` : ""}</span>
      <Button type="button" size="sm" variant="outline" disabled={busy || page >= totalPages} onClick={() => onChange(page + 1)}>Trang sau</Button>
    </nav>
  );
}
