import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  FolderKanban,
  Plus,
  Sparkles,
} from "lucide-react";
import {
  INITIAL_TASKS,
  sortSubtasksChronologically,
  type TaskItem,
  type TaskPriority,
  type TaskStatus,
} from "../services/tasksMock";

interface PlanRow {
  id: string;
  taskId: string;
  title: string;
  parentTitle?: string;
  status: TaskStatus;
  priority: TaskPriority;
  hour: number; // 0..23
  minute: number; // 0..59
  durationHours: number;
  aiGenerated?: boolean;
  completed?: boolean;
}

const HOURS = Array.from({ length: 24 }, (_, h) => h);
const HOUR_COL_WIDTH = 64; // px cho mỗi giờ trên trục 24h

const STATUS_META: Record<
  TaskStatus,
  { label: string; badgeClass: string; barClass: string }
> = {
  todo: {
    label: "To Do",
    badgeClass:
      "bg-slate-500/12 text-slate-700 dark:text-slate-300 border-slate-500/25",
    barClass: "bg-slate-500/80 border-slate-600 text-white",
  },
  in_progress: {
    label: "In Progress",
    badgeClass:
      "bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/25",
    barClass: "bg-blue-600 border-blue-700 text-white",
  },
  done: {
    label: "Done",
    badgeClass:
      "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    barClass: "bg-emerald-600 border-emerald-700 text-white",
  },
};

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const next = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return toDateKey(next);
}

function formatDisplayDate(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  return date.toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatHourMinute(hour: number, minute: number): string {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function buildRowsForDate(
  tasks: TaskItem[],
  selectedDateKey: string,
): PlanRow[] {
  const rows: PlanRow[] = [];

  for (const task of tasks) {
    const sortedSubs = sortSubtasksChronologically(task.subtasks);
    const matchingSubs = sortedSubs.filter(
      (st) => st.scheduledAt.slice(0, 10) === selectedDateKey,
    );

    for (const sub of matchingSubs) {
      const dt = new Date(sub.scheduledAt);
      rows.push({
        id: sub.id,
        taskId: task.id,
        title: sub.title,
        parentTitle: task.title,
        status: sub.completed ? "done" : task.status,
        priority: task.priority,
        hour: dt.getHours(),
        minute: dt.getMinutes(),
        durationHours: 1.5,
        aiGenerated: task.aiGenerated,
        completed: sub.completed,
      });
    }
  }

  return rows.sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute));
}

export function PlanPage() {
  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS);
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    toDateKey(new Date()),
  );
  const [statusFilter, setStatusFilter] = useState<"all" | TaskStatus>("all");
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const syncNow = () => setNow(new Date());

    // Cập nhật mỗi 15 giây để kim trượt mượt mà mà vẫn nhẹ CPU
    const intervalId = window.setInterval(syncNow, 15_000);

    // Cập nhật ngay khi người dùng chuyển về lại tab trình duyệt
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        syncNow();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  const todayKey = toDateKey(new Date());

  // Danh sách các ngày có subtask/công việc để chuyển nhanh
  const availableDates = useMemo(() => {
    const set = new Set<string>();
    tasks.forEach((t) => {
      t.subtasks.forEach((s) => {
        const key = s.scheduledAt.slice(0, 10);
        if (key) set.add(key);
      });
    });
    return Array.from(set).sort();
  }, [tasks]);

  const rows = useMemo(() => {
    const list = buildRowsForDate(tasks, selectedDate);
    if (statusFilter === "all") return list;
    return list.filter((r) => r.status === statusFilter);
  }, [tasks, selectedDate, statusFilter]);

  const handleStatusChange = (row: PlanRow, nextStatus: TaskStatus) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== row.taskId) return task;

        const hasSubtask = task.subtasks.some((s) => s.id === row.id);
        if (hasSubtask) {
          const updatedSubtasks = task.subtasks.map((s) =>
            s.id === row.id ? { ...s, completed: nextStatus === "done" } : s,
          );

          // Đồng bộ trạng thái task cha theo thao tác người dùng
          const nextTaskStatus: TaskStatus =
            nextStatus === "done" && updatedSubtasks.every((s) => s.completed)
              ? "done"
              : nextStatus === "done"
                ? task.status
                : nextStatus;

          return {
            ...task,
            status: nextTaskStatus,
            subtasks: updatedSubtasks,
          };
        }

        return { ...task, status: nextStatus };
      }),
    );
  };

  const isTodaySelected = toDateKey(now) === selectedDate;
  const currentTimeOffsetPx =
    (now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600) *
    HOUR_COL_WIDTH;
  const totalTimelineWidth = HOURS.length * HOUR_COL_WIDTH;

  return (
    <section className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="m-0 text-2xl font-semibold tracking-tight text-text md:text-[28px]">
            Daily Timeline Plan
          </h1>
          <p className="mt-1 mb-0 text-sm text-text-secondary">
            Lịch công việc chi tiết theo từng khung giờ trong ngày (00:00 –
            23:00).
          </p>
        </div>

        {/* Date Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedDate((prev) => shiftDateKey(prev, -1))}
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg border border-border bg-surface text-text transition-colors hover:bg-bg"
            aria-label="Ngày trước"
          >
            <ChevronLeft size={16} />
          </button>

          <label className="flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-sm font-medium text-text">
            <Calendar size={15} className="text-primary" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) =>
                e.target.value && setSelectedDate(e.target.value)
              }
              className="cursor-pointer bg-transparent text-text outline-none"
            />
          </label>

          <button
            type="button"
            onClick={() => setSelectedDate(todayKey)}
            disabled={selectedDate === todayKey}
            className="h-9 cursor-pointer rounded-lg border border-border bg-surface px-3 text-xs font-medium text-text transition-colors hover:bg-bg disabled:cursor-default disabled:opacity-50"
          >
            Hôm nay
          </button>

          <button
            type="button"
            onClick={() => setSelectedDate((prev) => shiftDateKey(prev, 1))}
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg border border-border bg-surface text-text transition-colors hover:bg-bg"
            aria-label="Ngày kế tiếp"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Quick Date Pills & Status Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-medium text-text-secondary">
            Ngày có lịch:
          </span>
          {availableDates.map((dKey) => {
            const active = dKey === selectedDate;
            return (
              <button
                key={dKey}
                type="button"
                onClick={() => setSelectedDate(dKey)}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "bg-primary text-white"
                    : "bg-bg text-text-secondary hover:text-text"
                }`}
              >
                {dKey}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          {(["all", "todo", "in_progress", "done"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                statusFilter === st
                  ? "bg-primary/15 text-primary border border-primary/30"
                  : "text-text-secondary hover:bg-bg hover:text-text"
              }`}
            >
              {st === "all" ? "Tất cả" : STATUS_META[st].label}
            </button>
          ))}
        </div>
      </div>

      {/* Jira-like Timeline Container */}
      <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-xs">
        <div className="no-scrollbar flex overflow-x-auto">
          {/* Left Pane: Work / Status / Time */}
          <div className="w-[380px] shrink-0 border-r border-border md:w-[460px]">
            {/* Left Header */}
            <div className="grid h-12 grid-cols-[1fr_104px_74px] items-center border-b border-border bg-bg/60 px-3 text-xs font-semibold text-text-secondary">
              <span>Work</span>
              <span>Status</span>
              <span className="text-right">Time</span>
            </div>

            {/* Section Group Row (giống "Sprints" trong Jira) */}
            <div className="flex h-9 items-center justify-between border-b border-border bg-bg/40 px-3 text-xs font-semibold text-text">
              <span className="capitalize">
                {formatDisplayDate(selectedDate)}
              </span>
              <span className="text-text-secondary">{rows.length} items</span>
            </div>

            {/* Task Rows */}
            {rows.length === 0 ? (
              <div className="flex h-36 flex-col items-center justify-center gap-1.5 px-4 text-center">
                <Clock size={18} className="text-text-secondary" />
                <p className="m-0 text-sm font-medium text-text">
                  Không có công việc nào trong ngày {selectedDate}
                </p>
                <p className="m-0 text-xs text-text-secondary">
                  Chọn ngày khác hoặc thêm lịch ở trang Tasks.
                </p>
              </div>
            ) : (
              rows.map((row) => {
                const meta = STATUS_META[row.status];
                return (
                  <div
                    key={row.id}
                    className="grid h-14 grid-cols-[1fr_104px_74px] items-center gap-2 border-b border-border/70 px-3 transition-colors hover:bg-bg/40"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/tasks/${row.taskId}`}
                        className="flex items-center gap-1.5 truncate text-sm font-medium text-text hover:text-primary"
                        title={row.title}
                      >
                        <FolderKanban
                          size={14}
                          className="shrink-0 text-primary"
                        />
                        <span className="truncate">{row.title}</span>
                        {row.aiGenerated && (
                          <Sparkles
                            size={12}
                            className="shrink-0 text-amber-500"
                          />
                        )}
                      </Link>
                      {row.parentTitle && (
                        <p className="m-0 truncate pl-5 text-[11px] text-text-secondary">
                          {row.parentTitle}
                        </p>
                      )}
                    </div>

                    <select
                      value={row.status}
                      onChange={(e) =>
                        handleStatusChange(row, e.target.value as TaskStatus)
                      }
                      aria-label={`Trạng thái ${row.title}`}
                      className={`h-7 cursor-pointer rounded-md border px-2 text-xs font-medium outline-none ${meta.badgeClass}`}
                    >
                      <option value="todo">To Do</option>
                      <option value="in_progress">In Progress</option>
                      <option value="done">Done</option>
                    </select>

                    <span className="text-right font-mono text-xs font-medium text-text-secondary">
                      {formatHourMinute(row.hour, row.minute)}
                    </span>
                  </div>
                );
              })
            )}

            {/* Footer "+ Create" giống Jira */}
            <div className="flex h-11 items-center justify-between bg-bg/30 px-3 text-xs">
              <Link
                to="/tasks"
                className="inline-flex items-center gap-1.5 font-medium text-text-secondary hover:text-text"
              >
                <Plus size={14} />
                <span>Create in Tasks</span>
              </Link>
              <span className="text-text-secondary">
                {rows.length} of {rows.length}
              </span>
            </div>
          </div>

          {/* Right Pane: 24 Hours Timeline */}
          <div
            className="no-scrollbar relative flex-1 overflow-x-auto"
            style={{ minWidth: `${totalTimelineWidth}px` }}
          >
            {/* 24-Hour Header */}
            <div
              className="grid h-12 border-b border-border bg-bg/60"
              style={{
                gridTemplateColumns: `repeat(24, ${HOUR_COL_WIDTH}px)`,
              }}
            >
              {HOURS.map((hour) => (
                <div
                  key={hour}
                  className="flex flex-col items-center justify-center border-r border-border/60 text-[11px] font-medium text-text-secondary"
                >
                  <span>{String(hour).padStart(2, "0")}:00</span>
                </div>
              ))}
            </div>

            {/* Sub-header row aligned with group bar */}
            <div
              className="grid h-9 border-b border-border bg-bg/40"
              style={{
                gridTemplateColumns: `repeat(24, ${HOUR_COL_WIDTH}px)`,
              }}
            >
              {HOURS.map((hour) => (
                <div
                  key={hour}
                  className="border-r border-border/40"
                  aria-hidden="true"
                />
              ))}
            </div>

            {/* Timeline Body + Vertical Hour Grid Lines */}
            <div className="relative">
              {/* Vertical hour lines */}
              <div
                className="pointer-events-none absolute inset-0 grid"
                style={{
                  gridTemplateColumns: `repeat(24, ${HOUR_COL_WIDTH}px)`,
                }}
                aria-hidden="true"
              >
                {HOURS.map((hour) => (
                  <div
                    key={hour}
                    className="h-full border-r border-border/50"
                  />
                ))}
              </div>

              {/* Current Time Marker (khi xem đúng ngày hôm nay) */}
              {isTodaySelected && (
                <div
                  className="pointer-events-none absolute top-0 bottom-0 z-20 w-[2px] bg-blue-500 transition-[left] duration-500 ease-linear"
                  style={{ left: `${currentTimeOffsetPx}px` }}
                  title={`Hiện tại: ${formatHourMinute(now.getHours(), now.getMinutes())}`}
                >
                  <span className="absolute -top-1 -left-[4px] h-2.5 w-2.5 rounded-full bg-blue-500" />
                  <span className="absolute -top-5 left-2 rounded bg-blue-600 px-1.5 py-0.5 font-mono text-[10px] leading-none font-medium text-white shadow-xs">
                    {formatHourMinute(now.getHours(), now.getMinutes())}
                  </span>
                </div>
              )}

              {/* Task Bars */}
              {rows.length === 0 ? (
                <div className="h-36" />
              ) : (
                rows.map((row) => {
                  const startHourDecimal = row.hour + row.minute / 60;
                  const leftPx = startHourDecimal * HOUR_COL_WIDTH;
                  const maxAvailableHours = Math.max(
                    0.75,
                    24 - startHourDecimal,
                  );
                  const widthPx =
                    Math.min(row.durationHours, maxAvailableHours) *
                    HOUR_COL_WIDTH;
                  const meta = STATUS_META[row.status];

                  return (
                    <div
                      key={row.id}
                      className="relative flex h-14 items-center border-b border-border/70"
                    >
                      <Link
                        to={`/tasks/${row.taskId}`}
                        style={{
                          left: `${leftPx}px`,
                          width: `${Math.max(widthPx, 56)}px`,
                        }}
                        title={`${formatHourMinute(row.hour, row.minute)} - ${row.title}`}
                        className={`group absolute z-10 flex h-8 items-center gap-1.5 overflow-hidden rounded-md border px-2.5 text-xs font-medium shadow-xs transition-transform hover:scale-[1.01] ${meta.barClass}`}
                      >
                        <span className="shrink-0 font-mono text-[11px] opacity-90">
                          {formatHourMinute(row.hour, row.minute)}
                        </span>
                        <span className="truncate">{row.title}</span>
                      </Link>
                    </div>
                  );
                })
              )}

              {/* Bottom spacer row matching "+ Create" */}
              <div className="h-11 bg-bg/30" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
