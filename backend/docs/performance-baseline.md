# TeamflowX performance baseline

Set `PERFORMANCE_SAMPLE_RATE=1` for a short staging run to collect every HTTP
trace and realtime flush sample. The default is `0`. Use a lower fraction for
sustained traffic.

- Correlate the browser request with the app log using `X-Request-Id`.
  `Server-Timing` reports the phases completed before the handler result.
  The `http_performance` log measures from app middleware to response finish
  or early close. Use the browser waterfall for the full network duration.
- For `POST /boards/:boardId/tasks`, capture no-assignee, self-assignee and
  other-assignee samples. Repeat at the same concurrency against one column
  and against different columns. `transaction_begin` includes acquisition
  and transaction setup. `task_order_lock` includes the lock statement
  round-trip. `transaction_finalize` includes commit or rollback.
- Compare `/health/live` and `/health/ready` through the same ingress. From
  Railway, verify the effective DB hostname and region for API and worker,
  without exporting credentials. Check connection counts and lock waits in
  PostgreSQL before tuning the pool or changing indexes.
- Deploy a staging frontend build with `VITE_REALTIME_WS_UPGRADE=true`.
  Compare transport, join acknowledgement, reconnects, and event-to-render
  time with the polling build. The `realtime_flush_performance` log reports
  queue age, room lookup, database phase duration and batch size.

Record sample size, concurrency, p50/p95/p99, error rates, board size and
running commit for each comparison. The span counts record instrumented
application operations. To distinguish individual Prisma-generated SQL
statements, use a short staging-only query trace or PostgreSQL statistics.
