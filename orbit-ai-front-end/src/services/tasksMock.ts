export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "high" | "medium" | "low";

export interface SubTaskItem {
  id: string;
  title: string;
  completed: boolean;
  /** Định dạng ISO: YYYY-MM-DDTHH:mm để sắp xếp chuẩn theo thời gian trong ngày -> ngày -> tháng -> năm */
  scheduledAt: string;
  /** Thời gian ước lượng hoàn thành tính theo phút (VD: 30, 60, 90) */
  estimatedMinutes?: number;
  note?: string;
}

export interface TaskItem {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  aiGenerated?: boolean;
  subtasks: SubTaskItem[];
}

export const INITIAL_TASKS: TaskItem[] = [
  {
    id: "t-1",
    title: "Hoàn thiện tài liệu đặc tả API cho Orbit AI",
    description:
      "Bổ sung schema xác thực OAuth2 và rate-limit cho từng endpoint.",
    status: "in_progress",
    priority: "high",
    dueDate: getRelativeIsoDate(0, "17:00"),
    aiGenerated: true,
    subtasks: [
      {
        id: "st-101",
        title: "Chốt cấu trúc token & refresh flow OAuth2",
        completed: true,
        scheduledAt: "2026-11-28T09:30",
        estimatedMinutes: 60,
        note: "Tham chiếu chuẩn RFC 6749",
      },
      {
        id: "st-102",
        title: "Viết bảng mã lỗi HTTP và quy tắc Rate-Limit",
        completed: false,
        scheduledAt: "2026-11-28T14:15",
        estimatedMinutes: 90,
      },
      {
        id: "st-103",
        title: "Rà soát lại toàn bộ payload mẫu trước khi gửi team Backend",
        completed: false,
        scheduledAt: "2026-11-28T16:45",
        estimatedMinutes: 45,
      },
      {
        id: "st-104",
        title: "Họp nghiệm thu tài liệu API với Tech Lead",
        completed: false,
        scheduledAt: "2026-12-02T10:00",
        estimatedMinutes: 60,
      },
      {
        id: "st-105",
        title: "Cập nhật phiên bản API v2 cho giai đoạn mở rộng",
        completed: false,
        scheduledAt: "2027-01-15T08:30",
        estimatedMinutes: 120,
      },
    ],
  },
  {
    id: "t-2",
    title: "Review giao diện Dashboard & Dark mode tokens",
    description:
      "Kiểm tra độ tương phản màu sắc trên màn hình mobile và tablet.",
    status: "todo",
    priority: "medium",
    dueDate: getRelativeIsoDate(1, "10:30"),
    aiGenerated: false,
    subtasks: [
      {
        id: "st-201",
        title: "Kiểm tra contrast chữ phụ trên nền --color-surface",
        completed: false,
        scheduledAt: "2026-11-29T08:45",
        estimatedMinutes: 40,
        note: "Đạt tối thiểu tỷ lệ 4.5:1 cho văn bản thường",
      },
      {
        id: "st-202",
        title: "Test responsive Sidebar trên khung hình 375px",
        completed: false,
        scheduledAt: "2026-11-29T10:15",
        estimatedMinutes: 30,
      },
    ],
  },
  {
    id: "t-3",
    title: "Tổng hợp báo cáo tiến độ tuần 48",
    description: "Gửi email tóm tắt KPI và các blocker cho nhóm.",
    status: "done",
    priority: "low",
    dueDate: getRelativeIsoDate(-1),
    aiGenerated: true,
    subtasks: [
      {
        id: "st-301",
        title: "Xuất dữ liệu hoàn thành sprint từ Jira",
        completed: true,
        scheduledAt: "2026-11-27T11:00",
        estimatedMinutes: 20,
      },
      {
        id: "st-302",
        title: "Gửi email báo cáo tổng kết",
        completed: true,
        scheduledAt: "2026-11-27T16:30",
        estimatedMinutes: 25,
        note: "Đã đính kèm biểu đồ burn-down",
      },
    ],
  },
  {
    id: "t-4",
    title: "Tích hợp webhook thông báo lịch họp từ Calendar",
    description: "Đồng bộ sự kiện tự động sang trang Notifications.",
    status: "todo",
    priority: "high",
    dueDate: getRelativeIsoDate(0),
    aiGenerated: false,
    subtasks: [
      {
        id: "st-401",
        title: "Đăng ký callback URL trên Google Cloud Console",
        completed: false,
        scheduledAt: "2026-11-30T09:00",
        estimatedMinutes: 35,
      },
      {
        id: "st-402",
        title: "Xử lý deduplicate sự kiện trùng lặp",
        completed: false,
        scheduledAt: "2026-11-30T15:20",
        estimatedMinutes: 75,
        note: "Dùng eventId + updatedAt làm khóa kiểm tra",
      },
    ],
  },
  {
    id: "t-5",
    title: "Chuẩn bị slide demo tính năng Autonomous Assistant",
    description:
      "Xây dựng kịch bản trình diễn luồng tự động điều phối task và gợi ý hành động.",
    status: "in_progress",
    priority: "medium",
    dueDate: getRelativeIsoDate(2),
    aiGenerated: true,
    subtasks: [
      {
        id: "st-501",
        title: "Quay video luồng chuyển từ Tasks sang Chat AI",
        completed: false,
        scheduledAt: "2026-12-01T14:00",
        estimatedMinutes: 50,
        note: "Độ phân giải 1080p, 60fps",
      },
      {
        id: "st-502",
        title: "Thiết kế slide kiến trúc luồng xử lý sự kiện",
        completed: false,
        scheduledAt: "2026-12-02T09:30",
        estimatedMinutes: 90,
      },
    ],
  },
  {
    id: "t-6",
    title: "Tối ưu hiệu năng truy vấn danh sách Task",
    description:
      "Thêm index composite cho trạng thái, mức ưu tiên và hạn chót.",
    status: "done",
    priority: "high",
    dueDate: getRelativeIsoDate(-2),
    aiGenerated: true,
    subtasks: [
      {
        id: "st-601",
        title: "Phân tích execution plan trên tập 10.000 bản ghi",
        completed: true,
        scheduledAt: "2026-11-26T09:15",
        estimatedMinutes: 45,
      },
      {
        id: "st-602",
        title: "Cập nhật migration và kiểm thử thời gian phản hồi",
        completed: true,
        scheduledAt: "2026-11-26T15:00",
        estimatedMinutes: 60,
        note: "Giảm độ trễ trung bình từ 140ms xuống 18ms",
      },
    ],
  },
  {
    id: "t-7",
    title: "Thiết lập bộ lọc tìm kiếm nâng cao cho TasksPage",
    description:
      "Hỗ trợ lọc kết hợp theo trạng thái, độ ưu tiên, mốc thời gian và nguồn AI.",
    status: "in_progress",
    priority: "medium",
    dueDate: getRelativeIsoDate(1, "16:00"),
    aiGenerated: false,
    subtasks: [
      {
        id: "st-701",
        title: "Chuẩn hóa logic lọc nhiều điều kiện bằng useMemo",
        completed: true,
        scheduledAt: "2026-11-30T10:30",
        estimatedMinutes: 55,
      },
      {
        id: "st-702",
        title: "Viết unit test cho các trường hợp biên khi tìm kiếm",
        completed: false,
        scheduledAt: "2026-12-01T11:00",
        estimatedMinutes: 60,
      },
    ],
  },
  {
    id: "t-8",
    title: "Kiểm thử luồng chuyển ngữ cảnh từ Task sang Chat AI",
    description:
      "Đảm bảo prompt khởi tạo giữ đúng ngữ cảnh subtask chưa hoàn thành.",
    status: "todo",
    priority: "high",
    dueDate: getRelativeIsoDate(0, "20:00"),
    aiGenerated: true,
    subtasks: [
      {
        id: "st-801",
        title: "Kiểm tra state truyền qua useNavigate khi điều hướng",
        completed: false,
        scheduledAt: "2026-11-30T17:30",
        estimatedMinutes: 30,
      },
      {
        id: "st-802",
        title: "Định dạng lại danh sách task để AI dễ tóm tắt",
        completed: false,
        scheduledAt: "2026-11-30T19:00",
        estimatedMinutes: 40,
        note: "Ưu tiên các task có trạng thái todo và in_progress",
      },
    ],
  },
  {
    id: "t-9",
    title: "Cập nhật trạng thái bảo mật token phiên làm việc",
    description: "Rà soát cơ chế làm mới token và xử lý khi phiên hết hạn.",
    status: "done",
    priority: "high",
    dueDate: getRelativeIsoDate(-3),
    aiGenerated: false,
    subtasks: [
      {
        id: "st-901",
        title: "Kiểm tra xử lý lỗi 401 tập trung tại interceptor",
        completed: true,
        scheduledAt: "2026-11-25T13:30",
        estimatedMinutes: 45,
      },
      {
        id: "st-902",
        title: "Xác minh xóa sạch trạng thái nhạy cảm khi đăng xuất",
        completed: true,
        scheduledAt: "2026-11-25T16:15",
        estimatedMinutes: 25,
        note: "Đã kiểm tra trên cả Chrome và Edge",
      },
    ],
  },
  {
    id: "t-10",
    title: "Chuẩn hóa empty state và skeleton cho bảng Kanban",
    description:
      "Tạo trạng thái trống rõ ràng cho từng cột Cần làm, Đang làm và Xong.",
    status: "todo",
    priority: "low",
    dueDate: getRelativeIsoDate(3),
    aiGenerated: false,
    subtasks: [
      {
        id: "st-1001",
        title: "Thiết kế khung placeholder đồng bộ với thẻ Task",
        completed: false,
        scheduledAt: "2026-12-03T09:00",
        estimatedMinutes: 45,
      },
      {
        id: "st-1002",
        title: "Kiểm tra hiển thị khi cột không có công việc nào",
        completed: false,
        scheduledAt: "2026-12-03T11:30",
        estimatedMinutes: 20,
      },
    ],
  },
  {
    id: "t-11",
    title: "Ghi chú quy ước đặt tên TypeScript cho module Tasks",
    description:
      "Thống nhất cách đặt tên interface, union type và hàm tiện ích xử lý ngày giờ.",
    status: "done",
    priority: "low",
    dueDate: getRelativeIsoDate(-1, "18:00"),
    aiGenerated: false,
    subtasks: [
      {
        id: "st-1101",
        title: "Rà soát các kiểu dữ liệu trong tasksMock.ts",
        completed: true,
        scheduledAt: "2026-11-28T15:00",
        estimatedMinutes: 30,
      },
      {
        id: "st-1102",
        title: "Bổ sung JSDoc cho các hàm sắp xếp và định dạng thời gian",
        completed: true,
        scheduledAt: "2026-11-29T17:15",
        estimatedMinutes: 40,
        note: "Giúp IDE gợi ý tham số rõ ràng hơn",
      },
    ],
  },
  {
    id: "t-12",
    title: "Đánh giá gợi ý chia nhỏ công việc bằng Orbit AI",
    description:
      "Kiểm tra chất lượng các subtask được AI sinh ra với công việc phức tạp.",
    status: "in_progress",
    priority: "medium",
    dueDate: getRelativeIsoDate(4, "14:00"),
    aiGenerated: true,
    subtasks: [
      {
        id: "st-1201",
        title: "Chạy thử nghiệm với 5 task có độ phức tạp khác nhau",
        completed: true,
        scheduledAt: "2026-11-30T13:00",
        estimatedMinutes: 60,
      },
      {
        id: "st-1202",
        title: "Tinh chỉnh prompt để ước lượng mốc scheduledAt sát thực tế",
        completed: false,
        scheduledAt: "2026-12-04T10:30",
        estimatedMinutes: 75,
        note: "Tránh xếp nhiều subtask trùng giờ cao điểm",
      },
    ],
  },
];

/**
 * Định dạng số phút thành chuỗi dễ đọc (VD: 45 -> "45 phút", 90 -> "1g 30p", 120 -> "2g")
 */
export function formatEstimatedDuration(minutes?: number): string {
  if (!minutes || minutes <= 0) return "";
  if (minutes < 60) return `${minutes} phút`;

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return remainingMinutes > 0 ? `${hours}g ${remainingMinutes}p` : `${hours}g`;
}

/**
 * Tính tổng thời gian ước lượng (phút) của các subtask.
 * Mặc định tính tất cả; đặt onlyRemaining = true để chỉ tính subtask chưa hoàn thành.
 */
export function getTotalEstimatedMinutes(
  subtasks: SubTaskItem[],
  onlyRemaining: boolean = false,
): number {
  return subtasks
    .filter((st) => (onlyRemaining ? !st.completed : true))
    .reduce((sum, st) => sum + (st.estimatedMinutes ?? 0), 0);
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function formatRelativeDueDate(
  isoString: string,
  now: Date = new Date(),
): string {
  const target = new Date(isoString);
  if (Number.isNaN(target.getTime())) return isoString;

  const diffDays = Math.round(
    (startOfDay(target).getTime() - startOfDay(now).getTime()) /
      (1000 * 60 * 60 * 24),
  );

  const hasTime = isoString.includes("T");
  const timeSuffix = hasTime
    ? `, ${target.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      })}`
    : "";

  if (diffDays === 0) return `Hôm nay${timeSuffix}`;
  if (diffDays === -1) return `Hôm qua${timeSuffix}`;
  if (diffDays === 1) return `Ngày mai${timeSuffix}`;

  const day = String(target.getDate()).padStart(2, "0");
  const month = target.getMonth() + 1;
  const baseDate =
    target.getFullYear() === now.getFullYear()
      ? `${day} Thg ${month}`
      : `${day} Thg ${month}, ${target.getFullYear()}`;

  return `${baseDate}${timeSuffix}`;
}

function getRelativeIsoDate(dayOffset: number, time?: string): string {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);

  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");

  return time ? `${yyyy}-${mm}-${dd}T${time}` : `${yyyy}-${mm}-${dd}`;
}

/**
 * Sắp xếp task con tăng dần theo:
 * Năm -> Tháng trong năm -> Ngày trong tháng -> Thời gian trong ngày (giờ, phút)
 */
export function sortSubtasksChronologically(
  subtasks: SubTaskItem[],
): SubTaskItem[] {
  return [...subtasks].sort((a, b) => {
    const dateA = new Date(a.scheduledAt);
    const dateB = new Date(b.scheduledAt);

    if (dateA.getFullYear() !== dateB.getFullYear()) {
      return dateA.getFullYear() - dateB.getFullYear();
    }
    if (dateA.getMonth() !== dateB.getMonth()) {
      return dateA.getMonth() - dateB.getMonth();
    }
    if (dateA.getDate() !== dateB.getDate()) {
      return dateA.getDate() - dateB.getDate();
    }
    const minutesA = dateA.getHours() * 60 + dateA.getMinutes();
    const minutesB = dateB.getHours() * 60 + dateB.getMinutes();
    return minutesA - minutesB;
  });
}

export function formatSubtaskParts(scheduledAt: string) {
  const date = new Date(scheduledAt);
  const timeOfDay = date.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const dayOfMonth = String(date.getDate()).padStart(2, "0");
  const monthOfYear = `Tháng ${date.getMonth() + 1}`;
  const year = date.getFullYear();

  return {
    timeOfDay,
    dayOfMonth,
    monthOfYear,
    year,
    groupKey: `${year}-${String(date.getMonth() + 1).padStart(2, "0")}-${dayOfMonth}`,
  };
}
