export const taskCoverPresets = [
  { id: "aurora", label: "Cực quang", background: "bg-linear-to-br from-emerald-400 via-teal-700 to-slate-950" },
  { id: "ocean", label: "Đại dương", background: "bg-linear-to-br from-sky-300 via-blue-600 to-indigo-950" },
  { id: "sunset", label: "Hoàng hôn", background: "bg-linear-to-br from-amber-300 via-orange-500 to-fuchsia-900" },
];

export default function TaskCoverImage({ cover, className, thumbnail = false }: {
  cover?: string | null;
  className: string;
  thumbnail?: boolean;
}) {
  const preset = taskCoverPresets.find(({ id }) => id === cover);
  if (preset) return <span aria-hidden="true" className={`${className} ${preset.background}`} />;
  if (!cover?.startsWith("data:image/jpeg;base64,")) return null;

  return <img src={cover} alt="" loading={thumbnail ? "lazy" : undefined} decoding="async" className={`${className} object-cover`} />;
}
