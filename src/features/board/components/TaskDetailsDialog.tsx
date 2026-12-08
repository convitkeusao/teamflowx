import { lazy, Suspense, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { LoadingRows } from "@/components/ui/loading-skeleton";
import { useGetTaskDetailsQuery } from "../api/kanban-query";

const TaskDetailsBody = lazy(() => import("./task-details/TaskDetailsBody"));

type TaskDetailsDialogProps = Omit<ComponentProps<typeof TaskDetailsBody>, "details"> & {
  portalContainer: HTMLElement | null | undefined;
  returnFocus: () => void;
};

export default function TaskDetailsDialog({ portalContainer, returnFocus, ...props }: TaskDetailsDialogProps) {
  const details = useGetTaskDetailsQuery(props.taskId, { refetchOnMountOrArgChange: 30 });

  return (
    <Dialog open onOpenChange={(open) => { if (!open) props.onClose(); }}>
      <DialogContent
        portalContainer={portalContainer}
        showCloseButton={false}
        aria-describedby={undefined}
        className="max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:max-w-[calc(100%-2rem)] md:h-[min(46rem,calc(100dvh-2rem))] lg:max-w-[68rem]"
        onCloseAutoFocus={(event) => { event.preventDefault(); returnFocus(); }}
      >
        <Suspense fallback={
          <>
            <div className="flex items-center justify-between gap-4 border-b border-border p-4">
              <DialogTitle>Chi ti?t c?ng vi?c</DialogTitle>
              <DialogClose asChild><Button variant="outline" size="sm">??ng</Button></DialogClose>
            </div>
            <div className="p-4"><LoadingRows label="?ang t?i chi ti?t c?ng vi?c?" /></div>
          </>
        }>
          <TaskDetailsBody {...props} details={details} />
        </Suspense>
      </DialogContent>
    </Dialog>
  );
}
