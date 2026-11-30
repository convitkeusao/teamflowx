import { useState } from "react";
import { useGetBoardsQuery } from "../api/boards-query";
import { queryErrorMessage } from "@/lib/base-api";

export function useGroupBoards(groupId: string) {
  const list = useGetBoardsQuery(groupId);
  const boards = list.currentData ?? [];
  const [selectedBoardId, setSelectedBoardId] = useState<string | null>(null);
  const [boardSearch, setBoardSearch] = useState("");

  const selectedBoard =
    boards.find((board) => board.id === selectedBoardId) ?? boards[0];
  const boardQuery = boardSearch.trim().toLocaleLowerCase("vi");
  const visibleBoards = boards.filter((board) =>
    [board.name, board.description].some((value) =>
      value?.toLocaleLowerCase("vi").includes(boardQuery),
    ),
  );

  return {
    boardSearch,
    setBoardSearch,
    boards,
    visibleBoards,
    selectedBoardId: selectedBoard?.id,
    setSelectedBoardId,
    selectedBoard,
    loading: list.isFetching && list.currentData === undefined,
    unavailable: list.isError && list.currentData === undefined,
    retry: () => void list.refetch(),
    error: list.error ? queryErrorMessage(list.error) : "",
  };
}
