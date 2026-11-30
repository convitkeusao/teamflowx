import { ArrowRight, Plus, Search } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useFilteredItems } from "@/hooks/use-filtered-items";
import type { GroupTag } from "@/features/projects";
import { TagChip } from "@/features/projects";
import { projectPageHeader, projectPanel } from "@/features/projects";

const defaultColor = "#2563eb";
const tagName = (tag: GroupTag) => tag.name;

export default function GroupTags({ tags, busy, onCreate, onViewMembers }: {
  tags: GroupTag[];
  busy: boolean;
  onCreate?: (name: string, color: string) => Promise<boolean>;
  onViewMembers: (tagId: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState(defaultColor);
  const visibleTags = useFilteredItems(tags, search, tagName);

  function closeForm() {
    setCreating(false);
    setName("");
    setColor(defaultColor);
  }

  async function createTag(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!onCreate || busy || !name.trim()) return;
    if (await onCreate(name.trim(), color)) {
      setSearch("");
      closeForm();
    }
  }

  return (
    <section aria-labelledby="group-tags-title" className="grid gap-4">
      <header className={projectPageHeader}>
        <h1 id="group-tags-title" className="text-2xl font-semibold tracking-tight">Nhãn thành viên</h1>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => onViewMembers("")}>
            Tất cả thành viên
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
          {onCreate && !creating && (
            <Button type="button" size="sm" disabled={busy} onClick={() => setCreating(true)}>
              <Plus className="size-4" aria-hidden="true" />
              Tạo nhãn
            </Button>
          )}
        </div>
      </header>
      {!onCreate && (
        <p className="text-sm text-muted-foreground">Chỉ chủ dự án có quyền tạo và gán nhãn thành viên.</p>
      )}
      {onCreate && creating && (
        <form onSubmit={createTag} className={`${projectPanel} flex flex-wrap items-end gap-3`}>
          <label className="grid min-w-40 flex-1 gap-1.5 text-sm font-medium">
            Tên nhãn
            <Input autoFocus required maxLength={40} value={name} disabled={busy} onChange={(event) => setName(event.target.value)} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Màu nhãn
            <Input type="color" className="w-16 cursor-pointer p-1" value={color} disabled={busy} onChange={(event) => setColor(event.target.value)} />
          </label>
          <div className="flex gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={closeForm}>Hủy</Button>
            <Button type="submit" disabled={busy || !name.trim()}>{busy ? "Đang tạo…" : "Lưu nhãn"}</Button>
          </div>
        </form>
      )}
      <div className={projectPanel}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <label className="relative w-full sm:max-w-xs">
            <span className="sr-only">Tìm nhãn thành viên</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input type="search" placeholder="Tìm nhãn" className="pl-9" value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <p role="status" className="text-sm tabular-nums text-muted-foreground">{visibleTags.length} nhãn</p>
        </div>
        {visibleTags.length > 0 ? (
          <ul className="divide-y divide-border" role="list">
            {visibleTags.map((tag) => (
              <li key={tag.id}>
                <button
                  type="button"
                  aria-label={`Xem thành viên có nhãn ${tag.name}`}
                  onClick={() => onViewMembers(tag.id)}
                  className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                >
                  <TagChip tag={tag} />
                  <span className="flex shrink-0 items-center gap-2 text-xs tabular-nums text-muted-foreground">
                    {tag.memberCount} thành viên
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="grid justify-items-center gap-3 px-4 py-8 text-center text-sm text-muted-foreground">
            <p>{search.trim() ? "Không tìm thấy nhãn phù hợp." : "Dự án chưa có nhãn thành viên."}</p>
            {onCreate && tags.length === 0 && !search.trim() && !creating && (
              <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => setCreating(true)}>
                <Plus className="size-4" aria-hidden="true" />
                Tạo nhãn đầu tiên
              </Button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
