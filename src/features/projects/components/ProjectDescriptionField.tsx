export default function ProjectDescriptionField({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  return (
    <label className="grid gap-2 font-semibold">
      <span>Mô tả dự án<span className="font-normal text-muted-foreground"> (tùy chọn)</span></span>
      <textarea
        className="min-h-20 w-full resize-y rounded-none border border-input bg-background px-3 py-2.5 text-sm font-normal text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-60"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={3}
        maxLength={1000}
        disabled={disabled}
      />
    </label>
  );
}
