export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "high" | "medium" | "low";

export interface SubTaskItem {
  id: string;
  title: string;
  completed: boolean;
  /** Định dạng ISO: YYYY-MM-DDTHH:mm để sắp xếp chuẩn theo thời gian trong ngày -> ngày -> tháng -> năm */
  scheduledAt: string;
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
    dueDate: "Hôm nay, 17:00",
    aiGenerated: true,
    subtasks: [
      {
        id: "st-101",
        title: "Chốt cấu trúc token & refresh flow OAuth2",
        completed: true,
        scheduledAt: "2026-11-28T09:30",
        note: "Tham chiếu chuẩn RFC 6749",
      },
      {
        id: "st-102",
        title: "Viết bảng mã lỗi HTTP và quy tắc Rate-Limit",
        completed: false,
        scheduledAt: "2026-11-28T14:15",
      },
      {
        id: "st-103",
        title: "Rà soát lại toàn bộ payload mẫu trước khi gửi team Backend",
        completed: false,
        scheduledAt: "2026-11-28T16:45",
      },
      {
        id: "st-104",
        title: "Họp nghiệm thu tài liệu API với Tech Lead",
        completed: false,
        scheduledAt: "2026-12-02T10:00",
      },
      {
        id: "st-105",
        title: "Cập nhật phiên bản API v2 cho giai đoạn mở rộng",
        completed: false,
        scheduledAt: "2027-01-15T08:30",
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
    dueDate: "Ngày mai, 10:30",
    subtasks: [
      {
        id: "st-201",
        title: "Kiểm tra contrast chữ phụ trên nền --color-surface",
        completed: false,
        scheduledAt: "2026-11-29T08:45",
      },
      {
        id: "st-202",
        title: "Test responsive Sidebar trên khung hình 375px",
        completed: false,
        scheduledAt: "2026-11-29T10:15",
      },
    ],
  },
  {
    id: "t-3",
    title: "Tổng hợp báo cáo tiến độ tuần 48",
    description: "Gửi email tóm tắt KPI và các blocker cho nhóm.",
    status: "done",
    priority: "low",
    dueDate: "Hôm qua",
    aiGenerated: true,
    subtasks: [
      {
        id: "st-301",
        title: "Xuất dữ liệu hoàn thành sprint từ Jira",
        completed: true,
        scheduledAt: "2026-11-27T11:00",
      },
      {
        id: "st-302",
        title: "Gửi email báo cáo tổng kết",
        completed: true,
        scheduledAt: "2026-11-27T16:30",
      },
    ],
  },
  {
    id: "t-4",
    title: "Tích hợp webhook thông báo lịch họp từ Calendar",
    description: "Đồng bộ sự kiện tự động sang trang Notifications.",
    status: "todo",
    priority: "high",
    dueDate: "30 Thg 11",
    subtasks: [
      {
        id: "st-401",
        title: "Đăng ký callback URL trên Google Cloud Console",
        completed: false,
        scheduledAt: "2026-11-30T09:00",
      },
      {
        id: "st-402",
        title: "Xử lý deduplicate sự kiện trùng lặp",
        completed: false,
        scheduledAt: "2026-11-30T15:20",
      },
    ],
  },
  {
    id: "t-5",
    title: "Chuẩn bị slide demo tính năng Autonomous Assistant",
    status: "in_progress",
    priority: "medium",
    dueDate: "02 Thg 12",
    subtasks: [
      {
        id: "st-501",
        title: "Quay video luồng chuyển từ Tasks sang Chat AI",
        completed: false,
        scheduledAt: "2026-12-01T14:00",
      },
    ],
  },
];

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
