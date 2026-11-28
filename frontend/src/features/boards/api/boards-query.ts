import { baseApi } from "@/shared/api/base-api";
import type { Board } from "../types";

const groupBoardsPath = (groupId: string) =>
  `/projects/${encodeURIComponent(groupId)}/boards`;

export const boardsQuery = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getBoards: build.query<Board[], string>({
      query: groupBoardsPath,
      providesTags: (_data, _error, id) => [{ type: "Boards", id }],
    }),
    setBoardColumnsLocked: build.mutation<Board, { boardId: string; groupId: string; columnsLocked: boolean }>({
      query: ({ boardId, columnsLocked }) => ({
        url: `/boards/${encodeURIComponent(boardId)}`,
        method: "PATCH",
        body: { columnsLocked },
      }),
      invalidatesTags: (_data, _error, { groupId }) => [{ type: "Boards", id: groupId }],
      async onQueryStarted({ boardId, groupId, columnsLocked }, { dispatch, queryFulfilled }) {
        const patch = dispatch(boardsQuery.util.updateQueryData("getBoards", groupId, (boards) => {
          const board = boards.find(({ id }) => id === boardId);
          if (board) board.columnsLocked = columnsLocked;
        }));
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
    }),
  }),
});

export const { useGetBoardsQuery, useSetBoardColumnsLockedMutation } = boardsQuery;
