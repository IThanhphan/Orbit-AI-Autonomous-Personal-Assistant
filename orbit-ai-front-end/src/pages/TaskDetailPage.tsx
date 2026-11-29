import { useMemo, useState } from "react";
import {
  useLocation,
  useNavigate,
  useOutletContext,
  useParams,
} from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Menu,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  formatSubtaskParts,
  INITIAL_TASKS,
  sortSubtasksChronologically,
  type SubTaskItem,
  type TaskItem,
  type TaskPriority,
  type TaskStatus,
} from "../services/tasksMock";

interface MainLayoutContext {
  openMobileMenu?: () => void;
}

const PRIORITY_STYLES: Record<
  TaskPriority,
  { label: string; badgeClass: string }
> = {
  high: { label: "Ưu tiên Cao", badgeClass: "bg-danger-soft text-danger" },
  medium: {
    label: "Ưu tiên Trung bình",
    badgeClass: "bg-warning-soft text-warning",
  },
  low: { label: "Ưu tiên Thấp", badgeClass: "bg-info-soft text-info" },
};

export function TaskDetailPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const outletContext = useOutletContext<MainLayoutContext | undefined>();

  const initialTask = useMemo(() => {
    const stateTask = (location.state as { task?: TaskItem } | null)?.task;
    if (stateTask) return stateTask;
    return INITIAL_TASKS.find((t) => t.id === taskId) ?? null;
  }, [location.state, taskId]);

  const [task, setTask] = useState<TaskItem | null>(initialTask);
  const [newSubTitle, setNewSubTitle] = useState("");
  const [newSubDateTime, setNewSubDateTime] = useState("2026-11-28T18:00");
  const [newSubNote, setNewSubNote] = useState("");

  // Sắp xếp task con theo: thời gian trong ngày -> ngày trong tháng -> tháng trong năm
  const sortedSubtasks = useMemo(() => {
    if (!task) return [];
    return sortSubtasksChronologically(task.subtasks);
  }, [task]);

  // Nhóm các task con đã sắp xếp theo từng (Tháng trong năm -> Ngày trong tháng) để dễ theo dõi timeline
  const groupedByDate = useMemo(() => {
    const groups: {
      groupKey: string;
      dayOfMonth: string;
      monthOfYear: string;
      year: number;
      items: SubTaskItem[];
    }[] = [];

    for (const sub of sortedSubtasks) {
      const parts = formatSubtaskParts(sub.scheduledAt);
      const existing = groups.find((g) => g.groupKey === parts.groupKey);
      if (existing) {
        existing.items.push(sub);
      } else {
        groups.push({
          groupKey: parts.groupKey,
          dayOfMonth: parts.dayOfMonth,
          monthOfYear: parts.monthOfYear,
          year: parts.year,
          items: [sub],
        });
      }
    }

    return groups;
  }, [sortedSubtasks]);

  if (!task) {
    return (
      <div className="flex flex-col items-center justify-center rounded-[16px] border border-border bg-surface py-[64px] text-center">
        <p className="text-[16px] font-semibold text-text">
          Không tìm thấy công việc này
        </p>
        <button
          type="button"
          onClick={() => navigate("/tasks")}
          className="mt-[14px] inline-flex cursor-pointer items-center gap-[8px] rounded-[10px] border-0 bg-primary px-[16px] py-[9px] text-[13px] font-semibold text-white hover:bg-primary-hover"
        >
          <ArrowLeft size={16} />
          <span>Quay lại danh sách Tasks</span>
        </button>
      </div>
    );
  }

  const completedCount = task.subtasks.filter((s) => s.completed).length;
  const progressPercent =
    task.subtasks.length > 0
      ? Math.round((completedCount / task.subtasks.length) * 100)
      : task.status === "done"
        ? 100
        : 0;

  const handleToggleSubtask = (subId: string) => {
    setTask((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        subtasks: prev.subtasks.map((s) =>
          s.id === subId ? { ...s, completed: !s.completed } : s,
        ),
      };
    });
  };

  const handleDeleteSubtask = (subId: string) => {
    setTask((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        subtasks: prev.subtasks.filter((s) => s.id !== subId),
      };
    });
  };

  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubTitle.trim() || !newSubDateTime) return;

    const created: SubTaskItem = {
      id: `st-${Date.now()}`,
      title: newSubTitle.trim(),
      completed: false,
      scheduledAt: newSubDateTime,
      note: newSubNote.trim() || undefined,
    };

    setTask((prev) =>
      prev ? { ...prev, subtasks: [...prev.subtasks, created] } : prev,
    );
    setNewSubTitle("");
    setNewSubNote("");
  };

  const priorityStyle = PRIORITY_STYLES[task.priority];

  return (
    <div className="flex flex-col gap-[24px]">
      {/* Top Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-[12px]">
        <div className="flex items-center gap-[10px]">
          <button
            type="button"
            onClick={() => outletContext?.openMobileMenu?.()}
            aria-label="Mở menu điều hướng"
            className="hidden h-[38px] w-[38px] cursor-pointer place-items-center rounded-[10px] border border-border bg-surface text-text transition-colors hover:bg-surface-muted max-[760px]:grid"
          >
            <Menu size={19} />
          </button>

          <button
            type="button"
            onClick={() => navigate("/tasks")}
            className="inline-flex cursor-pointer items-center gap-[8px] rounded-[10px] border border-border bg-surface px-[14px] py-[8px] text-[13px] font-medium text-text-secondary transition-colors hover:bg-surface-muted hover:text-text"
          >
            <ArrowLeft size={16} />
            <span>Danh sách Tasks</span>
          </button>
        </div>

        <div className="flex items-center gap-[10px]">
          <span
            className={`rounded-full px-[12px] py-[5px] text-[12px] font-semibold ${priorityStyle.badgeClass}`}
          >
            {priorityStyle.label}
          </span>

          <select
            value={task.status}
            onChange={(e) =>
              setTask({ ...task, status: e.target.value as TaskStatus })
            }
            aria-label="Trạng thái công việc chính"
            className="cursor-pointer rounded-[10px] border border-border bg-surface px-[12px] py-[7px] text-[13px] font-medium text-text focus:border-primary focus:outline-none"
          >
            <option value="todo">Cần làm</option>
            <option value="in_progress">Đang thực hiện</option>
            <option value="done">Hoàn thành</option>
          </select>
        </div>
      </div>

      {/* Main Task Overview Card */}
      <section className="rounded-[18px] border border-border bg-surface p-[22px]">
        <div className="flex flex-wrap items-center gap-[10px]">
          {task.aiGenerated && (
            <span className="inline-flex items-center gap-[5px] rounded-full bg-primary-soft px-[10px] py-[3px] text-[11.5px] font-semibold text-primary">
              <Sparkles size={12} />
              Orbit AI
            </span>
          )}
          <span className="inline-flex items-center gap-[5px] text-[12.5px] text-text-muted">
            <Calendar size={14} />
            Hạn chính: {task.dueDate}
          </span>
        </div>

        <h1 className="mt-[10px] text-[22px] font-bold tracking-[-0.4px] text-text min-[761px]:text-[26px]">
          {task.title}
        </h1>

        {task.description && (
          <p className="mt-[8px] text-[14px] leading-[1.6] text-text-secondary">
            {task.description}
          </p>
        )}

        {/* Progress Bar */}
        <div className="mt-[20px] rounded-[12px] bg-surface-muted p-[14px]">
          <div className="flex items-center justify-between text-[13px]">
            <span className="font-medium text-text-secondary">
              Tiến độ công việc con ({completedCount}/{task.subtasks.length})
            </span>
            <span className="font-bold text-primary">{progressPercent}%</span>
          </div>
          <div className="mt-[8px] h-[8px] w-full overflow-hidden rounded-full bg-border">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Add Subtask Form */}
      <section className="rounded-[16px] border border-border bg-surface p-[18px]">
        <h2 className="text-[14.5px] font-semibold text-text">
          Thêm task con theo lịch trình
        </h2>
        <form
          onSubmit={handleAddSubtask}
          className="mt-[12px] grid grid-cols-1 gap-[10px] min-[900px]:grid-cols-[1fr_210px_220px_auto]"
        >
          <input
            type="text"
            required
            value={newSubTitle}
            onChange={(e) => setNewSubTitle(e.target.value)}
            placeholder="Tên đầu việc con..."
            className="rounded-[10px] border border-border bg-surface-muted px-[12px] py-[9px] text-[13px] text-text placeholder:text-text-muted focus:border-primary focus:bg-surface focus:outline-none"
          />

          <input
            type="datetime-local"
            required
            value={newSubDateTime}
            onChange={(e) => setNewSubDateTime(e.target.value)}
            aria-label="Thời gian thực hiện"
            className="rounded-[10px] border border-border bg-surface-muted px-[12px] py-[9px] text-[13px] text-text focus:border-primary focus:bg-surface focus:outline-none"
          />

          <input
            type="text"
            value={newSubNote}
            onChange={(e) => setNewSubNote(e.target.value)}
            placeholder="Ghi chú ngắn (tùy chọn)"
            className="rounded-[10px] border border-border bg-surface-muted px-[12px] py-[9px] text-[13px] text-text placeholder:text-text-muted focus:border-primary focus:bg-surface focus:outline-none"
          />

          <button
            type="submit"
            className="inline-flex cursor-pointer items-center justify-center gap-[6px] rounded-[10px] border-0 bg-primary px-[16px] py-[9px] text-[13px] font-semibold text-white transition-colors hover:bg-primary-hover"
          >
            <Plus size={16} />
            <span>Thêm</span>
          </button>
        </form>
      </section>

      {/* Subtasks Timeline (Sorted: Time of day -> Day of month -> Month of year) */}
      <section className="flex flex-col gap-[16px]">
        <div className="flex flex-wrap items-center justify-between gap-[8px]">
          <h2 className="text-[16px] font-bold text-text">
            Danh sách task con ({sortedSubtasks.length})
          </h2>
          <span className="text-[12px] text-text-muted">
            Tự động sắp xếp theo: Thời gian trong ngày → Ngày trong tháng →
            Tháng trong năm
          </span>
        </div>

        {groupedByDate.length === 0 ? (
          <div className="rounded-[16px] border border-dashed border-border bg-surface py-[44px] text-center text-[13.5px] text-text-muted">
            Chưa có task con nào. Hãy thêm đầu việc con ở khung phía trên.
          </div>
        ) : (
          groupedByDate.map((group) => (
            <div
              key={group.groupKey}
              className="rounded-[16px] border border-border bg-surface p-[16px]"
            >
              {/* Date Group Header: Ngày trong tháng & Tháng trong năm */}
              <div className="mb-[12px] flex items-center gap-[10px] border-b border-border pb-[10px]">
                <span className="grid h-[34px] w-[34px] place-items-center rounded-[9px] bg-primary-soft text-[14px] font-bold text-primary">
                  {group.dayOfMonth}
                </span>
                <div>
                  <div className="text-[13.5px] font-semibold text-text">
                    Ngày {group.dayOfMonth}, {group.monthOfYear}
                  </div>
                  <div className="text-[11.5px] text-text-muted">
                    Năm {group.year}
                  </div>
                </div>
              </div>

              {/* Items sorted by time of day */}
              <div className="flex flex-col gap-[8px]">
                {group.items.map((sub) => {
                  const { timeOfDay } = formatSubtaskParts(sub.scheduledAt);
                  return (
                    <div
                      key={sub.id}
                      className={`flex items-center justify-between gap-[12px] rounded-[12px] border border-border bg-surface-muted/50 px-[14px] py-[11px] transition-colors hover:border-primary/40 ${
                        sub.completed ? "opacity-65" : ""
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-[12px]">
                        <button
                          type="button"
                          onClick={() => handleToggleSubtask(sub.id)}
                          aria-label={
                            sub.completed
                              ? "Đánh dấu chưa xong"
                              : "Đánh dấu hoàn thành"
                          }
                          className="mt-[2px] cursor-pointer border-0 bg-transparent p-0 text-text-muted hover:text-primary"
                        >
                          {sub.completed ? (
                            <CheckCircle2 size={19} className="text-success" />
                          ) : (
                            <Circle size={19} />
                          )}
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-[8px]">
                            <span className="inline-flex items-center gap-[4px] rounded-[6px] bg-surface px-[8px] py-[2px] font-mono text-[12px] font-semibold text-primary">
                              <Clock size={12} />
                              {timeOfDay}
                            </span>

                            <span
                              className={`text-[13.5px] font-medium ${
                                sub.completed
                                  ? "line-through text-text-muted"
                                  : "text-text"
                              }`}
                            >
                              {sub.title}
                            </span>
                          </div>

                          {sub.note && (
                            <p className="mt-[4px] text-[12px] text-text-secondary">
                              {sub.note}
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteSubtask(sub.id)}
                        title="Xóa task con"
                        className="grid h-[30px] w-[30px] shrink-0 cursor-pointer place-items-center rounded-[8px] border-0 bg-transparent text-text-muted hover:bg-danger-soft hover:text-danger"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

export default TaskDetailPage;
