export const projectRoute = "/project/:groupId";

export function projectPath(groupId: string) {
  return `/project/${encodeURIComponent(groupId)}`;
}
