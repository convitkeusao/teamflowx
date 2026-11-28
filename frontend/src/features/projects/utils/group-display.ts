import type { Group } from "../types/index";

export const roleName: Record<Group["role"], string> = {
  OWNER: "Chủ project",
  MEMBER: "Thành viên",
  VIEWER: "Chỉ xem",
};

export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function formatDate(value: string) {
  return new Date(value).toLocaleDateString("vi-VN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
