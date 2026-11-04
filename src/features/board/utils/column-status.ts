export type ColumnStatus = "backlog" | "todo" | "progress" | "review" | "done" | "warning" | "overdue";

export function getColumnStatus(name: string, status?: ColumnStatus | null): ColumnStatus {
  if (status) return status;
  const key = name.trim().toLowerCase();
  if (key.includes("quá hạn") || key.includes("overdue")) return "overdue";
  if (["chờ review", "chờ duyệt", "in review", "review"].some((word) => key.includes(word))) return "review";
  if (["cảnh báo", "warning", "blocked", "bị chặn"].some((word) => key.includes(word))) return "warning";
  if (["done", "hoàn thành", "completed"].some((word) => key.includes(word))) return "done";
  if (["in progress", "in-progress", "đang thực hiện", "đang làm"].some((word) => key.includes(word))) return "progress";
  if (["backlog", "chưa bắt đầu", "tồn đọng"].some((word) => key.includes(word))) return "backlog";
  return "todo";
}
