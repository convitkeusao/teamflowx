import { initials } from "../utils/group-display";
import type { GroupTag } from "../types/index";

export function MemberAvatar({
  name,
  image,
  compact = false,
  large = false,
  square = large,
}: {
  name: string;
  image: string | null;
  compact?: boolean;
  large?: boolean;
  square?: boolean;
}) {
  const size = large ? "size-20" : compact ? "size-7" : "size-10";
  const shape = square ? "rounded-none" : "rounded-full";
  return image ? (
    <img
      className={`${size} shrink-0 ${shape} object-cover`}
      src={image}
      alt={name}
    />
  ) : (
    <span className={`grid ${size} shrink-0 place-items-center ${shape} bg-muted ${large ? "text-2xl" : compact ? "text-xs" : "text-sm"} font-medium text-muted-foreground`}>
      {initials(name)}
    </span>
  );
}

export function TagChip({
  tag,
}: {
  tag: Pick<GroupTag, "id" | "name" | "color">;
}) {
  return (
    <span
      className="inline-flex max-w-full items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium text-foreground [overflow-wrap:anywhere]"
      style={{
        borderColor: `${tag.color}70`,
        backgroundColor: `${tag.color}1A`,
      }}
    >
      <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: tag.color }} aria-hidden="true" />
      <span>{tag.name}</span>
    </span>
  );
}
