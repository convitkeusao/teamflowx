import { createServer } from "vite";

export async function loadSource(t) {
  if (process.env.VITEST) {
    const modules = import.meta.glob("../src/**/*.{ts,tsx}", { import: "*" });
    return (path) => modules[`../src/${path}`]();
  }
  const vite = await createServer({
    cacheDir: `node_modules/.vite-test/${process.pid}`,
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  t.after(() => vite.close());
  return (path) => process.env.KANBAN_LOGIC_COVERAGE && path.endsWith(".ts")
    ? import(new URL(`../src/${path}`, import.meta.url))
    : vite.ssrLoadModule(`/src/${path}`);
}

const date = "2026-11-24T12:00:00.000Z";
export const member = { id: "member-a", fullName: "An Nguyễn", avatarUrl: null };
export const label = { id: "urgent", name: "Gấp", color: "#b91c1c" };

function task(id, title, column, position, overrides = {}) {
  return {
    id,
    columnId: column.id,
    title,
    description: "Mô tả công việc",
    isCompleted: false,
    priority: "MEDIUM",
    assigneeId: null,
    position,
    dueDate: null,
    createdAt: date,
    updatedAt: date,
    assignee: null,
    column,
    labels: [],
    ...overrides,
  };
}

export function makeBoard() {
  const todo = { id: "todo", name: "Cần làm", boardId: "board-a", position: 0 };
  const done = { id: "done", name: "Đã xong", boardId: "board-a", position: 1 };
  const assigned = { assigneeId: member.id, assignee: member, labels: [label] };
  return {
    items: [
      {
        ...todo, createdAt: date, updatedAt: date,
        tasks: [
          task("a", "Viết tài liệu", todo, 0, { ...assigned, dueDate: date }),
          task("hidden", "Thẻ ẩn", todo, 1),
          task("b", "Kiểm thử", todo, 2, { ...assigned, dueDate: date }),
        ],
      },
      {
        ...done, createdAt: date, updatedAt: date,
        tasks: [task("c", "Duyệt bản nháp", done, 0)],
      },
    ],
    meta: { page: 1, limit: 100, total: 4, totalPages: 1 },
  };
}
