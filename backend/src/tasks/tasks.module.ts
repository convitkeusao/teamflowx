import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { BoardsModule } from '../boards/boards.module.js';
import { PrismaModule } from '../common/prisma/prisma.module.js';
import {
  BoardTasksController,
  ChecklistItemsController,
  TaskCommentsController,
  TasksController,
} from './tasks.controller.js';
import { TasksService } from './tasks.service.js';
import { RealtimeModule } from '../realtime/realtime.module.js';

@Module({
  imports: [AuthModule, BoardsModule, PrismaModule, RealtimeModule],
  controllers: [
    BoardTasksController,
    TasksController,
    ChecklistItemsController,
    TaskCommentsController,
  ],
  providers: [TasksService],
})
export class TasksModule {}
