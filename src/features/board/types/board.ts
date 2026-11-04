export type Board = {
  id: string;
  groupId: string;
  name: string;
  description: string | null;
  columnsLocked: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  creator: { id: string; fullName: string; avatarUrl: string | null };
};
