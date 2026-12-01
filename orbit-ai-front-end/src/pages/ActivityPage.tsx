import { useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  Activity as ActivityIcon,
  Bot,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  Filter,
  GitBranch,
  MessageSquarePlus,
  Search,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  INITIAL_TASKS,
  type TaskItem,
  formatEstimatedDuration,
  formatRelativeDueDate,
  getTotalEstimatedMinutes,
  sortSubtasksChronologically,
} from "../services/tasksMock"; // Điều chỉnh đường dẫn import theo dự án của bạn

type AgentActionType =
  | "breakdown"
  | "schedule"
  | "context_sync"
  | "optimization";

type AgentActivityStatus = "completed" | "running" | "needs_review";

interface AgentActivityLog {
  id: string;
  type: AgentActionType;
  title: string;
  description: string;
  timestamp: string;
  status: AgentActivityStatus;
  taskId?: string;
  taskTitle?: string;
  estimatedLabel?: string;
  confidence?: number;
}

const ACTION_META: Record<
  AgentActionType,
  {
    label: string;
    badgeClass: string;
    icon: typeof Sparkles;
  }
> = {
  breakdown: {
    label: "Chia nhỏ Subtask",
    badgeClass: "bg-primary-soft text-primary border-primary/20",
    icon: GitBranch,
  },
  schedule: {
    label: "Điều phối lịch trình",
    badgeClass:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    icon: CalendarClock,
  },
  context_sync: {
    label: "Đồng bộ ngữ cảnh AI",
    badgeClass:
      "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20",
    icon: MessageSquarePlus,
  },
  optimization: {
    label: "Tối ưu & Đề xuất",
    badgeClass:
      "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    icon: Zap,
  },
};

const STATUS_META: Record<
  AgentActivityStatus,
  {
    label: string;
    dotClass: string;
    textClass: string;
  }
> = {
  completed: {
    label: "Hoàn tất",
    dotClass: "bg-emerald-500",
    textClass: "text-emerald-600 dark:text-emerald-400",
  },
  running: {
    label: "Đang xử lý",
    dotClass: "bg-primary animate-pulse",
    textClass: "text-primary",
  },
  needs_review: {
    label: "Chờ rà soát",
    dotClass: "bg-amber-500",
    textClass: "text-amber-600 dark:text-amber-400",
  },
};

/**
 * Xây dựng nhật ký hoạt động của AI Agent từ dữ liệu task có aiGenerated = true
 * kết hợp các hoạt động điều phối ngữ cảnh nổi bật.
 */
function buildAgentActivities(tasks: TaskItem[]): AgentActivityLog[] {
  const logs: AgentActivityLog[] = [];

  for (const task of tasks) {
    if (!task.aiGenerated) continue;

    const sortedSubtasks = sortSubtasksChronologically(task.subtasks);
    const firstSub = sortedSubtasks[0];
    const lastSub = sortedSubtasks[sortedSubtasks.length - 1];
    const totalMinutes = getTotalEstimatedMinutes(task.subtasks);
    const estLabel = formatEstimatedDuration(totalMinutes);

    // 1. Hoạt động phân tách công việc & ước lượng thời lượng
    logs.push({
      id: `act-breakdown-${task.id}`,
      type: "breakdown",
      title: `Phân tách ${task.subtasks.length} bước thực hiện cho "${task.title}"`,
      description:
        task.description ??
        "Tự động chia nhỏ đầu việc chính thành các subtask có mốc thời gian cụ thể.",
      timestamp: firstSub?.scheduledAt ?? task.dueDate,
      status: task.status === "done" ? "completed" : "running",
      taskId: task.id,
      taskTitle: task.title,
      estimatedLabel: estLabel || undefined,
      confidence: 94,
    });

    // 2. Hoạt động sắp xếp mốc bắt đầu -> kết thúc theo chuỗi subtask
    if (firstSub && lastSub) {
      const startParts = formatRelativeDueDate(firstSub.scheduledAt);
      const endParts = formatRelativeDueDate(lastSub.scheduledAt);

      logs.push({
        id: `act-schedule-${task.id}`,
        type: "schedule",
        title: `Thiết lập mốc lịch trình: ${startParts} → ${endParts}`,
        description: `Xếp chuỗi subtask từ "${firstSub.title}" đến "${lastSub.title}" tránh trùng khung giờ cao điểm.`,
        timestamp: lastSub.scheduledAt,
        status:
          task.status === "in_progress" && task.priority === "high"
            ? "needs_review"
            : "completed",
        taskId: task.id,
        taskTitle: task.title,
        estimatedLabel: estLabel || undefined,
        confidence: 91,
      });
    }
  }

  // 3. Bổ sung các hoạt động điều phối & chuyển ngữ cảnh đặc thù của Orbit AI
  logs.push(
    {
      id: "act-ctx-1",
      type: "context_sync",
      title: "Chuẩn bị ngữ cảnh subtask chưa hoàn thành cho Chat AI",
      description:
        "Tổng hợp các bước còn dang dở của các task đang thực hiện để sẵn sàng tiếp tục trao đổi khi mở Chat AI.",
      timestamp: new Date().toISOString().slice(0, 16),
      status: "completed",
      taskId: "t-8",
      taskTitle: "Kiểm thử luồng chuyển ngữ cảnh từ Task sang Chat AI",
      confidence: 96,
    },
    {
      id: "act-opt-1",
      type: "optimization",
      title: "Gợi ý điều chỉnh khung giờ cao điểm cho subtask cuối",
      description:
        "Phát hiện nhiều đầu việc dồn vào cuối ngày; đề xuất rà soát lại các subtask ưu tiên trung bình.",
      timestamp: new Date().toISOString().slice(0, 16),
      status: "needs_review",
      taskId: "t-12",
      taskTitle: "Đánh giá gợi ý chia nhỏ công việc bằng Orbit AI",
      confidence: 89,
    },
  );

  // Sắp xếp mới nhất lên trước
  return logs.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );
}

export function ActivityPage() {
  const navigate = useNavigate();
  const outletContext = useOutletContext<{
    openMobileMenu?: () => void;
  } | null>();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");

  const allActivities = useMemo(() => buildAgentActivities(INITIAL_TASKS), []);

  const filteredActivities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allActivities.filter((item) => {
      const matchType = selectedType === "all" || item.type === selectedType;
      const matchStatus =
        selectedStatus === "all" || item.status === selectedStatus;
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.taskTitle?.toLowerCase().includes(q) ?? false);

      return matchType && matchStatus && matchQuery;
    });
  }, [allActivities, searchQuery, selectedType, selectedStatus]);

  // Thống kê tổng quan
  const stats = useMemo(() => {
    const total = allActivities.length;
    const completed = allActivities.filter(
      (a) => a.status === "completed",
    ).length;
    const needsReview = allActivities.filter(
      (a) => a.status === "needs_review",
    ).length;
    const aiTaskCount = INITIAL_TASKS.filter((t) => t.aiGenerated).length;

    return { total, completed, needsReview, aiTaskCount };
  }, [allActivities]);

  // Nhóm hoạt động theo ngày (YYYY-MM-DD)
  const groupedByDay = useMemo(() => {
    const groups = new Map<string, AgentActivityLog[]>();
    for (const item of filteredActivities) {
      const dayKey = item.timestamp.slice(0, 10);
      if (!groups.has(dayKey)) {
        groups.set(dayKey, []);
      }
      groups.get(dayKey)!.push(item);
    }
    return Array.from(groups.entries());
  }, [filteredActivities]);

  return (
    <div className="flex flex-col gap-[24px]">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-[16px]">
        <div className="flex items-center gap-[12px]">
          {outletContext?.openMobileMenu && (
            <button
              type="button"
              onClick={outletContext.openMobileMenu}
              aria-label="Mở menu"
              className="hidden h-[40px] w-[40px] cursor-pointer place-items-center rounded-[10px] border border-border bg-surface text-text max-[760px]:grid"
            >
              <ActivityIcon size={20} />
            </button>
          )}
          <div>
            <h1 className="flex items-center gap-[10px] text-[24px] font-bold tracking-[-0.5px] text-text">
              <Bot size={25} className="text-primary" />
              Nhật Ký Hoạt Động AI Agent
            </h1>
            <p className="mt-[4px] text-[13px] text-text-secondary">
              Theo dõi toàn bộ thao tác tự động chia nhỏ subtask, điều phối lịch
              trình và đồng bộ ngữ cảnh của Orbit AI.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate("/chat")}
          className="inline-flex h-[40px] cursor-pointer items-center gap-[8px] rounded-[11px] bg-primary px-[16px] text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
        >
          <Sparkles size={16} />
          Ra lệnh cho Orbit AI
        </button>
      </header>

      {/* 4 Thẻ thống kê nhanh */}
      <section className="grid grid-cols-1 gap-[14px] sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Tổng hoạt động AI"
          value={String(stats.total)}
          sub="Ghi nhận trên toàn bộ workspace"
          icon={ActivityIcon}
          accentClass="bg-primary-soft text-primary"
        />
        <StatCard
          label="Task có hỗ trợ AI"
          value={`${stats.aiTaskCount}/${INITIAL_TASKS.length}`}
          sub="Được phân tách & ước lượng thời gian"
          icon={Sparkles}
          accentClass="bg-violet-500/10 text-violet-600 dark:text-violet-400"
        />
        <StatCard
          label="Đã hoàn tất"
          value={String(stats.completed)}
          sub="Thực thi thành công không lỗi"
          icon={CheckCircle2}
          accentClass="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        />
        <StatCard
          label="Cần bạn rà soát"
          value={String(stats.needsReview)}
          sub="Mốc thời gian hoặc đề xuất ưu tiên"
          icon={Clock}
          accentClass="bg-amber-500/10 text-amber-600 dark:text-amber-400"
        />
      </section>

      {/* Thanh tìm kiếm & bộ lọc */}
      <section className="flex flex-wrap items-center justify-between gap-[12px] rounded-[14px] border border-border bg-surface p-[14px]">
        <div className="relative min-w-[240px] flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute top-1/2 left-[12px] -translate-y-1/2 text-text-muted"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên hoạt động, mô tả hoặc tên Task..."
            className="h-[38px] w-full rounded-[10px] border border-border bg-bg pr-[12px] pl-[36px] text-[13px] text-text outline-none placeholder:text-text-muted focus:border-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-[10px]">
          <div className="flex items-center gap-[6px] text-[12px] font-medium text-text-secondary">
            <Filter size={14} />
            <span>Loại:</span>
          </div>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            aria-label="Lọc theo loại hoạt động"
            className="h-[38px] cursor-pointer rounded-[10px] border border-border bg-bg px-[12px] text-[13px] font-medium text-text outline-none focus:border-primary"
          >
            <option value="all">Tất cả hoạt động</option>
            <option value="breakdown">Chia nhỏ Subtask</option>
            <option value="schedule">Điều phối lịch trình</option>
            <option value="context_sync">Đồng bộ ngữ cảnh AI</option>
            <option value="optimization">Tối ưu &amp; Đề xuất</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            aria-label="Lọc theo trạng thái"
            className="h-[38px] cursor-pointer rounded-[10px] border border-border bg-bg px-[12px] text-[13px] font-medium text-text outline-none focus:border-primary"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="completed">Hoàn tất</option>
            <option value="running">Đang xử lý</option>
            <option value="needs_review">Chờ rà soát</option>
          </select>
        </div>
      </section>

      {/* Dòng thời gian (Timeline) hoạt động */}
      {groupedByDay.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[16px] border border-border bg-surface py-[56px] text-center">
          <div className="grid h-[48px] w-[48px] place-items-center rounded-full bg-surface-muted text-text-muted">
            <Bot size={22} />
          </div>
          <p className="mt-[12px] text-[15px] font-semibold text-text">
            Không tìm thấy hoạt động nào phù hợp
          </p>
          <p className="mt-[4px] text-[13px] text-text-muted">
            Thử thay đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-[24px]">
          {groupedByDay.map(([dayKey, items]) => (
            <section
              key={dayKey}
              className="rounded-[16px] border border-border bg-surface p-[20px]"
            >
              <div className="mb-[16px] flex items-center justify-between border-b border-border pb-[10px]">
                <h2 className="text-[15px] font-bold text-text">
                  {formatRelativeDueDate(dayKey)}
                </h2>
                <span className="rounded-full bg-surface-muted px-[10px] py-[2px] text-[11px] font-medium text-text-secondary">
                  {items.length} hoạt động
                </span>
              </div>

              <div className="relative flex flex-col gap-[16px] pl-[22px] before:absolute before:top-[8px] before:bottom-[8px] before:left-[6px] before:w-[2px] before:bg-border">
                {items.map((act) => {
                  const actionMeta = ACTION_META[act.type];
                  const statusMeta = STATUS_META[act.status];
                  const ActionIcon = actionMeta.icon;

                  return (
                    <div
                      key={act.id}
                      className="relative rounded-[12px] border border-border bg-bg p-[14px] transition-colors hover:border-primary/40"
                    >
                      {/* Chấm tròn trên trục timeline */}
                      <span
                        className={`absolute top-[20px] -left-[20px] h-[10px] w-[10px] rounded-full ring-4 ring-surface ${statusMeta.dotClass}`}
                      />

                      <div className="flex flex-wrap items-start justify-between gap-[10px]">
                        <div className="flex flex-wrap items-center gap-[8px]">
                          <span
                            className={`inline-flex items-center gap-[5px] rounded-[7px] border px-[8px] py-[3px] text-[11px] font-semibold ${actionMeta.badgeClass}`}
                          >
                            <ActionIcon size={12} />
                            {actionMeta.label}
                          </span>

                          <span
                            className={`text-[11px] font-semibold ${statusMeta.textClass}`}
                          >
                            • {statusMeta.label}
                          </span>

                          {act.estimatedLabel && (
                            <span className="rounded-[6px] bg-surface-muted px-[7px] py-[2px] text-[11px] font-medium text-text-secondary">
                              Ước lượng: {act.estimatedLabel}
                            </span>
                          )}
                        </div>

                        <span className="text-[11px] text-text-muted">
                          {formatRelativeDueDate(act.timestamp)}
                        </span>
                      </div>

                      <h3 className="mt-[8px] text-[14px] font-semibold text-text">
                        {act.title}
                      </h3>
                      <p className="mt-[4px] text-[13px] leading-[1.5] text-text-secondary">
                        {act.description}
                      </p>

                      {/* Footer của từng thẻ hoạt động */}
                      <div className="mt-[12px] flex flex-wrap items-center justify-between gap-[10px] border-t border-border/70 pt-[10px] text-[12px]">
                        <div className="flex items-center gap-[12px] text-text-muted">
                          {typeof act.confidence === "number" && (
                            <span>Độ tin cậy: {act.confidence}%</span>
                          )}
                          {act.taskTitle && (
                            <span className="truncate">
                              Task:{" "}
                              <strong className="font-medium text-text-secondary">
                                {act.taskTitle}
                              </strong>
                            </span>
                          )}
                        </div>

                        {act.taskId && (
                          <button
                            type="button"
                            onClick={() => navigate(`/tasks/${act.taskId}`)}
                            className="inline-flex cursor-pointer items-center gap-[4px] font-medium text-primary hover:underline"
                          >
                            Xem chi tiết Task
                            <ExternalLink size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  accentClass,
}: {
  label: string;
  value: string;
  sub: string;
  icon: typeof Bot;
  accentClass: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-[14px] border border-border bg-surface p-[16px]">
      <div>
        <div className="text-[12px] font-medium text-text-secondary">
          {label}
        </div>
        <div className="mt-[4px] text-[22px] font-bold text-text">{value}</div>
        <div className="mt-[2px] text-[11px] text-text-muted">{sub}</div>
      </div>
      <div
        className={`grid h-[42px] w-[42px] shrink-0 place-items-center rounded-[12px] ${accentClass}`}
      >
        <Icon size={20} />
      </div>
    </div>
  );
}
