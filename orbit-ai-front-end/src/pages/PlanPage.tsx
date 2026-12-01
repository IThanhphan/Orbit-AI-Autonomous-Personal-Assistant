import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Flag,
  FolderKanban,
  GripVertical,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Sparkles,
} from "lucide-react";
import {
  formatEstimatedDuration,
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
  note?: string;
  status: TaskStatus;
  priority: TaskPriority;
  hour: number; // 0..23
  minute: number; // 0..59
  estimatedMinutes?: number;
  durationMinutes: number;
  aiGenerated?: boolean;
  completed?: boolean;
}

interface HoverTooltipState {
  row: PlanRow;
  x: number;
  y: number;
}

type DragMode = "move" | "resize-left" | "resize-right";

interface DragState {
  rowId: string;
  taskId: string;
  mode: DragMode;
  initialClientX: number;
  initialStartMinutes: number;
  initialDurationMinutes: number;
  previewStartMinutes: number;
  previewDurationMinutes: number;
  hasMoved: boolean;
}

interface RowReorderState {
  draggedId: string;
  targetId: string;
  position: "above" | "below";
}

const SLOT_MINUTES = 30;
const TOTAL_SLOTS = (24 * 60) / SLOT_MINUTES; // 48 khung 30 phút
const SLOTS = Array.from({ length: TOTAL_SLOTS }, (_, idx) => idx);
const SLOT_COL_WIDTH = 60; // px cho mỗi khung 30 phút
const PX_PER_MINUTE = SLOT_COL_WIDTH / SLOT_MINUTES; // 2px / phút
const SNAP_MINUTES = 15; // Bước nhảy 15 phút khi kéo hoặc kéo giãn
const MIN_DURATION_MINUTES = 15;
const DRAG_THRESHOLD_PX = 4;
const TOTAL_DAY_MINUTES = 24 * 60;
const DEFAULT_ESTIMATED_MINUTES = 45;
const TOOLTIP_WIDTH = 304;
const TOOLTIP_HEIGHT = 210;

const STATUS_META: Record<
  TaskStatus,
  { label: string; badgeClass: string; barClass: string; dotClass: string }
> = {
  todo: {
    label: "To Do",
    badgeClass:
      "bg-slate-500/12 text-slate-700 dark:text-slate-300 border-slate-500/25",
    barClass: "bg-slate-500/80 border-slate-600 text-white",
    dotClass: "bg-slate-400",
  },
  in_progress: {
    label: "In Progress",
    badgeClass:
      "bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/25",
    barClass: "bg-blue-600 border-blue-700 text-white",
    dotClass: "bg-blue-500",
  },
  done: {
    label: "Done",
    badgeClass:
      "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    barClass: "bg-emerald-600 border-emerald-700 text-white",
    dotClass: "bg-emerald-500",
  },
};

const PRIORITY_META: Record<
  TaskPriority,
  { label: string; className: string }
> = {
  high: {
    label: "Ưu tiên cao",
    className:
      "bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25",
  },
  medium: {
    label: "Trung bình",
    className:
      "bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25",
  },
  low: {
    label: "Thấp",
    className:
      "bg-slate-500/12 text-slate-600 dark:text-slate-400 border-slate-500/25",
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

function formatMinutesAsTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(TOTAL_DAY_MINUTES, totalMinutes));
  if (clamped === TOTAL_DAY_MINUTES) return "24:00";
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return formatHourMinute(h, m);
}

function formatSlotLabel(slotIndex: number): string {
  const totalMinutes = slotIndex * SLOT_MINUTES;
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function formatEndTime(
  hour: number,
  minute: number,
  estimatedMinutes?: number,
): string {
  if (!estimatedMinutes || estimatedMinutes <= 0) {
    return formatHourMinute(hour, minute);
  }
  const totalMinutes = hour * 60 + minute + estimatedMinutes;
  return `${formatHourMinute(hour, minute)} – ${formatMinutesAsTime(totalMinutes)}`;
}

function updateScheduledAtTime(
  scheduledAt: string,
  newStartMinutes: number,
): string {
  const h = Math.floor(newStartMinutes / 60);
  const m = newStartMinutes % 60;
  const timePart = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`;

  if (scheduledAt.includes("T")) {
    const datePart = scheduledAt.slice(0, 10);
    const suffixMatch = scheduledAt.slice(19);
    return `${datePart}T${timePart}${suffixMatch}`;
  }

  return `${scheduledAt.slice(0, 10)}T${timePart}`;
}

function buildRowsForDate(
  tasks: TaskItem[],
  selectedDateKey: string,
  customOrderIds?: string[],
): PlanRow[] {
  const rows: PlanRow[] = [];

  for (const task of tasks) {
    const sortedSubs = sortSubtasksChronologically(task.subtasks);
    const matchingSubs = sortedSubs.filter(
      (st) => st.scheduledAt.slice(0, 10) === selectedDateKey,
    );

    for (const sub of matchingSubs) {
      const dt = new Date(sub.scheduledAt);
      const estMin =
        sub.estimatedMinutes && sub.estimatedMinutes > 0
          ? sub.estimatedMinutes
          : undefined;
      const effectiveMinutes = estMin ?? DEFAULT_ESTIMATED_MINUTES;

      rows.push({
        id: sub.id,
        taskId: task.id,
        title: sub.title,
        parentTitle: task.title,
        note: sub.note,
        status: sub.completed ? "done" : task.status,
        priority: task.priority,
        hour: dt.getHours(),
        minute: dt.getMinutes(),
        estimatedMinutes: estMin,
        durationMinutes: effectiveMinutes,
        aiGenerated: task.aiGenerated,
        completed: sub.completed,
      });
    }
  }

  // Mặc định sắp xếp theo giờ bắt đầu
  rows.sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute));

  // Nếu người dùng đã kéo thả đổi vị trí trong ngày này -> áp dụng thứ tự tùy chỉnh
  if (customOrderIds && customOrderIds.length > 0) {
    const orderMap = new Map(customOrderIds.map((id, idx) => [id, idx]));
    rows.sort((a, b) => {
      const idxA = orderMap.get(a.id);
      const idxB = orderMap.get(b.id);
      if (idxA !== undefined && idxB !== undefined) return idxA - idxB;
      if (idxA !== undefined) return -1;
      if (idxB !== undefined) return 1;
      return a.hour * 60 + a.minute - (b.hour * 60 + b.minute);
    });
  }

  return rows;
}

function SubtaskFloatingTooltip({
  hoverState,
}: {
  hoverState: HoverTooltipState;
}) {
  const { row, x, y } = hoverState;
  const statusMeta = STATUS_META[row.status];
  const priorityMeta = PRIORITY_META[row.priority];
  const estLabel = formatEstimatedDuration(row.estimatedMinutes);
  const timeRange = formatEndTime(row.hour, row.minute, row.estimatedMinutes);

  const viewportW = typeof window !== "undefined" ? window.innerWidth : 1280;
  const viewportH = typeof window !== "undefined" ? window.innerHeight : 800;
  const offset = 14;

  const left =
    x + offset + TOOLTIP_WIDTH > viewportW - 12
      ? Math.max(12, x - TOOLTIP_WIDTH - offset)
      : x + offset;

  const top =
    y + offset + TOOLTIP_HEIGHT > viewportH - 12
      ? Math.max(12, y - TOOLTIP_HEIGHT - offset)
      : y + offset;

  return (
    <div
      role="tooltip"
      style={{
        left: `${left}px`,
        top: `${top}px`,
        width: `${TOOLTIP_WIDTH}px`,
      }}
      className="pointer-events-none fixed z-50 rounded-xl border border-border bg-surface p-3.5 text-left shadow-xl"
    >
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${statusMeta.badgeClass}`}
        >
          {statusMeta.label}
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${priorityMeta.className}`}
        >
          <Flag size={10} />
          {priorityMeta.label}
        </span>
        {row.aiGenerated && (
          <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/25 bg-amber-500/12 px-1.5 py-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">
            <Sparkles size={10} />
            AI
          </span>
        )}
      </div>

      <p className="m-0 text-sm leading-snug font-semibold text-text">
        {row.title}
      </p>

      {row.parentTitle && (
        <div className="mt-1.5 flex items-start gap-1.5 text-xs text-text-secondary">
          <FolderKanban size={13} className="mt-0.5 shrink-0 text-primary" />
          <span className="line-clamp-2">{row.parentTitle}</span>
        </div>
      )}

      <div className="mt-2.5 flex items-center justify-between border-t border-border/70 pt-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-mono font-medium text-text">
          <Clock size={12} className="text-primary" />
          {timeRange}
        </span>
        {estLabel && (
          <span className="rounded bg-bg px-1.5 py-0.5 font-mono text-[11px] font-medium text-text-secondary">
            ~{estLabel}
          </span>
        )}
      </div>

      {row.note && (
        <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-bg/80 p-2 text-xs text-text-secondary">
          <FileText size={12} className="mt-0.5 shrink-0 text-primary" />
          <p className="m-0 leading-relaxed">{row.note}</p>
        </div>
      )}
    </div>
  );
}

export function PlanPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS);
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    toDateKey(new Date()),
  );
  const [statusFilter, setStatusFilter] = useState<"all" | TaskStatus>("all");
  const [now, setNow] = useState<Date>(() => new Date());
  const [hoverState, setHoverState] = useState<HoverTooltipState | null>(null);
  const [isLeftPaneCollapsed, setIsLeftPaneCollapsed] = useState(false);

  // State kéo thanh bar ngang trên timeline
  const [dragState, setDragState] = useState<DragState | null>(null);

  // State kéo thả đổi vị trí các dòng task ở cột bên trái
  const [rowOrderByDate, setRowOrderByDate] = useState<
    Record<string, string[]>
  >({});
  const [reorderState, setReorderState] = useState<RowReorderState | null>(
    null,
  );

  const timelineScrollRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<DragState | null>(null);
  const justDraggedRef = useRef<boolean>(false);

  useEffect(() => {
    const syncNow = () => setNow(new Date());
    const intervalId = window.setInterval(syncNow, 15_000);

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

  // Xử lý di chuyển ngang (move) và kéo giãn 2 đầu (resize-left / resize-right) trên timeline
  useEffect(() => {
    if (!dragState) return;

    const activeCursor = dragState.mode === "move" ? "grabbing" : "ew-resize";
    document.body.style.cursor = activeCursor;
    document.body.style.userSelect = "none";

    const handlePointerMove = (e: PointerEvent) => {
      const current = dragStateRef.current;
      if (!current) return;

      const deltaPx = e.clientX - current.initialClientX;
      const hasMoved =
        current.hasMoved || Math.abs(deltaPx) >= DRAG_THRESHOLD_PX;
      const rawDeltaMinutes = deltaPx / PX_PER_MINUTE;
      const snappedDelta =
        Math.round(rawDeltaMinutes / SNAP_MINUTES) * SNAP_MINUTES;

      if (current.mode === "move") {
        const maxStart = Math.max(
          0,
          TOTAL_DAY_MINUTES - current.initialDurationMinutes,
        );
        const nextStart = Math.max(
          0,
          Math.min(maxStart, current.initialStartMinutes + snappedDelta),
        );

        const updated: DragState = {
          ...current,
          previewStartMinutes: nextStart,
          hasMoved,
        };
        dragStateRef.current = updated;
        setDragState(updated);
      } else if (current.mode === "resize-right") {
        const maxDuration = TOTAL_DAY_MINUTES - current.initialStartMinutes;
        const nextDuration = Math.max(
          MIN_DURATION_MINUTES,
          Math.min(maxDuration, current.initialDurationMinutes + snappedDelta),
        );

        const updated: DragState = {
          ...current,
          previewDurationMinutes: nextDuration,
          hasMoved,
        };
        dragStateRef.current = updated;
        setDragState(updated);
      } else {
        const initialEndMinutes =
          current.initialStartMinutes + current.initialDurationMinutes;
        const maxStart = initialEndMinutes - MIN_DURATION_MINUTES;
        const nextStart = Math.max(
          0,
          Math.min(maxStart, current.initialStartMinutes + snappedDelta),
        );
        const nextDuration = initialEndMinutes - nextStart;

        const updated: DragState = {
          ...current,
          previewStartMinutes: nextStart,
          previewDurationMinutes: nextDuration,
          hasMoved,
        };
        dragStateRef.current = updated;
        setDragState(updated);
      }
    };

    const handlePointerUp = () => {
      const finalState = dragStateRef.current;
      if (finalState && finalState.hasMoved) {
        setTasks((prev) =>
          prev.map((task) => {
            if (task.id !== finalState.taskId) return task;
            return {
              ...task,
              subtasks: task.subtasks.map((sub) => {
                if (sub.id !== finalState.rowId) return sub;
                return {
                  ...sub,
                  scheduledAt: updateScheduledAtTime(
                    sub.scheduledAt,
                    finalState.previewStartMinutes,
                  ),
                  estimatedMinutes: finalState.previewDurationMinutes,
                };
              }),
            };
          }),
        );

        justDraggedRef.current = true;
        window.setTimeout(() => {
          justDraggedRef.current = false;
        }, 120);
      }

      dragStateRef.current = null;
      setDragState(null);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [Boolean(dragState)]);

  // Lăn con lăn chuột dọc -> trượt ngang khung timeline 30-phút
  useEffect(() => {
    const el = timelineScrollRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (
        e.target instanceof HTMLElement &&
        e.target.closest("select, input, textarea")
      ) {
        return;
      }

      const maxScrollLeft = el.scrollWidth - el.clientWidth;
      if (maxScrollLeft <= 0) return;

      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        const multiplier =
          e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? el.clientWidth : 1;
        const delta = e.deltaY * multiplier;

        const nextScrollLeft = el.scrollLeft + delta;
        const canScrollLeft = delta < 0 && el.scrollLeft > 0;
        const canScrollRight = delta > 0 && el.scrollLeft < maxScrollLeft - 1;

        if (canScrollLeft || canScrollRight) {
          e.preventDefault();
          el.scrollLeft = Math.max(0, Math.min(maxScrollLeft, nextScrollLeft));
          setHoverState(null);
        }
      }
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, []);

  // Ẩn tooltip khi cuộn trang
  useEffect(() => {
    const clearHover = () => setHoverState(null);
    window.addEventListener("scroll", clearHover, true);
    return () => window.removeEventListener("scroll", clearHover, true);
  }, []);

  const todayKey = toDateKey(new Date());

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

  // Danh sách đầy đủ trong ngày (dùng làm gốc khi cập nhật thứ tự kéo thả)
  const allRowsForDate = useMemo(
    () => buildRowsForDate(tasks, selectedDate, rowOrderByDate[selectedDate]),
    [tasks, selectedDate, rowOrderByDate],
  );

  const rows = useMemo(() => {
    if (statusFilter === "all") return allRowsForDate;
    return allRowsForDate.filter((r) => r.status === statusFilter);
  }, [allRowsForDate, statusFilter]);

  const totalEstimatedMinutes = useMemo(() => {
    return rows.reduce(
      (sum, row) => sum + (row.estimatedMinutes ?? DEFAULT_ESTIMATED_MINUTES),
      0,
    );
  }, [rows]);

  const handleStatusChange = (row: PlanRow, nextStatus: TaskStatus) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== row.taskId) return task;

        const hasSubtask = task.subtasks.some((s) => s.id === row.id);
        if (hasSubtask) {
          const updatedSubtasks = task.subtasks.map((s) =>
            s.id === row.id ? { ...s, completed: nextStatus === "done" } : s,
          );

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

  // Các hàm xử lý kéo thả đổi thứ tự hàng bên cột trái
  const handleRowDragStart = (e: React.DragEvent, rowId: string) => {
    setHoverState(null);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", rowId);
    setReorderState({ draggedId: rowId, targetId: rowId, position: "below" });
  };

  const handleRowDragOver = (e: React.DragEvent, targetRowId: string) => {
    if (!reorderState) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";

    const rect = e.currentTarget.getBoundingClientRect();
    const midY = rect.top + rect.height / 2;
    const position: "above" | "below" = e.clientY < midY ? "above" : "below";

    if (
      reorderState.targetId !== targetRowId ||
      reorderState.position !== position
    ) {
      setReorderState({
        ...reorderState,
        targetId: targetRowId,
        position,
      });
    }
  };

  const handleRowDrop = (e: React.DragEvent, targetRowId: string) => {
    e.preventDefault();
    if (!reorderState) return;

    const { draggedId, position } = reorderState;
    setReorderState(null);

    if (draggedId === targetRowId) return;

    const currentIds = allRowsForDate.map((r) => r.id);
    const fromIndex = currentIds.indexOf(draggedId);
    if (fromIndex === -1) return;

    const nextIds = [...currentIds];
    nextIds.splice(fromIndex, 1);

    let toIndex = nextIds.indexOf(targetRowId);
    if (toIndex === -1) return;
    if (position === "below") {
      toIndex += 1;
    }

    nextIds.splice(toIndex, 0, draggedId);

    setRowOrderByDate((prev) => ({
      ...prev,
      [selectedDate]: nextIds,
    }));
  };

  const handleRowDragEnd = () => {
    setReorderState(null);
  };

  const handleStartDrag = (
    e: React.PointerEvent,
    row: PlanRow,
    mode: DragMode,
  ) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    setHoverState(null);

    const startMinutes = row.hour * 60 + row.minute;
    const maxAvailable = Math.max(
      MIN_DURATION_MINUTES,
      TOTAL_DAY_MINUTES - startMinutes,
    );
    const durationMinutes = Math.min(row.durationMinutes, maxAvailable);

    const initial: DragState = {
      rowId: row.id,
      taskId: row.taskId,
      mode,
      initialClientX: e.clientX,
      initialStartMinutes: startMinutes,
      initialDurationMinutes: durationMinutes,
      previewStartMinutes: startMinutes,
      previewDurationMinutes: durationMinutes,
      hasMoved: false,
    };

    dragStateRef.current = initial;
    setDragState(initial);
  };

  const isTodaySelected = toDateKey(now) === selectedDate;
  const nowTotalMinutes =
    now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const currentTimeOffsetPx = (nowTotalMinutes / SLOT_MINUTES) * SLOT_COL_WIDTH;
  const totalTimelineWidth = TOTAL_SLOTS * SLOT_COL_WIDTH;

  return (
    <section className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="m-0 text-2xl font-semibold tracking-tight text-text md:text-[28px]">
            Daily Timeline Plan
          </h1>
          <p className="mt-1 mb-0 text-sm text-text-secondary">
            Lịch công việc chi tiết theo từng khung 30 phút trong ngày (00:00 –
            23:30).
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
        <div className="flex">
          {/* Left Pane: Work / Status / Time */}
          <div
            className={`shrink-0 border-r border-border transition-[width] duration-200 ease-in-out ${
              isLeftPaneCollapsed ? "w-14" : "w-[400px] md:w-[480px]"
            }`}
          >
            {isLeftPaneCollapsed ? (
              <div className="flex h-12 items-center justify-center border-b border-border bg-bg/60">
                <button
                  type="button"
                  onClick={() => setIsLeftPaneCollapsed(false)}
                  className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-text-secondary transition-colors hover:bg-bg hover:text-text"
                  title="Mở rộng danh sách công việc"
                  aria-label="Mở rộng danh sách công việc"
                >
                  <PanelLeftOpen size={16} />
                </button>
              </div>
            ) : (
              <div className="grid h-12 grid-cols-[1fr_104px_88px] items-center border-b border-border bg-bg/60 px-3 text-xs font-semibold text-text-secondary">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsLeftPaneCollapsed(true)}
                    className="grid h-7 w-7 cursor-pointer place-items-center rounded-md text-text-secondary transition-colors hover:bg-bg hover:text-text"
                    title="Thu gọn danh sách công việc"
                    aria-label="Thu gọn danh sách công việc"
                  >
                    <PanelLeftClose size={15} />
                  </button>
                  <span>Work</span>
                </div>
                <span>Status</span>
                <span className="text-right">Time / Est.</span>
              </div>
            )}

            {/* Section Group Row */}
            {isLeftPaneCollapsed ? (
              <div
                className="flex h-9 items-center justify-center border-b border-border bg-bg/40 font-mono text-[11px] font-semibold text-text-secondary"
                title={`${formatDisplayDate(selectedDate)} (${rows.length} items)`}
              >
                {rows.length}
              </div>
            ) : (
              <div className="flex h-9 items-center justify-between border-b border-border bg-bg/40 px-3 text-xs font-semibold text-text">
                <span className="capitalize">
                  {formatDisplayDate(selectedDate)}
                </span>
                <span className="text-text-secondary">
                  {rows.length} items
                  {rows.length > 0 && totalEstimatedMinutes > 0
                    ? ` · ${formatEstimatedDuration(totalEstimatedMinutes)}`
                    : ""}
                </span>
              </div>
            )}

            {/* Task Rows */}
            {rows.length === 0 ? (
              isLeftPaneCollapsed ? (
                <div className="flex h-36 items-center justify-center text-text-secondary">
                  <Clock size={16} />
                </div>
              ) : (
                <div className="flex h-36 flex-col items-center justify-center gap-1.5 px-4 text-center">
                  <Clock size={18} className="text-text-secondary" />
                  <p className="m-0 text-sm font-medium text-text">
                    Không có công việc nào trong ngày {selectedDate}
                  </p>
                  <p className="m-0 text-xs text-text-secondary">
                    Chọn ngày khác hoặc thêm lịch ở trang Tasks.
                  </p>
                </div>
              )
            ) : (
              rows.map((row) => {
                const isDraggingThis = dragState?.rowId === row.id;
                const displayStartMinutes = isDraggingThis
                  ? dragState.previewStartMinutes
                  : row.hour * 60 + row.minute;
                const displayEstMinutes = isDraggingThis
                  ? dragState.previewDurationMinutes
                  : row.estimatedMinutes;

                const meta = STATUS_META[row.status];
                const estLabel = formatEstimatedDuration(displayEstMinutes);

                // Trạng thái đang kéo thả sắp xếp dòng
                const isBeingReordered = reorderState?.draggedId === row.id;
                const isDropTarget =
                  reorderState &&
                  reorderState.targetId === row.id &&
                  reorderState.draggedId !== row.id;

                const dropIndicatorClass = isDropTarget
                  ? reorderState.position === "above"
                    ? "border-t-2 border-t-primary"
                    : "border-b-2 border-b-primary"
                  : "";

                if (isLeftPaneCollapsed) {
                  return (
                    <div
                      key={row.id}
                      draggable
                      onDragStart={(e) => handleRowDragStart(e, row.id)}
                      onDragOver={(e) => handleRowDragOver(e, row.id)}
                      onDrop={(e) => handleRowDrop(e, row.id)}
                      onDragEnd={handleRowDragEnd}
                      onMouseEnter={(e) =>
                        !dragState &&
                        !reorderState &&
                        setHoverState({ row, x: e.clientX, y: e.clientY })
                      }
                      onMouseMove={(e) =>
                        !dragState &&
                        !reorderState &&
                        setHoverState({ row, x: e.clientX, y: e.clientY })
                      }
                      onMouseLeave={() => setHoverState(null)}
                      className={`flex h-14 cursor-grab items-center justify-center border-b border-border/70 transition-colors hover:bg-bg/40 active:cursor-grabbing ${
                        isBeingReordered ? "opacity-45" : ""
                      } ${dropIndicatorClass}`}
                    >
                      <Link
                        to={`/tasks/${row.taskId}`}
                        className="relative grid h-8 w-8 place-items-center rounded-lg border border-border/70 bg-bg/60 text-primary transition-colors hover:border-primary/40"
                        aria-label={row.title}
                      >
                        <FolderKanban size={15} />
                        <span
                          className={`absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full ring-2 ring-surface ${meta.dotClass}`}
                        />
                      </Link>
                    </div>
                  );
                }

                return (
                  <div
                    key={row.id}
                    draggable
                    onDragStart={(e) => handleRowDragStart(e, row.id)}
                    onDragOver={(e) => handleRowDragOver(e, row.id)}
                    onDrop={(e) => handleRowDrop(e, row.id)}
                    onDragEnd={handleRowDragEnd}
                    className={`group/row grid h-14 grid-cols-[1fr_104px_88px] items-center gap-2 border-b border-border/70 px-2.5 transition-colors hover:bg-bg/40 ${
                      isBeingReordered ? "bg-bg/60 opacity-45" : ""
                    } ${dropIndicatorClass}`}
                  >
                    <div
                      className="flex min-w-0 items-center gap-1.5"
                      onMouseEnter={(e) =>
                        !dragState &&
                        !reorderState &&
                        setHoverState({ row, x: e.clientX, y: e.clientY })
                      }
                      onMouseMove={(e) =>
                        !dragState &&
                        !reorderState &&
                        setHoverState({ row, x: e.clientX, y: e.clientY })
                      }
                      onMouseLeave={() => setHoverState(null)}
                    >
                      {/* Tay nắm kéo đổi thứ tự */}
                      <span
                        title="Kéo thả để đổi vị trí task"
                        className="grid h-6 w-4 shrink-0 cursor-grab place-items-center rounded text-text-secondary/50 transition-colors group-hover/row:text-text-secondary hover:bg-bg active:cursor-grabbing"
                      >
                        <GripVertical size={14} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/tasks/${row.taskId}`}
                          draggable={false}
                          className="flex items-center gap-1.5 truncate text-sm font-medium text-text hover:text-primary"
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
                    </div>

                    <select
                      value={row.status}
                      onChange={(e) =>
                        handleStatusChange(row, e.target.value as TaskStatus)
                      }
                      onMouseDown={(e) => e.stopPropagation()}
                      aria-label={`Trạng thái ${row.title}`}
                      className={`h-7 cursor-pointer rounded-md border px-2 text-xs font-medium outline-none ${meta.badgeClass}`}
                    >
                      <option value="todo">To Do</option>
                      <option value="in_progress">In Progress</option>
                      <option value="done">Done</option>
                    </select>

                    <div className="text-right leading-tight">
                      <div className="font-mono text-xs font-medium text-text">
                        {formatMinutesAsTime(displayStartMinutes)}
                      </div>
                      {estLabel && (
                        <div className="text-[11px] text-text-secondary">
                          ~{estLabel}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {/* Footer "+ Create" */}
            {isLeftPaneCollapsed ? (
              <div className="flex h-11 items-center justify-center bg-bg/30">
                <Link
                  to="/tasks"
                  className="grid h-7 w-7 place-items-center rounded-md text-text-secondary transition-colors hover:bg-bg hover:text-text"
                  title="Create in Tasks"
                  aria-label="Create in Tasks"
                >
                  <Plus size={15} />
                </Link>
              </div>
            ) : (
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
            )}
          </div>

          {/* Right Pane: 30-Minute Slots Timeline */}
          <div
            ref={timelineScrollRef}
            className="no-scrollbar relative min-w-0 flex-1 overflow-x-auto"
          >
            <div style={{ width: `${totalTimelineWidth}px` }}>
              {/* 30-Minute Header */}
              <div
                className="grid h-12 border-b border-border bg-bg/60"
                style={{
                  gridTemplateColumns: `repeat(${TOTAL_SLOTS}, ${SLOT_COL_WIDTH}px)`,
                }}
              >
                {SLOTS.map((slotIdx) => {
                  const isFullHour = slotIdx % 2 === 0;
                  return (
                    <div
                      key={slotIdx}
                      className={`flex flex-col items-center justify-center border-r text-[10px] font-medium ${
                        isFullHour
                          ? "border-border/80 font-semibold text-text-secondary"
                          : "border-border/40 text-text-secondary/65"
                      }`}
                    >
                      <span>{formatSlotLabel(slotIdx)}</span>
                    </div>
                  );
                })}
              </div>

              {/* Sub-header row aligned with group bar */}
              <div
                className="grid h-9 border-b border-border bg-bg/40"
                style={{
                  gridTemplateColumns: `repeat(${TOTAL_SLOTS}, ${SLOT_COL_WIDTH}px)`,
                }}
              >
                {SLOTS.map((slotIdx) => (
                  <div
                    key={slotIdx}
                    className={`border-r ${
                      slotIdx % 2 === 0
                        ? "border-border/70"
                        : "border-border/35"
                    }`}
                    aria-hidden="true"
                  />
                ))}
              </div>

              {/* Timeline Body + Vertical 30-Minute Grid Lines */}
              <div className="relative">
                {/* Vertical slot lines */}
                <div
                  className="pointer-events-none absolute inset-0 grid"
                  style={{
                    gridTemplateColumns: `repeat(${TOTAL_SLOTS}, ${SLOT_COL_WIDTH}px)`,
                  }}
                  aria-hidden="true"
                >
                  {SLOTS.map((slotIdx) => (
                    <div
                      key={slotIdx}
                      className={`h-full border-r ${
                        slotIdx % 2 === 0
                          ? "border-border/70"
                          : "border-border/35"
                      }`}
                    />
                  ))}
                </div>

                {/* Current Time Marker */}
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
                    const isDraggingThis = dragState?.rowId === row.id;
                    const isBeingReordered = reorderState?.draggedId === row.id;

                    const startMinutes = isDraggingThis
                      ? dragState.previewStartMinutes
                      : row.hour * 60 + row.minute;

                    const maxAvailableMinutes = Math.max(
                      MIN_DURATION_MINUTES,
                      TOTAL_DAY_MINUTES - startMinutes,
                    );

                    const effectiveMinutes = isDraggingThis
                      ? dragState.previewDurationMinutes
                      : Math.min(row.durationMinutes, maxAvailableMinutes);

                    const leftPx =
                      (startMinutes / SLOT_MINUTES) * SLOT_COL_WIDTH;
                    const widthPx =
                      (effectiveMinutes / SLOT_MINUTES) * SLOT_COL_WIDTH;

                    const meta = STATUS_META[row.status];
                    const estLabel = formatEstimatedDuration(
                      isDraggingThis
                        ? effectiveMinutes
                        : (row.estimatedMinutes ?? effectiveMinutes),
                    );

                    return (
                      <div
                        key={row.id}
                        className={`relative flex h-14 items-center border-b border-border/70 ${
                          isBeingReordered ? "opacity-45" : ""
                        }`}
                      >
                        <div
                          role="button"
                          tabIndex={0}
                          onPointerDown={(e) => handleStartDrag(e, row, "move")}
                          onClick={() => {
                            if (justDraggedRef.current || dragState) return;
                            navigate(`/tasks/${row.taskId}`);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              navigate(`/tasks/${row.taskId}`);
                            }
                          }}
                          onMouseEnter={(e) =>
                            !dragState &&
                            !reorderState &&
                            setHoverState({ row, x: e.clientX, y: e.clientY })
                          }
                          onMouseMove={(e) =>
                            !dragState &&
                            !reorderState &&
                            setHoverState({ row, x: e.clientX, y: e.clientY })
                          }
                          onMouseLeave={() => setHoverState(null)}
                          style={{
                            left: `${leftPx}px`,
                            width: `${Math.max(widthPx, 30)}px`,
                          }}
                          className={`group absolute flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium shadow-xs select-none ${
                            isDraggingThis
                              ? `z-30 shadow-md ring-2 ring-white/70 ${
                                  dragState.mode === "move"
                                    ? "cursor-grabbing"
                                    : "cursor-ew-resize"
                                }`
                              : "z-10 cursor-grab transition-transform hover:z-20 hover:scale-[1.01] active:cursor-grabbing"
                          } ${meta.barClass}`}
                        >
                          {/* Badge hiển thị khung giờ trực tiếp khi đang kéo/kéo giãn */}
                          {isDraggingThis && (
                            <div className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-semibold whitespace-nowrap text-white shadow-md">
                              {formatMinutesAsTime(startMinutes)} –{" "}
                              {formatMinutesAsTime(
                                startMinutes + effectiveMinutes,
                              )}{" "}
                              ({estLabel})
                            </div>
                          )}

                          {/* Tay nắm kéo giãn bên trái (đổi giờ bắt đầu) */}
                          <div
                            onPointerDown={(e) =>
                              handleStartDrag(e, row, "resize-left")
                            }
                            onClick={(e) => e.stopPropagation()}
                            title="Kéo để thay đổi giờ bắt đầu"
                            className="group/handle absolute top-0 bottom-0 left-0 z-20 flex w-2.5 cursor-ew-resize items-center justify-center rounded-l-md hover:bg-black/20"
                          >
                            <span className="h-3.5 w-[2px] rounded-full bg-white/80 opacity-0 transition-opacity group-hover:opacity-100 group-hover/handle:opacity-100" />
                          </div>

                          {/* Nội dung thanh bar */}
                          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
                            <span className="shrink-0 font-mono text-[11px] opacity-90">
                              {formatMinutesAsTime(startMinutes)}
                            </span>
                            <span className="truncate">{row.title}</span>
                            {estLabel && (
                              <span className="ml-auto shrink-0 rounded bg-black/15 px-1.5 py-0.5 font-mono text-[10px] opacity-95">
                                {estLabel}
                              </span>
                            )}
                          </div>

                          {/* Tay nắm kéo giãn bên phải (đổi thời lượng) */}
                          <div
                            onPointerDown={(e) =>
                              handleStartDrag(e, row, "resize-right")
                            }
                            onClick={(e) => e.stopPropagation()}
                            title="Kéo để thay đổi thời lượng"
                            className="group/handle absolute top-0 right-0 bottom-0 z-20 flex w-2.5 cursor-ew-resize items-center justify-center rounded-r-md hover:bg-black/20"
                          >
                            <span className="h-3.5 w-[2px] rounded-full bg-white/80 opacity-0 transition-opacity group-hover:opacity-100 group-hover/handle:opacity-100" />
                          </div>
                        </div>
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
      </div>

      {/* Floating Tooltip (ẩn khi đang kéo) */}
      {hoverState && !dragState && !reorderState && (
        <SubtaskFloatingTooltip hoverState={hoverState} />
      )}
    </section>
  );
}
