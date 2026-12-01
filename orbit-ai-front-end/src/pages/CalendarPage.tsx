import { useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Flag,
  Menu,
  Play,
  Sparkles,
  ExternalLink,
  CheckCircle2,
  Clock,
} from "lucide-react";
import {
  INITIAL_TASKS,
  type TaskItem,
  sortSubtasksChronologically,
  formatSubtaskParts,
} from "../services/tasksMock"; // Điều chỉnh đường dẫn import theo dự án của bạn

interface DayEventSummary {
  dateKey: string; // YYYY-MM-DD
  startedTasks: { task: TaskItem; time: string; firstSubtaskTitle: string }[];
  endedTasks: { task: TaskItem; time: string; lastSubtaskTitle: string }[];
}

const MONTH_NAMES = [
  "Tháng 1",
  "Tháng 2",
  "Tháng 3",
  "Tháng 4",
  "Tháng 5",
  "Tháng 6",
  "Tháng 7",
  "Tháng 8",
  "Tháng 9",
  "Tháng 10",
  "Tháng 11",
  "Tháng 12",
];

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

function toDateKey(year: number, monthIndex: number, day: number): string {
  const mm = String(monthIndex + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

export function CalendarPage() {
  const navigate = useNavigate();
  const outletContext = useOutletContext<{
    openMobileMenu?: () => void;
  } | null>();

  const today = new Date();
  const todayKey = toDateKey(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );

  const [selectedYear, setSelectedYear] = useState<number>(today.getFullYear());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [filterPriority, setFilterPriority] = useState<string>("all");

  // 1. Tổng hợp dữ liệu ngày bắt đầu (subtask đầu) và ngày kết thúc (subtask cuối) của từng Task
  const eventsByDate = useMemo(() => {
    const map = new Map<string, DayEventSummary>();

    const ensureEntry = (key: string): DayEventSummary => {
      if (!map.has(key)) {
        map.set(key, {
          dateKey: key,
          startedTasks: [],
          endedTasks: [],
        });
      }
      return map.get(key)!;
    };

    const filteredTasks = INITIAL_TASKS.filter((t) =>
      filterPriority === "all" ? true : t.priority === filterPriority,
    );

    for (const task of filteredTasks) {
      if (!task.subtasks || task.subtasks.length === 0) continue;

      // Sắp xếp subtask theo thời gian tăng dần
      const sorted = sortSubtasksChronologically(task.subtasks);
      const firstSub = sorted[0];
      const lastSub = sorted[sorted.length - 1];

      const startParts = formatSubtaskParts(firstSub.scheduledAt);
      const endParts = formatSubtaskParts(lastSub.scheduledAt);

      // Ghi nhận ngày bắt đầu
      ensureEntry(startParts.groupKey).startedTasks.push({
        task,
        time: startParts.timeOfDay,
        firstSubtaskTitle: firstSub.title,
      });

      // Ghi nhận ngày kết thúc
      ensureEntry(endParts.groupKey).endedTasks.push({
        task,
        time: endParts.timeOfDay,
        lastSubtaskTitle: lastSub.title,
      });
    }

    return map;
  }, [filterPriority]);

  // 2. Thống kê tổng quan trong năm đang chọn
  const yearStats = useMemo(() => {
    let startCount = 0;
    let endCount = 0;
    const prefix = `${selectedYear}-`;

    eventsByDate.forEach((val, key) => {
      if (key.startsWith(prefix)) {
        startCount += val.startedTasks.length;
        endCount += val.endedTasks.length;
      }
    });

    return { startCount, endCount };
  }, [eventsByDate, selectedYear]);

  // 3. Chi tiết ngày đang được chọn
  const selectedDayInfo = eventsByDate.get(selectedDateKey);

  const formattedSelectedDate = useMemo(() => {
    const [y, m, d] = selectedDateKey.split("-");
    return `Ngày ${d}/${m}/${y}`;
  }, [selectedDateKey]);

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
              <Menu size={20} />
            </button>
          )}
          <div>
            <h1 className="flex items-center gap-[10px] text-[24px] font-bold tracking-[-0.5px] text-text">
              <CalendarIcon size={24} className="text-primary" />
              Lịch Tổng Quan Năm {selectedYear}
            </h1>
            <p className="mt-[4px] text-[13px] text-text-secondary">
              Theo dõi mốc khởi động (subtask đầu tiên) và hạn hoàn thành
              (subtask cuối cùng) của toàn bộ công việc.
            </p>
          </div>
        </div>

        {/* Bộ điều khiển năm & bộ lọc */}
        <div className="flex flex-wrap items-center gap-[12px]">
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            aria-label="Lọc theo độ ưu tiên"
            className="h-[38px] cursor-pointer rounded-[10px] border border-border bg-surface px-[12px] text-[13px] font-medium text-text outline-none focus:border-primary"
          >
            <option value="all">Tất cả mức ưu tiên</option>
            <option value="high">Ưu tiên Cao</option>
            <option value="medium">Ưu tiên Trung bình</option>
            <option value="low">Ưu tiên Thấp</option>
          </select>

          <div className="flex items-center rounded-[10px] border border-border bg-surface p-[3px]">
            <button
              type="button"
              onClick={() => setSelectedYear((y) => y - 1)}
              aria-label="Năm trước"
              className="grid h-[32px] w-[32px] cursor-pointer place-items-center rounded-[7px] text-text-secondary transition-colors hover:bg-surface-muted hover:text-text"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="px-[14px] text-[14px] font-bold text-text">
              {selectedYear}
            </span>
            <button
              type="button"
              onClick={() => setSelectedYear((y) => y + 1)}
              aria-label="Năm sau"
              className="grid h-[32px] w-[32px] cursor-pointer place-items-center rounded-[7px] text-text-secondary transition-colors hover:bg-surface-muted hover:text-text"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedYear(today.getFullYear());
              setSelectedDateKey(todayKey);
            }}
            className="h-[38px] cursor-pointer rounded-[10px] border border-border bg-surface px-[14px] text-[13px] font-medium text-text transition-colors hover:bg-surface-muted"
          >
            Hôm nay
          </button>
        </div>
      </header>

      {/* Thanh chú thích (Legend) & Thống kê nhanh */}
      <div className="flex flex-wrap items-center justify-between gap-[12px] rounded-[14px] border border-border bg-surface px-[18px] py-[12px]">
        <div className="flex flex-wrap items-center gap-[20px] text-[13px]">
          <div className="flex items-center gap-[8px]">
            <span className="h-[14px] w-[14px] rounded-[4px] bg-emerald-500 shadow-xs" />
            <span className="font-medium text-text">
              Ngày bắt đầu Task ({yearStats.startCount})
            </span>
          </div>

          <div className="flex items-center gap-[8px]">
            <span className="h-[14px] w-[14px] rounded-[4px] bg-rose-500 shadow-xs" />
            <span className="font-medium text-text">
              Ngày kết thúc Task ({yearStats.endCount})
            </span>
          </div>

          <div className="flex items-center gap-[8px]">
            <span className="h-[14px] w-[14px] rounded-[4px] bg-gradient-to-br from-emerald-500 to-rose-500 shadow-xs" />
            <span className="font-medium text-text">
              Vừa bắt đầu &amp; kết thúc trong ngày
            </span>
          </div>
        </div>

        <span className="text-[12px] text-text-muted">
          Di chuột vào ngày nổi bật để xem nhanh • Bấm vào ngày để xem chi tiết
        </span>
      </div>

      {/* Layout chính: Lưới 12 tháng bên trái + Bảng chi tiết ngày bên phải */}
      <div className="grid grid-cols-1 gap-[24px] xl:grid-cols-[1fr_360px]">
        {/* Lưới 12 tháng (Cuốn lịch năm) */}
        <div className="grid grid-cols-1 gap-[16px] sm:grid-cols-2 lg:grid-cols-3">
          {MONTH_NAMES.map((monthName, monthIndex) => (
            <MonthCard
              key={monthName}
              year={selectedYear}
              monthIndex={monthIndex}
              monthName={monthName}
              todayKey={todayKey}
              selectedDateKey={selectedDateKey}
              eventsByDate={eventsByDate}
              onSelectDate={setSelectedDateKey}
            />
          ))}
        </div>

        {/* Panel chi tiết ngày được chọn (Sticky trên desktop) */}
        <aside className="h-fit rounded-[16px] border border-border bg-surface p-[20px] xl:sticky xl:top-[24px]">
          <div className="flex items-center justify-between border-b border-border pb-[14px]">
            <div>
              <span className="text-[11px] font-semibold tracking-wider text-primary uppercase">
                Chi tiết lịch trình
              </span>
              <h2 className="mt-[2px] text-[18px] font-bold text-text">
                {formattedSelectedDate}
              </h2>
            </div>
            {selectedDateKey === todayKey && (
              <span className="rounded-full bg-primary-soft px-[10px] py-[4px] text-[11px] font-semibold text-primary">
                Hôm nay
              </span>
            )}
          </div>

          {!selectedDayInfo ||
          (selectedDayInfo.startedTasks.length === 0 &&
            selectedDayInfo.endedTasks.length === 0) ? (
            <div className="flex flex-col items-center justify-center py-[40px] text-center">
              <div className="grid h-[48px] w-[48px] place-items-center rounded-full bg-surface-muted text-text-muted">
                <CalendarIcon size={22} />
              </div>
              <p className="mt-[12px] text-[14px] font-medium text-text">
                Không có task bắt đầu hoặc kết thúc
              </p>
              <p className="mt-[4px] text-[12px] text-text-muted">
                Chọn các ngày được tô màu xanh hoặc đỏ trên lịch để xem chi
                tiết.
              </p>
            </div>
          ) : (
            <div className="mt-[16px] flex flex-col gap-[20px]">
              {/* Danh sách Task BẮT ĐẦU trong ngày */}
              {selectedDayInfo.startedTasks.length > 0 && (
                <div>
                  <div className="mb-[10px] flex items-center gap-[6px] text-[12px] font-bold tracking-wide text-emerald-600 uppercase dark:text-emerald-400">
                    <Play size={14} className="fill-current" />
                    Bắt đầu thực hiện ({selectedDayInfo.startedTasks.length})
                  </div>

                  <div className="flex flex-col gap-[10px]">
                    {selectedDayInfo.startedTasks.map(
                      ({ task, time, firstSubtaskTitle }) => (
                        <div
                          key={`start-${task.id}`}
                          onClick={() => navigate(`/tasks/${task.id}`)}
                          className="group cursor-pointer rounded-[12px] border border-emerald-500/30 bg-emerald-500/5 p-[12px] transition-all hover:border-emerald-500 hover:bg-emerald-500/10"
                        >
                          <div className="flex items-start justify-between gap-[8px]">
                            <span className="text-[13px] font-semibold text-text group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                              {task.title}
                            </span>
                            <ExternalLink
                              size={14}
                              className="mt-[2px] shrink-0 text-text-muted opacity-0 transition-opacity group-hover:opacity-100"
                            />
                          </div>

                          <div className="mt-[8px] flex items-center gap-[6px] text-[12px] text-text-secondary">
                            <Clock
                              size={13}
                              className="shrink-0 text-emerald-600"
                            />
                            <span>
                              Subtask đầu ({time}):{" "}
                              <strong className="font-medium text-text">
                                {firstSubtaskTitle}
                              </strong>
                            </span>
                          </div>

                          <div className="mt-[8px] flex items-center justify-between">
                            <PriorityBadge priority={task.priority} />
                            {task.aiGenerated && (
                              <span className="inline-flex items-center gap-[4px] text-[11px] font-medium text-primary">
                                <Sparkles size={11} /> Orbit AI
                              </span>
                            )}
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                </div>
              )}

              {/* Danh sách Task KẾT THÚC trong ngày */}
              {selectedDayInfo.endedTasks.length > 0 && (
                <div>
                  <div className="mb-[10px] flex items-center gap-[6px] text-[12px] font-bold tracking-wide text-rose-600 uppercase dark:text-rose-400">
                    <Flag size={14} className="fill-current" />
                    Hạn kết thúc ({selectedDayInfo.endedTasks.length})
                  </div>

                  <div className="flex flex-col gap-[10px]">
                    {selectedDayInfo.endedTasks.map(
                      ({ task, time, lastSubtaskTitle }) => (
                        <div
                          key={`end-${task.id}`}
                          onClick={() => navigate(`/tasks/${task.id}`)}
                          className="group cursor-pointer rounded-[12px] border border-rose-500/30 bg-rose-500/5 p-[12px] transition-all hover:border-rose-500 hover:bg-rose-500/10"
                        >
                          <div className="flex items-start justify-between gap-[8px]">
                            <span className="text-[13px] font-semibold text-text group-hover:text-rose-600 dark:group-hover:text-rose-400">
                              {task.title}
                            </span>
                            <ExternalLink
                              size={14}
                              className="mt-[2px] shrink-0 text-text-muted opacity-0 transition-opacity group-hover:opacity-100"
                            />
                          </div>

                          <div className="mt-[8px] flex items-center gap-[6px] text-[12px] text-text-secondary">
                            <CheckCircle2
                              size={13}
                              className="shrink-0 text-rose-600"
                            />
                            <span>
                              Subtask cuối ({time}):{" "}
                              <strong className="font-medium text-text">
                                {lastSubtaskTitle}
                              </strong>
                            </span>
                          </div>

                          <div className="mt-[8px] flex items-center justify-between">
                            <PriorityBadge priority={task.priority} />
                            <StatusBadge status={task.status} />
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

/* ============================================================================
 * Component con: Tờ lịch của 1 tháng trong năm
 * ========================================================================== */
interface MonthCardProps {
  year: number;
  monthIndex: number;
  monthName: string;
  todayKey: string;
  selectedDateKey: string;
  eventsByDate: Map<string, DayEventSummary>;
  onSelectDate: (dateKey: string) => void;
}

function MonthCard({
  year,
  monthIndex,
  monthName,
  todayKey,
  selectedDateKey,
  eventsByDate,
  onSelectDate,
}: MonthCardProps) {
  // Tính ngày đầu tháng (quy đổi Chủ nhật = 6, Thứ 2 = 0)
  const firstDayOfMonth = new Date(year, monthIndex, 1).getDay();
  const startOffset = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const cells: (number | null)[] = [
    ...Array(startOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const isCurrentMonth = todayKey.startsWith(
    `${year}-${String(monthIndex + 1).padStart(2, "0")}`,
  );

  return (
    <div
      className={`rounded-[16px] border bg-surface p-[16px] transition-shadow hover:shadow-sm ${
        isCurrentMonth ? "border-primary/50" : "border-border"
      }`}
    >
      {/* Tiêu đề tháng */}
      <div className="mb-[12px] flex items-center justify-between">
        <h3
          className={`text-[15px] font-bold ${
            isCurrentMonth ? "text-primary" : "text-text"
          }`}
        >
          {monthName}
        </h3>
        {isCurrentMonth && (
          <span className="rounded-full bg-primary-soft px-[8px] py-[2px] text-[10px] font-semibold text-primary">
            Hiện tại
          </span>
        )}
      </div>

      {/* Hàng thứ trong tuần */}
      <div className="mb-[6px] grid grid-cols-7 text-center text-[11px] font-semibold text-text-muted">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-[2px]">
            {day}
          </div>
        ))}
      </div>

      {/* Lưới các ngày trong tháng */}
      <div className="grid grid-cols-7 gap-[4px]">
        {cells.map((day, idx) => {
          if (day === null) {
            return <div key={`empty-${idx}`} className="h-[34px]" />;
          }

          const dateKey = toDateKey(year, monthIndex, day);
          const summary = eventsByDate.get(dateKey);
          const hasStart = (summary?.startedTasks.length ?? 0) > 0;
          const hasEnd = (summary?.endedTasks.length ?? 0) > 0;
          const isSelected = dateKey === selectedDateKey;
          const isToday = dateKey === todayKey;

          // Xác định màu sắc nổi bật của ô ngày
          let cellStyle = "text-text hover:bg-surface-muted border-transparent";
          if (hasStart && hasEnd) {
            cellStyle =
              "bg-gradient-to-br from-emerald-500 to-rose-500 text-white font-bold shadow-xs border-transparent";
          } else if (hasStart) {
            cellStyle =
              "bg-emerald-500 text-white font-bold shadow-xs border-transparent hover:bg-emerald-600";
          } else if (hasEnd) {
            cellStyle =
              "bg-rose-500 text-white font-bold shadow-xs border-transparent hover:bg-rose-600";
          }

          return (
            <div key={dateKey} className="group relative">
              <button
                type="button"
                onClick={() => onSelectDate(dateKey)}
                className={`relative flex h-[34px] w-full cursor-pointer flex-col items-center justify-center rounded-[8px] border text-[12px] transition-transform active:scale-95 ${cellStyle} ${
                  isSelected
                    ? "ring-2 ring-primary ring-offset-2 ring-offset-surface"
                    : ""
                } ${
                  isToday && !hasStart && !hasEnd
                    ? "border-primary font-bold text-primary"
                    : ""
                }`}
              >
                <span>{day}</span>

                {/* Dấu chấm nhỏ báo hiệu số lượng task nếu có nhiều hơn 1 sự kiện */}
                {(hasStart || hasEnd) && (
                  <span className="mt-[1px] flex gap-[2px]">
                    {hasStart && (
                      <span className="h-[3px] w-[3px] rounded-full bg-white" />
                    )}
                    {hasEnd && (
                      <span className="h-[3px] w-[3px] rounded-full bg-white/90" />
                    )}
                  </span>
                )}
              </button>

              {/* Tooltip hiển thị ngay khi di chuột vào ngày có task bắt đầu/kết thúc */}
              {(hasStart || hasEnd) && summary && (
                <div className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-[8px] hidden w-[230px] -translate-x-1/2 rounded-[10px] border border-border bg-surface p-[10px] text-left text-[11px] shadow-lg group-hover:block">
                  <div className="mb-[6px] border-b border-border pb-[4px] font-bold text-text">
                    {String(day).padStart(2, "0")}/
                    {String(monthIndex + 1).padStart(2, "0")}/{year}
                  </div>

                  {summary.startedTasks.map(({ task }) => (
                    <div
                      key={`tip-s-${task.id}`}
                      className="mb-[4px] flex items-start gap-[5px] text-emerald-600 dark:text-emerald-400"
                    >
                      <span className="mt-[3px] h-[6px] w-[6px] shrink-0 rounded-full bg-emerald-500" />
                      <span className="line-clamp-2">
                        <strong>Bắt đầu:</strong> {task.title}
                      </span>
                    </div>
                  ))}

                  {summary.endedTasks.map(({ task }) => (
                    <div
                      key={`tip-e-${task.id}`}
                      className="mb-[4px] flex items-start gap-[5px] text-rose-600 dark:text-rose-400"
                    >
                      <span className="mt-[3px] h-[6px] w-[6px] shrink-0 rounded-full bg-rose-500" />
                      <span className="line-clamp-2">
                        <strong>Kết thúc:</strong> {task.title}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * Badges phụ trợ
 * ========================================================================== */
function PriorityBadge({ priority }: { priority: TaskItem["priority"] }) {
  const styles = {
    high: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
    medium: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    low: "bg-slate-500/10 text-slate-600 dark:text-slate-400",
  };
  const labels = {
    high: "Ưu tiên Cao",
    medium: "Trung bình",
    low: "Thấp",
  };
  return (
    <span
      className={`rounded-[6px] px-[7px] py-[2px] text-[11px] font-medium ${styles[priority]}`}
    >
      {labels[priority]}
    </span>
  );
}

function StatusBadge({ status }: { status: TaskItem["status"] }) {
  const labels = {
    todo: "Cần làm",
    in_progress: "Đang làm",
    done: "Hoàn thành",
  };
  return (
    <span className="text-[11px] font-medium text-text-muted">
      {labels[status]}
    </span>
  );
}
