import { useEffect, useMemo, useState } from "react";
import { createSelector } from "@reduxjs/toolkit";
import { useSelector } from "react-redux";
import { useAppDispatch, type RootState } from "@/app/store";
import { useGetBoardsQuery } from "@/features/boards/api/boards-query";
import type { Board } from "@/features/boards/types";
import { kanbanQuery } from "@/features/kanban/api/kanban-query";
import { selectProjectedBoard } from "@/features/kanban/state/kanban-entities";
import { selectKanbanMoves } from "@/features/kanban/state/kanban-moves";
import { queryErrorMessage } from "@/shared/api/base-api";
import { summarizeProject } from "../project-metrics";
import type { Member } from "../types";

const noBoards: Board[] = [];

export function useProjectMetrics(projectId: string, members: Member[]) {
  const boardQuery = useGetBoardsQuery(projectId);
  const boards = boardQuery.currentData ?? noBoards;
  const dispatch = useAppDispatch();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const requests = boards.map(({ id }) => dispatch(kanbanQuery.endpoints.getKanbanTasks.initiate(id)));
    return () => requests.forEach((request) => request.unsubscribe());
  }, [boards, dispatch]);

  const selectBoards = useMemo(() => {
    const selectors = boards.map(({ id }) => {
      const selectQuery = kanbanQuery.endpoints.getKanbanTasks.select(id);
      return createSelector(
        [selectQuery, (state: RootState) => selectKanbanMoves(state, id).pending],
        (query, pending) => ({
          data: query.data && selectProjectedBoard(query.data, pending),
          error: query.error,
          fetching: query.isLoading,
        }),
      );
    });
    return createSelector(selectors, (...entries) => entries);
  }, [boards]);
  const entries = useSelector(selectBoards);
  const error = boardQuery.error ?? entries.find((entry) => entry.error)?.error;
  const waiting = !boardQuery.currentData || entries.some((entry) => !entry.data);
  const metrics = useMemo(() => summarizeProject(
    boards.map((board, index) => ({ ...board, data: entries[index].data })),
    members,
    now,
  ), [boards, entries, members, now]);

  function refresh() {
    void boardQuery.refetch();
    for (const { id } of boards) {
      void dispatch(kanbanQuery.endpoints.getKanbanTasks.initiate(id, { subscribe: false, forceRefetch: true }));
    }
    setNow(Date.now());
  }

  return {
    metrics,
    waiting,
    error: error ? queryErrorMessage(error) : undefined,
    fetching: boardQuery.isFetching || entries.some((entry) => entry.fetching),
    refresh,
  };
}
