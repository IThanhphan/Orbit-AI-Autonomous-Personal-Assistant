import { useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Filter,
  FolderKanban,
  LayoutGrid,
  List,
  Menu,
  MoreHorizontal,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  formatRelativeDueDate,
  INITIAL_TASKS,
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
  high: {
    label: "Cao",
    badgeClass: "bg-danger-soft text-danger",
  },
  medium: {
    label: "Trung bình",
    badgeClass: "bg-warning-soft text-warning",
  },
  low: {
    label: "Thấp",
    badgeClass: "bg-info-soft text-info",
  },
};

const STATUS_META: Record<TaskStatus, { label: string; dotClass: string }> = {
  todo: {
    label: "Cần làm",
    dotClass: "bg-text-muted",
  },
  in_progress: {
    label: "Đang thực hiện",
    dotClass: "bg-primary",
  },
  done: {
    label: "Hoàn thành",
    dotClass: "bg-success",
  },
};

export function TasksPage() {
  const navigate = useNavigate();
  const outletContext = useOutletContext<MainLayoutContext | undefined>();

  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | TaskStatus>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TaskPriority>(
    "all",
  );
  const [viewMode, setViewMode] = useState<"list" | "board">("list");

  // Thống kê nhanh
  const stats = useMemo(() => {
    const total = tasks.length;
    const inProgress = tasks.filter((t) => t.status === "in_progress").length;
    const done = tasks.filter((t) => t.status === "done").length;
    const highPriority = tasks.filter(
      (t) => t.priority === "high" && t.status !== "done",
    ).length;
    return { total, inProgress, done, highPriority };
  }, [tasks]);

  // Lọc danh sách task
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesSearch =
        task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (task.description ?? "")
          .toLowerCase()
          .includes(searchQuery.toLowerCase());

      const matchesStatus =
        statusFilter === "all" || task.status === statusFilter;
      const matchesPriority =
        priorityFilter === "all" || task.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [tasks, searchQuery, statusFilter, priorityFilter]);

  const handleToggleDone = (id: string) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id
          ? { ...task, status: task.status === "done" ? "todo" : "done" }
          : task,
      ),
    );
  };

  const handleStatusChange = (id: string, status: TaskStatus) => {
    setTasks((prev) =>
      prev.map((task) => (task.id === id ? { ...task, status } : task)),
    );
  };

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== id));
  };

  const handleGoToAiSuggestions = () => {
    const activeTasksSummary = tasks
      .filter((t) => t.status !== "done")
      .map((t) => `- [${t.priority.toUpperCase()}] ${t.title} (${t.dueDate})`);

    navigate("/chat", {
      state: {
        source: "tasks",
        prompt:
          "Hãy đề xuất thêm các công việc quan trọng và sắp xếp thứ tự ưu tiên giúp tôi dựa trên danh sách task hiện tại:\n" +
          activeTasksSummary.join("\n"),
      },
    });
  };

  return (
    <div className="flex flex-col gap-[24px]">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-[16px]">
        <div className="flex items-center gap-[12px]">
          {/* Nút mở Sidebar trên Mobile (<760px) */}
          <button
            type="button"
            onClick={() => outletContext?.openMobileMenu?.()}
            aria-label="Mở menu điều hướng"
            className="hidden h-[40px] w-[40px] cursor-pointer place-items-center rounded-[10px] border border-border bg-surface text-text transition-colors hover:bg-surface-muted max-[760px]:grid"
          >
            <Menu size={20} />
          </button>

          <div>
            <h1 className="text-[24px] font-bold tracking-[-0.5px] text-text min-[761px]:text-[28px]">
              Tasks
            </h1>
            <p className="mt-[2px] text-[13px] text-text-secondary">
              Quản lý đầu việc cá nhân và các tác vụ được trợ lý AI đề xuất
            </p>
          </div>
        </div>

        <div className="flex items-center gap-[10px]">
          <button
            type="button"
            onClick={handleGoToAiSuggestions}
            className="inline-flex cursor-pointer items-center gap-[8px] rounded-[11px] border border-border bg-surface px-[14px] py-[10px] text-[13px] font-medium text-primary transition-colors hover:bg-primary-soft"
          >
            <Sparkles size={16} />
            <span>AI Đề xuất</span>
          </button>

          <button
            type="button"
            className="inline-flex cursor-pointer items-center gap-[8px] rounded-[11px] border-0 bg-primary px-[16px] py-[10px] text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-primary-hover"
          >
            <Plus size={17} />
            <span>Thêm công việc</span>
          </button>
        </div>
      </header>

      {/* KPI Summary Cards */}
      <section className="grid grid-cols-2 gap-[14px] min-[1024px]:grid-cols-4">
        <div className="rounded-[16px] border border-border bg-surface p-[18px]">
          <div className="flex items-center justify-between text-[13px] text-text-secondary">
            <span>Tổng công việc</span>
            <FolderKanban size={18} className="text-primary" />
          </div>
          <div className="mt-[10px] text-[26px] font-bold text-text">
            {stats.total}
          </div>
        </div>

        <div className="rounded-[16px] border border-border bg-surface p-[18px]">
          <div className="flex items-center justify-between text-[13px] text-text-secondary">
            <span>Đang thực hiện</span>
            <Clock size={18} className="text-info" />
          </div>
          <div className="mt-[10px] text-[26px] font-bold text-text">
            {stats.inProgress}
          </div>
        </div>

        <div className="rounded-[16px] border border-border bg-surface p-[18px]">
          <div className="flex items-center justify-between text-[13px] text-text-secondary">
            <span>Đã hoàn thành</span>
            <CheckCircle2 size={18} className="text-success" />
          </div>
          <div className="mt-[10px] text-[26px] font-bold text-text">
            {stats.done}
          </div>
        </div>

        <div className="rounded-[16px] border border-border bg-surface p-[18px]">
          <div className="flex items-center justify-between text-[13px] text-text-secondary">
            <span>Ưu tiên cao</span>
            <span className="h-[10px] w-[10px] rounded-full bg-danger" />
          </div>
          <div className="mt-[10px] text-[26px] font-bold text-text">
            {stats.highPriority}
          </div>
        </div>
      </section>

      {/* Toolbar: Search, Filters & View Toggle */}
      <section className="flex flex-wrap items-center justify-between gap-[12px] rounded-[16px] border border-border bg-surface p-[14px]">
        {/* Search */}
        <div className="relative min-w-[220px] flex-1 max-w-[360px]">
          <Search
            size={16}
            className="pointer-events-none absolute top-1/2 left-[12px] -translate-y-1/2 text-text-muted"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm công việc, thẻ..."
            className="w-full rounded-[10px] border border-border bg-surface-muted py-[8px] pr-[12px] pl-[36px] text-[13px] text-text placeholder:text-text-muted focus:border-primary focus:bg-surface focus:outline-none"
          />
        </div>

        {/* Filter Pills + View Switcher */}
        <div className="flex flex-wrap items-center gap-[8px]">
          {/* Status Tabs */}
          <div className="flex items-center rounded-[10px] bg-surface-muted p-[3px]">
            {(
              [
                { key: "all", label: "Tất cả" },
                { key: "todo", label: "Cần làm" },
                { key: "in_progress", label: "Đang làm" },
                { key: "done", label: "Xong" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`cursor-pointer rounded-[8px] border-0 px-[11px] py-[6px] text-[12px] font-medium transition-colors ${
                  statusFilter === tab.key
                    ? "bg-surface text-primary shadow-xs"
                    : "bg-transparent text-text-secondary hover:text-text"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Priority Select */}
          <div className="relative flex items-center">
            <Filter
              size={14}
              className="pointer-events-none absolute left-[10px] text-text-muted"
            />
            <select
              value={priorityFilter}
              onChange={(e) =>
                setPriorityFilter(e.target.value as "all" | TaskPriority)
              }
              aria-label="Lọc theo mức độ ưu tiên"
              className="cursor-pointer rounded-[10px] border border-border bg-surface py-[7px] pr-[12px] pl-[30px] text-[12px] font-medium text-text-secondary focus:border-primary focus:outline-none"
            >
              <option value="all">Mọi ưu tiên</option>
              <option value="high">Ưu tiên: Cao</option>
              <option value="medium">Ưu tiên: Trung bình</option>
              <option value="low">Ưu tiên: Thấp</option>
            </select>
          </div>

          {/* List / Board View Toggle */}
          <div className="flex items-center rounded-[10px] border border-border bg-surface p-[3px]">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              title="Dạng danh sách"
              className={`grid h-[28px] w-[30px] cursor-pointer place-items-center rounded-[7px] border-0 transition-colors ${
                viewMode === "list"
                  ? "bg-primary-soft text-primary"
                  : "bg-transparent text-text-muted hover:text-text"
              }`}
            >
              <List size={16} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("board")}
              title="Dạng bảng Kanban"
              className={`grid h-[28px] w-[30px] cursor-pointer place-items-center rounded-[7px] border-0 transition-colors ${
                viewMode === "board"
                  ? "bg-primary-soft text-primary"
                  : "bg-transparent text-text-muted hover:text-text"
              }`}
            >
              <LayoutGrid size={16} />
            </button>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      {filteredTasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[16px] border border-dashed border-border bg-surface py-[56px] text-center">
          <p className="text-[15px] font-semibold text-text">
            Không tìm thấy công việc phù hợp
          </p>
          <p className="mt-[4px] text-[13px] text-text-muted">
            Thử thay đổi bộ lọc hoặc tạo công việc mới để bắt đầu.
          </p>
        </div>
      ) : viewMode === "list" ? (
        /* LIST VIEW */
        <section className="grid grid-cols-1 gap-[14px] min-[761px]:grid-cols-2 min-[1280px]:grid-cols-4">
          {filteredTasks.map((task) => {
            const isDone = task.status === "done";
            const priorityStyle = PRIORITY_STYLES[task.priority];

            return (
              <div
                key={task.id}
                role="button"
                tabIndex={0}
                onClick={() =>
                  navigate(`/tasks/${task.id}`, { state: { task } })
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    navigate(`/tasks/${task.id}`, { state: { task } });
                  }
                }}
                className={`group flex h-full cursor-pointer flex-col justify-between gap-[12px] rounded-[14px] border border-border bg-surface p-[16px] transition-all hover:border-primary/40 ${
                  isDone ? "opacity-70" : ""
                }`}
              >
                {/* Top: Checkbox + Title + Description */}
                <div className="flex items-start gap-[12px]">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleDone(task.id);
                    }}
                    aria-label={
                      isDone
                        ? "Đánh dấu chưa hoàn thành"
                        : "Đánh dấu hoàn thành"
                    }
                    className="mt-[2px] shrink-0 cursor-pointer border-0 bg-transparent p-0 text-text-muted transition-colors hover:text-primary"
                  >
                    {isDone ? (
                      <CheckCircle2 size={20} className="text-success" />
                    ) : (
                      <Circle size={20} />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-[8px]">
                      <span
                        className={`line-clamp-1 text-[14px] font-semibold transition-colors group-hover:text-primary ${
                          isDone ? "line-through text-text-muted" : "text-text"
                        }`}
                      >
                        {task.title}
                      </span>

                      {task.aiGenerated && (
                        <span className="inline-flex shrink-0 items-center gap-[4px] rounded-full bg-primary-soft px-[8px] py-[2px] text-[11px] font-medium text-primary">
                          <Sparkles size={11} />
                          Orbit AI
                        </span>
                      )}
                    </div>

                    {task.description && (
                      <p className="mt-[4px] line-clamp-2 text-[12.5px] leading-[1.45] text-text-secondary">
                        {task.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Bottom: Meta + Controls */}
                <div className="flex flex-wrap items-center justify-between gap-[8px] border-t border-border pt-[10px]">
                  <div className="flex flex-wrap items-center gap-[8px] text-[12px] text-text-muted">
                    <span className="inline-flex items-center gap-[5px]">
                      <Calendar size={13} />
                      {formatRelativeDueDate(task.dueDate)}
                    </span>
                    {task.subtasks.length > 0 && (
                      <span className="rounded-[6px] bg-surface-muted px-[7px] py-[2px] text-[11.5px] font-medium text-text-secondary">
                        {task.subtasks.filter((s) => s.completed).length}/
                        {task.subtasks.length}
                      </span>
                    )}
                  </div>

                  {/* Right Controls (ngăn nổi bọt sự kiện click) */}
                  <div
                    className="flex items-center gap-[6px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span
                      className={`rounded-full px-[9px] py-[3px] text-[11px] font-semibold ${priorityStyle.badgeClass}`}
                    >
                      {priorityStyle.label}
                    </span>

                    <select
                      value={task.status}
                      onChange={(e) =>
                        handleStatusChange(
                          task.id,
                          e.target.value as TaskStatus,
                        )
                      }
                      aria-label="Trạng thái công việc"
                      className="cursor-pointer rounded-[8px] border border-border bg-surface-muted px-[8px] py-[4px] text-[11.5px] font-medium text-text focus:border-primary focus:outline-none"
                    >
                      <option value="todo">Cần làm</option>
                      <option value="in_progress">Đang làm</option>
                      <option value="done">Hoàn thành</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => handleDeleteTask(task.id)}
                      title="Xóa công việc"
                      className="grid h-[28px] w-[28px] cursor-pointer place-items-center rounded-[8px] border-0 bg-transparent text-text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      ) : (
        /* KANBAN BOARD VIEW */
        <section className="grid grid-cols-1 gap-[16px] min-[900px]:grid-cols-3">
          {(["todo", "in_progress", "done"] as TaskStatus[]).map(
            (colStatus) => {
              const colTasks = filteredTasks.filter(
                (t) => t.status === colStatus,
              );
              const meta = STATUS_META[colStatus];

              return (
                <div
                  key={colStatus}
                  className="flex flex-col gap-[12px] rounded-[16px] border border-border bg-surface-muted/60 p-[14px]"
                >
                  <div className="flex items-center justify-between px-[4px]">
                    <div className="flex items-center gap-[8px]">
                      <span
                        className={`h-[9px] w-[9px] rounded-full ${meta.dotClass}`}
                      />
                      <h2 className="text-[13.5px] font-semibold text-text">
                        {meta.label}
                      </h2>
                    </div>
                    <span className="rounded-full bg-surface px-[9px] py-[2px] text-[12px] font-semibold text-text-secondary">
                      {colTasks.length}
                    </span>
                  </div>

                  <div className="flex flex-col gap-[10px]">
                    {colTasks.map((task) => {
                      const priorityStyle = PRIORITY_STYLES[task.priority];
                      return (
                        <div
                          key={task.id}
                          className="rounded-[12px] border border-border bg-surface p-[14px] shadow-2xs transition-all hover:border-primary/40"
                        >
                          <div className="flex items-center justify-between gap-[8px]">
                            <span
                              className={`rounded-full px-[8px] py-[2px] text-[11px] font-semibold ${priorityStyle.badgeClass}`}
                            >
                              {priorityStyle.label}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteTask(task.id)}
                              title="Xóa"
                              className="cursor-pointer border-0 bg-transparent p-[2px] text-text-muted hover:text-danger"
                            >
                              <MoreHorizontal size={15} />
                            </button>
                          </div>

                          <h3 className="mt-[8px] text-[13.5px] font-semibold leading-[1.4] text-text">
                            {task.title}
                          </h3>

                          {task.description && (
                            <p className="mt-[4px] line-clamp-2 text-[12px] text-text-secondary">
                              {task.description}
                            </p>
                          )}

                          <div className="mt-[12px] flex items-center justify-between border-t border-border pt-[10px] text-[11.5px] text-text-muted">
                            <span className="inline-flex items-center gap-[4px]">
                              <Calendar size={12} />
                              {task.dueDate}
                            </span>

                            {colStatus !== "done" && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleStatusChange(
                                    task.id,
                                    colStatus === "todo"
                                      ? "in_progress"
                                      : "done",
                                  )
                                }
                                className="cursor-pointer border-0 bg-transparent p-0 font-semibold text-primary hover:underline"
                              >
                                {colStatus === "todo" ? "Bắt đầu →" : "Xong ✓"}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            },
          )}
        </section>
      )}
    </div>
  );
}

export default TasksPage;
