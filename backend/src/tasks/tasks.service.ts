import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  ActivityAction,
  Prisma,
  TaskPriority,
} from '../generated/prisma/client.js';
import { PrismaService } from '../common/prisma/prisma.service.js';
import { BoardsService } from '../boards/boards.service.js';
import { withActivityTransaction } from '../activities/activity-transaction.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { MoveTaskDto } from './dto/move-task.dto.js';
import { CreateChecklistItemDto } from './dto/create-checklist-item.dto.js';
import { ReorderChecklistItemsDto } from './dto/reorder-checklist-items.dto.js';
import { SetTaskLabelsDto } from './dto/set-task-labels.dto.js';
import { UpdateChecklistItemDto } from './dto/update-checklist-item.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { CreateTaskCommentDto } from './dto/create-task-comment.dto.js';
import { ListTaskCommentsDto } from './dto/list-task-comments.dto.js';
import { UpdateTaskCommentDto } from './dto/update-task-comment.dto.js';
import { ListBoardTasksDto } from './dto/list-board-tasks.dto.js';
import { ListMyTasksDto } from './dto/list-my-tasks.dto.js';
import { ListArchivedTasksDto } from './dto/list-archived-tasks.dto.js';
import { RealtimeService } from '../realtime/realtime.service.js';
import { REALTIME_EVENTS } from '../realtime/realtime.constants.js';
import { parseGitHubPullRequest, readGitHubPullRequest } from './github-pull-request.js';

const checklistItemSelect = {
  id: true,
  taskId: true,
  content: true,
  isCompleted: true,
  position: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.TaskChecklistItemSelect;

const taskCommentSelect = {
  id: true,
  taskId: true,
  content: true,
  createdAt: true,
  updatedAt: true,
  author: {
    select: {
      id: true,
      fullName: true,
      avatarUrl: true,
    },
  },
} satisfies Prisma.TaskCommentSelect;

const taskSelect = {
  isCompleted: true,
  reviewPending: true,
  isBlocked: true,
  archivedAt: true,
  id: true,
  taskNumber: true,
  columnId: true,
  title: true,
  description: true,
  coverThumbnail: true,
  githubPullRequestUrl: true,
  priority: true,
  assigneeId: true,
  createdBy: true,
  position: true,
  dueDate: true,
  createdAt: true,
  updatedAt: true,
  assignee: {
    select: {
      id: true,
      fullName: true,
      avatarUrl: true,
    },
  },
  column: {
    select: {
      id: true,
      boardId: true,
      name: true,
      position: true,
    },
  },
  labels: {
    select: {
      label: {
        select: {
          id: true,
          name: true,
          color: true,
        },
      },
    },
  },
} satisfies Prisma.TaskSelect;

type TaskWithLabels = Prisma.TaskGetPayload<{ select: typeof taskSelect }>;

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly boardsService: BoardsService,
    @Optional() private readonly realtime?: RealtimeService,
  ) {}

  async create(userId: string, boardId: string, dto: CreateTaskDto) {
    const board = await this.boardsService.findOne(userId, boardId, 'write');
    const column = await this.prisma.column.findUnique({
      where: { id: dto.columnId },
      select: { id: true, boardId: true },
    });
    if (!column) {
      throw new NotFoundException('Không tìm thấy column.');
    }
    if (column.boardId !== boardId) {
      throw new BadRequestException('Column không thuộc board này.');
    }

    if (dto.assigneeId) {
      await this.requireGroupMember(board.groupId, dto.assigneeId);
    }

    const taskResponse = await withActivityTransaction(this.prisma, async (tx, record) => {
      const currentPosition = await tx.task.aggregate({
        where: { columnId: dto.columnId, archivedAt: null },
        _max: { position: true },
      });

      const task = await tx.task.create({
        data: {
          columnId: dto.columnId,
          title: dto.title,
          description: dto.description,
          priority: dto.priority ?? TaskPriority.MEDIUM,
          assigneeId: dto.assigneeId ?? null,
          createdBy: userId,
          position:
            currentPosition._max.position === null
              ? 0
              : currentPosition._max.position + 1,
          dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        },
        select: taskSelect,
      });
      record({
        boardId,
        taskId: task.id,
        action: ActivityAction.TASK_CREATED,
        metadata: {
          taskTitle: task.title,
          columnName: task.column.name,
          priority: task.priority,
        },
      });
      return this.toTaskResponse(task);
    });
    void this.realtime?.emitWithActor(
      boardId,
      REALTIME_EVENTS.TASK_CREATED,
      { taskId: taskResponse.id, task: taskResponse },
      userId,
    );
    return taskResponse;
  }

  async findAllByBoard(
    userId: string,
    boardId: string,
    query: ListBoardTasksDto = new ListBoardTasksDto(),
  ) {
    const board = await this.boardsService.findOne(userId, boardId);
    const conditions: Prisma.TaskWhereInput[] = [
      { column: { is: { boardId } } },
      { archivedAt: null },
    ];

    if (query.assigneeId) {
      await this.requireGroupMember(board.groupId, query.assigneeId);
      conditions.push({ assigneeId: query.assigneeId });
    }

    if (query.labelId) {
      const label = await this.prisma.boardLabel.findUnique({
        where: { id: query.labelId },
        select: { boardId: true },
      });
      if (!label) {
        throw new NotFoundException('Không tìm thấy label.');
      }
      if (label.boardId !== boardId) {
        throw new BadRequestException('Label không thuộc board này.');
      }
      conditions.push({ labels: { some: { labelId: query.labelId } } });
    }

    if (query.columnId) {
      const column = await this.prisma.column.findUnique({
        where: { id: query.columnId },
        select: { boardId: true },
      });
      if (!column) {
        throw new NotFoundException('Không tìm thấy column.');
      }
      if (column.boardId !== boardId) {
        throw new BadRequestException('Column không thuộc board này.');
      }
      conditions.push({ columnId: query.columnId });
    }

    const search = query.search?.trim();
    if (search) {
      conditions.push({
        title: { contains: search, mode: 'insensitive' },
      });
    }
    if (query.priority) {
      conditions.push({ priority: query.priority });
    }

    const dueDateFrom = query.dueDateFrom
      ? this.parseDueDateBound(query.dueDateFrom)
      : undefined;
    const dueDateTo = query.dueDateTo
      ? this.parseDueDateBound(query.dueDateTo, true)
      : undefined;
    if (dueDateFrom && dueDateTo && dueDateFrom > dueDateTo) {
      throw new BadRequestException(
        'dueDateFrom phải nhỏ hơn hoặc bằng dueDateTo.',
      );
    }
    if (dueDateFrom || dueDateTo) {
      conditions.push({
        dueDate: {
          not: null,
          ...(dueDateFrom ? { gte: dueDateFrom } : {}),
          ...(dueDateTo ? { lte: dueDateTo } : {}),
        },
      });
    }

    const now = new Date();
    if (query.overdue === true) {
      conditions.push({ isCompleted: false, dueDate: { not: null, lt: now } });
    } else if (query.overdue === false) {
      conditions.push({
        OR: [{ isCompleted: true }, { dueDate: null }, { dueDate: { gte: now } }],
      });
    }

    const where: Prisma.TaskWhereInput = { AND: conditions };
    const columnsQuery = this.prisma.column.findMany({
      where: { boardId },
      orderBy: { position: 'asc' },
      select: {
        id: true,
        boardId: true,
        name: true,
        position: true,
        status: true,
        dividers: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            columnId: true,
            afterTaskId: true,
            createdAt: true,
          },
        },
      },
    });

    const tasksQuery = this.prisma.$transaction([
      this.prisma.task.count({ where }),
      this.prisma.task.findMany({
        where,
        orderBy: [
          { column: { position: 'asc' } },
          { columnId: 'asc' },
          { position: 'asc' },
          { id: 'asc' },
        ],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        select: taskSelect,
      }),
    ]);
    const [columns, [total, tasks]] = await Promise.all([columnsQuery, tasksQuery]);

    const tasksByColumn = new Map<string, TaskWithLabels[]>();
    for (const task of tasks) {
      const columnTasks = tasksByColumn.get(task.columnId) ?? [];
      columnTasks.push(task);
      tasksByColumn.set(task.columnId, columnTasks);
    }

    return {
      items: columns.map((column) => ({
        ...column,
        tasks: (tasksByColumn.get(column.id) ?? []).map((task) =>
          this.toTaskResponse(task),
        ),
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async findArchivedByBoard(userId: string, boardId: string, { page, limit, search }: ListArchivedTasksDto) {
    await this.boardsService.findOne(userId, boardId);
    const query = search?.trim();
    const reference = query?.match(/^r\s*-?\s*(\d+)$/i);
    const number = reference ? Number(reference[1]) : 0;
    const where: Prisma.TaskWhereInput = {
      column: { boardId },
      archivedAt: { not: null },
      ...(query && { OR: [
        { title: { contains: query, mode: 'insensitive' } },
        ...(number > 0 && number <= 2147483647 ? [{ taskNumber: number }] : []),
      ] }),
    };
    const [total, tasks] = await this.prisma.$transaction([
      this.prisma.task.count({ where }),
      this.prisma.task.findMany({
        where, orderBy: [{ archivedAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * limit, take: limit, select: taskSelect,
      }),
    ]);
    return { items: tasks.map((task) => this.toTaskResponse(task)), meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async countDueSoon(userId: string) {
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const count = await this.prisma.task.count({
      where: {
        assigneeId: userId,
        archivedAt: null,
        isCompleted: false,
        dueDate: { gte: now, lte: tomorrow },
        column: { board: { group: { memberships: { some: { userId } } } } },
      },
    });
    return { count };
  }

  async findAssignedToUser(userId: string, { page, limit }: ListMyTasksDto) {
    const where: Prisma.TaskWhereInput = {
      assigneeId: userId,
      archivedAt: null,
      column: { board: { group: { memberships: { some: { userId } } } } },
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.task.findMany({
        where,
        orderBy: [
          { isCompleted: 'asc' },
          { dueDate: { sort: 'asc', nulls: 'last' } },
          { id: 'asc' },
        ],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          ...taskSelect,
          column: {
            select: {
              ...taskSelect.column.select,
              board: { select: { name: true, group: { select: { id: true, name: true } } } },
            },
          },
        },
      }),
      this.prisma.task.count({ where }),
    ]);
    return {
      items: items.map(({ column: { board, ...column }, ...task }) => ({
        ...this.toTaskResponse({ ...task, column }),
        project: board.group,
        boardName: board.name,
      })),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findGitHubPullRequest(userId: string, taskId: string) {
    const task = await this.getTaskContext(taskId);
    await this.boardsService.findOne(userId, task.column.boardId);
    return task.githubPullRequestUrl ? readGitHubPullRequest(task.githubPullRequestUrl) : null;
  }

  async findOne(userId: string, taskId: string) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      select: { ...taskSelect, cover: true },
    });
    if (!task) {
      throw new NotFoundException('Không tìm thấy task.');
    }

    await this.boardsService.findOne(userId, task.column.boardId);
    const { cover, ...detail } = task;
    return {
      ...this.toTaskResponse(detail),
      cover: cover ?? null,
      checklistProgress: await this.getChecklistProgress(taskId),
    };
  }

  async setCover(userId: string, taskId: string, cover: string | null, thumbnail?: string) {
    const task = await this.getTaskContext(taskId, true);
    const { boardId } = task.column;
    await this.boardsService.findOne(userId, boardId, 'write');

    await withActivityTransaction(this.prisma, async (tx, record) => {
      const updated = await tx.task.updateMany({
        where: { id: taskId, column: { boardId } },
        data: { cover, coverThumbnail: cover?.startsWith('data:image/jpeg;base64,') ? thumbnail ?? cover : cover },
      });
      if (updated.count !== 1) throw new NotFoundException('Không tìm thấy công việc.');
      record({ boardId, taskId, action: ActivityAction.TASK_UPDATED, metadata: { taskTitle: task.title, coverChanged: true } });
    });
    return { cover };
  }

  async createComment(
    userId: string,
    taskId: string,
    dto: CreateTaskCommentDto,
  ) {
    const task = await this.getTaskContext(taskId, true);
    await this.boardsService.findOne(userId, task.column.boardId, 'write');

    const comment = await withActivityTransaction(this.prisma, async (tx, record) => {
      const comment = await tx.taskComment.create({
        data: {
          taskId,
          authorId: userId,
          content: dto.content.trim(),
        },
        select: taskCommentSelect,
      });
      record({
        boardId: task.column.boardId,
        taskId,
        action: ActivityAction.COMMENT_CREATED,
        metadata: { taskTitle: task.title, commentId: comment.id },
      });
      return comment;
    });
    void this.realtime?.emitWithActor(
      task.column.boardId,
      REALTIME_EVENTS.COMMENT_CREATED,
      { taskId, comment },
      userId,
    );
    return comment;
  }

  async findComments(
    userId: string,
    taskId: string,
    pagination: ListTaskCommentsDto,
  ) {
    const task = await this.getTaskContext(taskId);
    await this.boardsService.findOne(userId, task.column.boardId);

    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const where = { taskId };
    const [items, total] = await Promise.all([
      this.prisma.taskComment.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        select: taskCommentSelect,
      }),
      this.prisma.taskComment.count({ where }),
    ]);

    return {
      items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async updateComment(
    userId: string,
    commentId: string,
    dto: UpdateTaskCommentDto,
  ) {
    const comment = await this.getCommentContext(commentId);
    await this.boardsService.findOne(userId, comment.task.column.boardId, 'write');
    if (comment.task.archivedAt) this.rejectArchivedWrite();
    if (comment.authorId !== userId) {
      throw new ForbiddenException(
        'Bạn chỉ có thể chỉnh sửa bình luận của mình.',
      );
    }

    const updated = await this.prisma.taskComment.updateMany({
      where: { id: commentId, taskId: comment.taskId, authorId: userId },
      data: { content: dto.content.trim() },
    });
    if (updated.count !== 1) {
      throw new NotFoundException('Không tìm thấy bình luận.');
    }

    const updatedComment = await this.prisma.taskComment.findUnique({
      where: { id: commentId },
      select: taskCommentSelect,
    });
    if (!updatedComment) {
      throw new NotFoundException('Không tìm thấy bình luận.');
    }
    void this.realtime?.emitWithActor(
      comment.task.column.boardId,
      REALTIME_EVENTS.COMMENT_UPDATED,
      { taskId: comment.taskId, comment: updatedComment },
      userId,
    );
    return updatedComment;
  }

  async removeComment(userId: string, commentId: string) {
    const comment = await this.getCommentContext(commentId);
    await this.boardsService.findOne(userId, comment.task.column.boardId, 'write');
    if (comment.task.archivedAt) this.rejectArchivedWrite();
    if (comment.authorId !== userId) {
      throw new ForbiddenException('Bạn chỉ có thể xóa bình luận của mình.');
    }

    const result = await withActivityTransaction(this.prisma, async (tx, record) => {
      const deleted = await tx.taskComment.deleteMany({
        where: { id: commentId, taskId: comment.taskId, authorId: userId },
      });
      if (deleted.count !== 1) {
        throw new NotFoundException('Không tìm thấy bình luận.');
      }

      record({
        boardId: comment.task.column.boardId,
        taskId: comment.taskId,
        action: ActivityAction.COMMENT_DELETED,
        metadata: { taskTitle: comment.task.title, commentId },
      });
      return { message: 'Đã xóa bình luận.' };
    });
    void this.realtime?.emitWithActor(
      comment.task.column.boardId,
      REALTIME_EVENTS.COMMENT_DELETED,
      { taskId: comment.taskId, commentId },
      userId,
    );
    return result;
  }

  async update(userId: string, taskId: string, dto: UpdateTaskDto) {
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('Cần cung cấp thông tin cần cập nhật.');
    }

    const task = await this.getTaskContext(taskId, true);
    const board = await this.boardsService.findOne(userId, task.column.boardId, 'write');
    if (dto.reviewAction) {
      await this.boardsService.findOne(userId, task.column.boardId, 'manage');
      if (dto.isCompleted !== undefined) {
        throw new BadRequestException('Hãy gửi quyết định duyệt riêng.');
      }
      if (!task.reviewPending) {
        throw new ConflictException('Công việc này không còn chờ duyệt.');
      }
    }
    if (dto.assigneeId) {
      await this.requireGroupMember(board.groupId, dto.assigneeId);
    }

    const data: Prisma.TaskUncheckedUpdateManyInput = {};
    const changes: Record<
      string,
      {
        oldValue: string | number | boolean | null;
        newValue: string | number | boolean | null;
      }
    > = {};
    if (dto.title !== undefined) {
      data.title = dto.title;
      if (dto.title !== task.title) {
        changes.title = { oldValue: task.title, newValue: dto.title };
      }
    }
    if (dto.description !== undefined) {
      data.description = dto.description;
      if (dto.description !== task.description) {
        changes.description = {
          oldValue: task.description,
          newValue: dto.description,
        };
      }
    }
    if (dto.priority !== undefined) {
      data.priority = dto.priority;
      if (dto.priority !== task.priority) {
        changes.priority = { oldValue: task.priority, newValue: dto.priority };
      }
    }
    if (dto.githubPullRequestUrl !== undefined) {
      const url = dto.githubPullRequestUrl === null ? null : parseGitHubPullRequest(dto.githubPullRequestUrl).url;
      const current = task.githubPullRequestUrl ?? null;
      if (url !== current) {
        data.githubPullRequestUrl = url;
        changes.githubPullRequestUrl = { oldValue: current, newValue: url };
      }
    }
    if (dto.isBlocked !== undefined && dto.isBlocked !== task.isBlocked) {
      data.isBlocked = dto.isBlocked;
      changes.isBlocked = { oldValue: task.isBlocked, newValue: dto.isBlocked };
    }
    if (dto.assigneeId !== undefined) {
      data.assigneeId = dto.assigneeId;
      if (dto.assigneeId !== task.assigneeId) {
        changes.assigneeId = {
          oldValue: task.assigneeId,
          newValue: dto.assigneeId,
        };
      }
    }
    if (dto.dueDate !== undefined) {
      const newDueDate = dto.dueDate === null ? null : new Date(dto.dueDate);
      data.dueDate = newDueDate;
      if (newDueDate?.getTime() !== task.dueDate?.getTime()) {
        changes.dueDate = {
          oldValue: task.dueDate?.toISOString() ?? null,
          newValue: newDueDate?.toISOString() ?? null,
        };
      }
    }

    const assigneeChanged = changes.assigneeId !== undefined;
    const newAssignee =
      assigneeChanged && dto.assigneeId
        ? await this.prisma.user.findUnique({
            where: { id: dto.assigneeId },
            select: { id: true, fullName: true },
          })
        : null;

    const updatedTask = await withActivityTransaction(this.prisma, async (tx, record) => {
      const wasPending = task.reviewPending ?? false;
      let pending = wasPending;
      let completed = task.isCompleted;
      if (dto.reviewAction) {
        pending = false;
        completed = dto.reviewAction === 'approve';
      } else if (dto.isCompleted !== undefined && dto.isCompleted !== completed && !wasPending) {
        if (dto.isCompleted) {
          const project = await tx.group.findUniqueOrThrow({
            where: { id: board.groupId },
            select: { requireTaskReview: true },
          });
          pending = project.requireTaskReview;
        }
        completed = dto.isCompleted && !pending;
      }
      if (pending !== wasPending) {
        data.reviewPending = pending;
        changes.reviewPending = { oldValue: wasPending, newValue: pending };
      }
      if (completed !== task.isCompleted) {
        data.isCompleted = completed;
        changes.isCompleted = { oldValue: task.isCompleted, newValue: completed };
      }

      if (Object.keys(changes).length > 0) {
        const updated = await tx.task.updateMany({
          where: {
            id: taskId, columnId: task.columnId, archivedAt: null,
            ...(data.isCompleted !== undefined || data.reviewPending !== undefined
              ? { isCompleted: task.isCompleted, reviewPending: wasPending }
              : {}),
          },
          data,
        });
        if (updated.count !== 1) {
          if (data.isCompleted !== undefined || data.reviewPending !== undefined) {
            throw new ConflictException('Trạng thái công việc đã thay đổi. Vui lòng tải lại.');
          }
          throw new NotFoundException('Không tìm thấy task.');
        }

        record({
          boardId: task.column.boardId,
          taskId,
          action: ActivityAction.TASK_UPDATED,
          metadata: {
            taskTitle: dto.title ?? task.title,
            changes,
            ...(dto.reviewAction || pending !== wasPending
              ? { reviewAction: dto.reviewAction ?? 'submitted' }
              : {}),
          },
        });

        if (assigneeChanged) {
          record({
            boardId: task.column.boardId,
            taskId,
            action: ActivityAction.TASK_ASSIGNED,
            metadata: {
              taskTitle: dto.title ?? task.title,
              oldAssignee: task.assignee,
              newAssignee,
            },
          });
        }
      }

      const updatedTask = await tx.task.findUnique({
        where: { id: taskId },
        select: taskSelect,
      });
      if (!updatedTask) {
        throw new NotFoundException('Không tìm thấy task.');
      }
      return this.toTaskResponse(updatedTask);
    });
    if (Object.keys(changes).length > 0) {
      void this.realtime?.emitWithActor(
        task.column.boardId,
        REALTIME_EVENTS.TASK_UPDATED,
        {
          taskId,
          changes: Object.fromEntries(
            Object.entries(changes).map(([key, value]) => [
              key,
              { old: value.oldValue, new: value.newValue },
            ]),
          ),
          task: updatedTask,
        },
        userId,
      );
    }
    return updatedTask;
  }

  async move(userId: string, taskId: string, dto: MoveTaskDto) {
    const taskContext = await this.getTaskContext(taskId, true);
    await this.boardsService.findOne(userId, taskContext.column.boardId, 'write');

    const movedTask = await withActivityTransaction(this.prisma, async (tx, record) => {
      const task = await tx.task.findUnique({
        where: { id: taskId },
        select: {
          id: true,
          columnId: true,
          title: true,
          position: true,
          column: { select: { boardId: true, name: true } },
        },
      });
      if (!task) {
        throw new NotFoundException('Không tìm thấy task.');
      }
      if (task.column.boardId !== taskContext.column.boardId) {
        throw new NotFoundException('Không tìm thấy task trong board này.');
      }

      const destinationColumn = await tx.column.findUnique({
        where: { id: dto.destinationColumnId },
        select: { id: true, boardId: true, name: true },
      });
      if (!destinationColumn) {
        throw new NotFoundException('Không tìm thấy column đích.');
      }
      if (destinationColumn.boardId !== task.column.boardId) {
        throw new BadRequestException('Không thể chuyển task sang board khác.');
      }

      const sourceTasks = await tx.task.findMany({
        where: { columnId: task.columnId, archivedAt: null },
        orderBy: [{ position: 'asc' }, { id: 'asc' }],
        select: { id: true, position: true },
      });
      if (!sourceTasks.some(({ id }) => id === taskId)) {
        throw new NotFoundException('Không tìm thấy task trong column nguồn.');
      }

      let targetPosition: number;
      if (task.columnId === destinationColumn.id) {
        const reordered = sourceTasks
          .filter(({ id }) => id !== taskId)
          .map(({ id }) => id);
        targetPosition = Math.min(dto.position, reordered.length);
        reordered.splice(targetPosition, 0, taskId);

        for (const [position, id] of reordered.entries()) {
          const current = sourceTasks.find((item) => item.id === id);
          if (current?.position !== position) {
            await tx.task.updateMany({
              where: { id, columnId: task.columnId },
              data: { position },
            });
          }
        }
      } else {
        const remainingSource = sourceTasks.filter(({ id }) => id !== taskId);
        const destinationTasks = await tx.task.findMany({
          where: { columnId: destinationColumn.id, archivedAt: null },
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
          select: { id: true, position: true },
        });
        const reorderedDestination = destinationTasks.map(({ id }) => id);
        targetPosition = Math.min(dto.position, reorderedDestination.length);
        reorderedDestination.splice(targetPosition, 0, taskId);

        const moved = await tx.task.updateMany({
          where: { id: taskId, columnId: task.columnId, archivedAt: null },
          data: { columnId: destinationColumn.id },
        });
        if (moved.count !== 1) {
          throw new NotFoundException(
            'Task đã thay đổi hoặc không còn tồn tại.',
          );
        }

        for (const [position, item] of remainingSource.entries()) {
          await tx.task.updateMany({
            where: { id: item.id, columnId: task.columnId },
            data: { position },
          });
        }
        for (const [position, id] of reorderedDestination.entries()) {
          const current = destinationTasks.find((item) => item.id === id);
          if (current?.position !== position) {
            await tx.task.updateMany({
              where: { id, columnId: destinationColumn.id },
              data: { position },
            });
          }
        }
      }

      if (task.columnId !== destinationColumn.id) {
        record({
          boardId: task.column.boardId,
          taskId,
          action: ActivityAction.TASK_MOVED,
          metadata: {
            taskTitle: task.title,
            fromColumn: task.column.name,
            toColumn: destinationColumn.name,
            fromPosition: task.position,
            toPosition: targetPosition,
          },
        });
      } else if (task.position !== targetPosition) {
        record({
          boardId: task.column.boardId,
          taskId,
          action: ActivityAction.TASK_REORDERED,
          metadata: {
            taskTitle: task.title,
            columnName: task.column.name,
            oldPosition: task.position,
            newPosition: targetPosition,
          },
        });
      }

      const updatedTask = await tx.task.findUnique({
        where: { id: taskId },
        select: taskSelect,
      });
      if (!updatedTask) {
        throw new NotFoundException('Không tìm thấy task sau khi di chuyển.');
      }
      return this.toTaskResponse(updatedTask);
    });
    if (
      movedTask.columnId !== taskContext.columnId ||
      movedTask.position !== taskContext.position
    ) {
      void this.realtime?.emitWithActor(
        taskContext.column.boardId,
        movedTask.columnId === taskContext.columnId
          ? REALTIME_EVENTS.TASK_REORDERED
          : REALTIME_EVENTS.TASK_MOVED,
        movedTask.columnId === taskContext.columnId
          ? {
              taskId,
              columnId: movedTask.columnId,
              oldPosition: taskContext.position,
              newPosition: movedTask.position,
            }
          : {
              taskId,
              fromColumnId: taskContext.columnId,
              toColumnId: movedTask.columnId,
              oldPosition: taskContext.position,
              newPosition: movedTask.position,
              task: movedTask,
            },
        userId,
      );
    }
    return movedTask;
  }

  async setLabels(userId: string, taskId: string, dto: SetTaskLabelsDto) {
    if (new Set(dto.labelIds).size !== dto.labelIds.length) {
      throw new BadRequestException(
        'Danh sách label không được chứa ID trùng lặp.',
      );
    }

    const task = await this.getTaskContext(taskId, true);
    await this.boardsService.findOne(userId, task.column.boardId, 'write');
    let addedLabels: Array<{ id: string; name: string }> = [];
    let removedLabels: Array<{ labelId: string; label: { name: string } }> = [];

    const updatedTask = await withActivityTransaction(this.prisma, async (tx, record) => {
      const currentTask = await tx.task.findUnique({
        where: { id: taskId },
        select: {
          title: true,
          column: { select: { boardId: true } },
          labels: {
            select: {
              labelId: true,
              label: { select: { name: true } },
            },
          },
        },
      });
      if (!currentTask || currentTask.column.boardId !== task.column.boardId) {
        throw new NotFoundException('Không tìm thấy task.');
      }

      const labels =
        dto.labelIds.length === 0
          ? []
          : await tx.boardLabel.findMany({
              where: { id: { in: dto.labelIds } },
              select: { id: true, boardId: true, name: true },
            });
      if (labels.length !== dto.labelIds.length) {
        throw new NotFoundException('Không tìm thấy một hoặc nhiều label.');
      }
      if (labels.some((label) => label.boardId !== task.column.boardId)) {
        throw new BadRequestException(
          'Tất cả label phải thuộc cùng board với task.',
        );
      }

      const currentLabelIds = new Set(
        currentTask.labels.map(({ labelId }) => labelId),
      );
      const nextLabelIds = new Set(dto.labelIds);
      removedLabels = currentTask.labels.filter(
        ({ labelId }) => !nextLabelIds.has(labelId),
      );
      addedLabels = labels.filter(({ id }) => !currentLabelIds.has(id));

      if (removedLabels.length > 0) {
        await tx.taskLabel.deleteMany({
          where: {
            taskId,
            labelId: { in: removedLabels.map(({ labelId }) => labelId) },
          },
        });
      }
      if (addedLabels.length > 0) {
        await tx.taskLabel.createMany({
          data: addedLabels.map(({ id }) => ({ taskId, labelId: id })),
        });
      }

      for (const { labelId, label } of removedLabels) {
        record({
          boardId: task.column.boardId,
          taskId,
          action: ActivityAction.LABEL_REMOVED,
          metadata: {
            taskTitle: currentTask.title,
            labelId,
            labelName: label.name,
          },
        });
      }
      for (const label of addedLabels) {
        record({
          boardId: task.column.boardId,
          taskId,
          action: ActivityAction.LABEL_ADDED,
          metadata: {
            taskTitle: currentTask.title,
            labelId: label.id,
            labelName: label.name,
          },
        });
      }

      const updatedTask = await tx.task.findUnique({
        where: { id: taskId },
        select: taskSelect,
      });
      if (!updatedTask) {
        throw new NotFoundException('Không tìm thấy task.');
      }
      return this.toTaskResponse(updatedTask);
    });
    for (const label of removedLabels) {
      void this.realtime?.emitWithActor(
        task.column.boardId,
        REALTIME_EVENTS.TASK_LABEL_REMOVED,
        {
          taskId,
          labelId: label.labelId,
          label: { id: label.labelId, name: label.label.name },
        },
        userId,
      );
    }
    for (const label of addedLabels) {
      void this.realtime?.emitWithActor(
        task.column.boardId,
        REALTIME_EVENTS.TASK_LABEL_ADDED,
        { taskId, labelId: label.id, label },
        userId,
      );
    }
    return updatedTask;
  }

  async removeLabel(userId: string, taskId: string, labelId: string) {
    const task = await this.getTaskContext(taskId, true);
    await this.boardsService.findOne(userId, task.column.boardId, 'write');

    const label = await this.prisma.boardLabel.findUnique({
      where: { id: labelId },
      select: { id: true, boardId: true, name: true, color: true },
    });
    if (!label) {
      throw new NotFoundException('Không tìm thấy label.');
    }
    if (label.boardId !== task.column.boardId) {
      throw new BadRequestException('Label không thuộc cùng board với task.');
    }

    const result = await withActivityTransaction(this.prisma, async (tx, record) => {
      const removed = await tx.taskLabel.deleteMany({
        where: { taskId, labelId },
      });
      if (removed.count !== 1) {
        throw new NotFoundException('Label chưa được gán cho task này.');
      }

      record({
        boardId: task.column.boardId,
        taskId,
        action: ActivityAction.LABEL_REMOVED,
        metadata: {
          taskTitle: task.title,
          labelId,
          labelName: label.name,
        },
      });
      return { message: 'Đã xóa label khỏi task.' };
    });
    void this.realtime?.emitWithActor(
      task.column.boardId,
      REALTIME_EVENTS.TASK_LABEL_REMOVED,
      {
        taskId,
        labelId,
        label: { id: label.id, name: label.name, color: label.color },
      },
      userId,
    );
    return result;
  }

  async createChecklistItem(
    userId: string,
    taskId: string,
    dto: CreateChecklistItemDto,
  ) {
    const task = await this.getTaskContext(taskId, true);
    await this.boardsService.findOne(userId, task.column.boardId, 'write');

    const item = await withActivityTransaction(this.prisma, async (tx, record) => {
      const currentTask = await tx.task.findUnique({
        where: { id: taskId },
        select: { column: { select: { boardId: true } } },
      });
      if (!currentTask || currentTask.column.boardId !== task.column.boardId) {
        throw new NotFoundException('Không tìm thấy task.');
      }

      const currentPosition = await tx.taskChecklistItem.aggregate({
        where: { taskId },
        _max: { position: true },
      });

      const item = await tx.taskChecklistItem.create({
        data: {
          taskId,
          content: dto.content.trim(),
          position:
            currentPosition._max.position === null
              ? 0
              : currentPosition._max.position + 1,
        },
        select: checklistItemSelect,
      });
      record({
        boardId: task.column.boardId,
        taskId,
        action: ActivityAction.CHECKLIST_ITEM_CREATED,
        metadata: {
          taskTitle: task.title,
          itemId: item.id,
          content: item.content,
        },
      });
      return item;
    });
    void this.realtime?.emitWithActor(
      task.column.boardId,
      REALTIME_EVENTS.CHECKLIST_CREATED,
      { taskId, itemId: item.id, item },
      userId,
    );
    return item;
  }

  async findChecklistItems(userId: string, taskId: string) {
    const task = await this.getTaskContext(taskId);
    await this.boardsService.findOne(userId, task.column.boardId);

    const items = await this.prisma.taskChecklistItem.findMany({
      where: { taskId },
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
      select: checklistItemSelect,
    });

    return this.toChecklistResponse(items);
  }

  async updateChecklistItem(
    userId: string,
    itemId: string,
    dto: UpdateChecklistItemDto,
  ) {
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException(
        'Cần cung cấp nội dung hoặc trạng thái checklist.',
      );
    }

    const item = await this.getChecklistItemContext(itemId);
    await this.boardsService.findOne(userId, item.task.column.boardId, 'write');
    if (item.task.archivedAt) this.rejectArchivedWrite();

    const data: Prisma.TaskChecklistItemUpdateManyMutationInput = {};
    const contentChanged =
      dto.content !== undefined && dto.content.trim() !== item.content;
    const completionChanged =
      dto.isCompleted !== undefined && dto.isCompleted !== item.isCompleted;
    if (contentChanged && dto.content !== undefined) {
      data.content = dto.content.trim();
    }
    if (completionChanged && dto.isCompleted !== undefined) {
      data.isCompleted = dto.isCompleted;
    }

    const updatedItem = await withActivityTransaction(this.prisma, async (tx, record) => {
      if (contentChanged || completionChanged) {
        const updated = await tx.taskChecklistItem.updateMany({
          where: { id: itemId, taskId: item.taskId },
          data,
        });
        if (updated.count !== 1) {
          throw new NotFoundException('Không tìm thấy checklist item.');
        }

        if (contentChanged && dto.content !== undefined) {
          record({
            boardId: item.task.column.boardId,
            taskId: item.taskId,
            action: ActivityAction.CHECKLIST_ITEM_UPDATED,
            metadata: {
              taskTitle: item.task.title,
              itemId,
              changes: {
                content: {
                  oldValue: item.content,
                  newValue: dto.content.trim(),
                },
              },
            },
          });
        }
        if (completionChanged && dto.isCompleted !== undefined) {
          record({
            boardId: item.task.column.boardId,
            taskId: item.taskId,
            action: ActivityAction.CHECKLIST_ITEM_COMPLETED,
            metadata: {
              taskTitle: item.task.title,
              itemId,
              oldValue: item.isCompleted,
              newValue: dto.isCompleted,
            },
          });
        }
      }

      const updatedItem = await tx.taskChecklistItem.findUnique({
        where: { id: itemId },
        select: checklistItemSelect,
      });
      if (!updatedItem) {
        throw new NotFoundException('Không tìm thấy checklist item.');
      }
      return updatedItem;
    });
    if (contentChanged || completionChanged) {
      void this.realtime?.emitWithActor(
        item.task.column.boardId,
        completionChanged
          ? REALTIME_EVENTS.CHECKLIST_COMPLETED
          : REALTIME_EVENTS.CHECKLIST_UPDATED,
        { taskId: item.taskId, itemId, item: updatedItem },
        userId,
      );
    }
    return updatedItem;
  }

  async removeChecklistItem(userId: string, itemId: string) {
    const item = await this.getChecklistItemContext(itemId);
    await this.boardsService.findOne(userId, item.task.column.boardId, 'write');
    if (item.task.archivedAt) this.rejectArchivedWrite();

    const result = await withActivityTransaction(this.prisma, async (tx, record) => {
      const deleted = await tx.taskChecklistItem.deleteMany({
        where: { id: itemId, taskId: item.taskId },
      });
      if (deleted.count !== 1) {
        throw new NotFoundException('Không tìm thấy checklist item.');
      }

      record({
        boardId: item.task.column.boardId,
        taskId: item.taskId,
        action: ActivityAction.CHECKLIST_ITEM_DELETED,
        metadata: {
          taskTitle: item.task.title,
          itemId,
          content: item.content,
        },
      });

      const remaining = await tx.taskChecklistItem.findMany({
        where: { taskId: item.taskId },
        orderBy: [{ position: 'asc' }, { id: 'asc' }],
        select: { id: true },
      });
      for (const [position, remainingItem] of remaining.entries()) {
        const updated = await tx.taskChecklistItem.updateMany({
          where: { id: remainingItem.id, taskId: item.taskId },
          data: { position },
        });
        if (updated.count !== 1) {
          throw new NotFoundException('Không tìm thấy checklist item.');
        }
      }

      return { message: 'Đã xóa checklist item.' };
    });
    void this.realtime?.emitWithActor(
      item.task.column.boardId,
      REALTIME_EVENTS.CHECKLIST_DELETED,
      { taskId: item.taskId, itemId },
      userId,
    );
    return result;
  }

  async reorderChecklistItems(
    userId: string,
    taskId: string,
    dto: ReorderChecklistItemsDto,
  ) {
    if (new Set(dto.itemIds).size !== dto.itemIds.length) {
      throw new BadRequestException(
        'Danh sách checklist không được chứa ID trùng lặp.',
      );
    }

    const task = await this.getTaskContext(taskId, true);
    await this.boardsService.findOne(userId, task.column.boardId, 'write');

    const reordered = await withActivityTransaction(this.prisma, async (tx, record) => {
      const currentTask = await tx.task.findUnique({
        where: { id: taskId },
        select: { column: { select: { boardId: true } } },
      });
      if (!currentTask || currentTask.column.boardId !== task.column.boardId) {
        throw new NotFoundException('Không tìm thấy task.');
      }

      const currentItems = await tx.taskChecklistItem.findMany({
        where: { taskId },
        orderBy: [{ position: 'asc' }, { id: 'asc' }],
        select: { id: true, position: true },
      });
      const currentIds = new Set(currentItems.map(({ id }) => id));
      if (
        dto.itemIds.length !== currentIds.size ||
        dto.itemIds.some((id) => !currentIds.has(id))
      ) {
        throw new BadRequestException(
          'Danh sách phải chứa đầy đủ checklist item thuộc task này.',
        );
      }

      const orderChanged = currentItems.some(
        ({ id }, position) => dto.itemIds[position] !== id,
      );
      if (orderChanged) {
        for (const [position, id] of dto.itemIds.entries()) {
          const current = currentItems.find((item) => item.id === id);
          if (current?.position !== position) {
            const updated = await tx.taskChecklistItem.updateMany({
              where: { id, taskId },
              data: { position },
            });
            if (updated.count !== 1) {
              throw new NotFoundException('Không tìm thấy checklist item.');
            }
          }
        }
      }

      if (orderChanged) {
        record({
          boardId: task.column.boardId,
          taskId,
          action: ActivityAction.CHECKLIST_REORDERED,
          metadata: {
            taskTitle: task.title,
            oldItemIds: currentItems.map(({ id }) => id),
            newItemIds: dto.itemIds,
          },
        });
      }

      const items = await tx.taskChecklistItem.findMany({
        where: { taskId },
        orderBy: [{ position: 'asc' }, { id: 'asc' }],
        select: checklistItemSelect,
      });
      return {
        response: this.toChecklistResponse(items),
        orderChanged,
      };
    });
    if (reordered.orderChanged) {
      void this.realtime?.emitWithActor(
        task.column.boardId,
        REALTIME_EVENTS.CHECKLIST_REORDERED,
        {
          taskId,
          items: reordered.response.items.map((item) => ({
            id: item.id,
            position: item.position,
          })),
        },
        userId,
      );
    }
    return reordered.response;
  }

  async setArchived(userId: string, taskId: string, archive: boolean) {
    const task = await this.getTaskContext(taskId);
    await this.boardsService.findOne(userId, task.column.boardId, 'write');
    if (Boolean(task.archivedAt) === archive) return { archivedAt: task.archivedAt };

    const archivedAt = archive ? new Date() : null;
    await withActivityTransaction(this.prisma, async (tx, record) => {
      const position = archive ? undefined : (await tx.task.aggregate({
        where: { columnId: task.columnId, archivedAt: null },
        _max: { position: true },
      }))._max.position;
      const result = await tx.task.updateMany({
        where: { id: taskId, columnId: task.columnId, archivedAt: task.archivedAt },
        data: { archivedAt, ...(position !== undefined ? { position: (position ?? -1) + 1 } : {}) },
      });
      if (result.count !== 1) throw new ConflictException('Task đã thay đổi. Hãy tải lại và thử lại.');
      record({
        boardId: task.column.boardId,
        taskId,
        action: archive ? ActivityAction.TASK_ARCHIVED : ActivityAction.TASK_RESTORED,
        metadata: { taskTitle: task.title, columnName: task.column.name },
      });
    });
    void this.realtime?.emitWithActor(
      task.column.boardId,
      archive ? REALTIME_EVENTS.TASK_ARCHIVED : REALTIME_EVENTS.TASK_RESTORED,
      { taskId, columnId: task.columnId },
      userId,
    );
    return { archivedAt };
  }

  async remove(userId: string, taskId: string) {
    const task = await this.getTaskContext(taskId);
    await this.boardsService.findOne(userId, task.column.boardId, 'manage');
    if (!task.archivedAt) throw new ConflictException('Hãy lưu trữ task trước khi xóa vĩnh viễn.');

    const result = await withActivityTransaction(this.prisma, async (tx, record) => {
      record({
        boardId: task.column.boardId,
        taskId,
        action: ActivityAction.TASK_DELETED,
        metadata: {
          taskTitle: task.title,
          columnName: task.column.name,
          priority: task.priority,
          position: task.position,
        },
      });

      const deleted = await tx.task.deleteMany({
        where: { id: taskId, columnId: task.columnId, archivedAt: task.archivedAt },
      });
      if (deleted.count !== 1) {
        throw new NotFoundException('Không tìm thấy task.');
      }

      return { message: 'Đã xóa task.' };
    });
    void this.realtime?.emitWithActor(
      task.column.boardId,
      REALTIME_EVENTS.TASK_DELETED,
      {
        taskId,
        columnId: task.columnId,
        taskTitle: task.title,
      },
      userId,
    );
    return result;
  }

  private async getTaskContext(taskId: string, writable = false) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      select: {
        isCompleted: true,
        reviewPending: true,
        isBlocked: true,
        archivedAt: true,
        id: true,
        columnId: true,
        title: true,
        description: true,
        githubPullRequestUrl: true,
        priority: true,
        assigneeId: true,
        position: true,
        dueDate: true,
        assignee: { select: { id: true, fullName: true } },
        column: {
          select: { boardId: true, name: true, position: true },
        },
      },
    });
    if (!task) {
      throw new NotFoundException('Không tìm thấy task.');
    }
    if (writable && task.archivedAt) this.rejectArchivedWrite();
    return task;
  }

  private rejectArchivedWrite(): never {
    throw new ConflictException('Hãy khôi phục task trước khi chỉnh sửa.');
  }

  private async getChecklistItemContext(itemId: string) {
    const item = await this.prisma.taskChecklistItem.findUnique({
      where: { id: itemId },
      select: {
        id: true,
        taskId: true,
        content: true,
        isCompleted: true,
        task: {
          select: {
            archivedAt: true,
            title: true,
            column: { select: { boardId: true } },
          },
        },
      },
    });
    if (!item) {
      throw new NotFoundException('Không tìm thấy checklist item.');
    }
    return item;
  }

  private async getCommentContext(commentId: string) {
    const comment = await this.prisma.taskComment.findUnique({
      where: { id: commentId },
      select: {
        id: true,
        taskId: true,
        authorId: true,
        task: {
          select: {
            archivedAt: true,
            title: true,
            column: { select: { boardId: true } },
          },
        },
      },
    });
    if (!comment) {
      throw new NotFoundException('Không tìm thấy bình luận.');
    }
    return comment;
  }

  private async getChecklistProgress(taskId: string) {
    const [totalItems, completedItems] = await Promise.all([
      this.prisma.taskChecklistItem.count({ where: { taskId } }),
      this.prisma.taskChecklistItem.count({
        where: { taskId, isCompleted: true },
      }),
    ]);

    return {
      totalItems,
      completedItems,
      progress:
        totalItems === 0 ? 0 : Math.round((completedItems / totalItems) * 100),
    };
  }

  private toChecklistResponse<T extends { isCompleted: boolean }>(items: T[]) {
    const totalItems = items.length;
    const completedItems = items.filter(
      ({ isCompleted }) => isCompleted,
    ).length;
    return {
      items,
      totalItems,
      completedItems,
      progress:
        totalItems === 0 ? 0 : Math.round((completedItems / totalItems) * 100),
    };
  }

  private async requireGroupMember(groupId: string, userId: string) {
    const membership = await this.prisma.membership.findUnique({
      where: { groupId_userId: { groupId, userId } },
      select: { userId: true },
    });
    if (!membership) {
      throw new BadRequestException(
        'Người được giao task không phải thành viên của project.',
      );
    }
  }

  private parseDueDateBound(value: string, endOfDay = false) {
    const date = new Date(value);
    if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      date.setUTCHours(23, 59, 59, 999);
    }
    return date;
  }

  private toTaskResponse(task: TaskWithLabels) {
    const { labels, ...taskData } = task;
    return { ...taskData, labels: labels.map(({ label }) => label) };
  }
}
