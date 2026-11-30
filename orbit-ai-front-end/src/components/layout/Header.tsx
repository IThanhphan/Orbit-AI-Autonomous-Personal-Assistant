import { Calendar, Menu, Moon, Sun, X } from "lucide-react";
import type { Theme } from "../../types";
// 1. Import ảnh từ thư mục assets của bạn (điều chỉnh đường dẫn & tên file cho khớp)
import myBanner from "../../assets/banner.png";

interface HeaderProps {
  theme: Theme;
  onToggleTheme: () => void;
  menuOpen: boolean;
  onToggleMenu: () => void;
  bannerUrl?: string;
}

function formatHeaderDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function Header({
  theme,
  onToggleTheme,
  menuOpen,
  onToggleMenu,
  // 2. Đặt ảnh của bạn làm mặc định
  bannerUrl = myBanner,
}: HeaderProps) {
  const now = new Date();
  const formattedDate = formatHeaderDate(now);

  return (
    <header className="relative mb-6 overflow-hidden rounded-2xl border border-border/70 shadow-sm md:mb-8">
      {/* Background Image */}
      <img
        src={bannerUrl}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Gradient Overlay */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/65 to-slate-950/25"
      />

      {/* Content */}
      <div className="relative z-10 flex min-h-[140px] flex-col justify-between p-5 sm:p-6 md:min-h-[168px] md:flex-row md:items-end md:p-7">
        <div className="flex min-w-0 flex-1 items-start gap-3.5 md:items-center">
          <button
            type="button"
            className="mt-0.5 grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-xl border border-white/20 bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:hidden"
            onClick={onToggleMenu}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <div className="min-w-0 flex-1">
            {/* Eyebrow Date Pill */}
            <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium tracking-wide text-white/90 uppercase backdrop-blur-md">
              <Calendar size={13} className="text-sky-300" />
              <time dateTime={now.toISOString().slice(0, 10)}>
                {formattedDate}
              </time>
            </div>

            {/* Main Greeting */}
            <h1 className="m-0 truncate text-2xl font-semibold tracking-tight text-white md:text-[32px] md:leading-tight">
              <span className="font-normal text-white/80">Good morning, </span>
              <span className="font-bold text-white">Thanh</span>
            </h1>

            {/* Subtitle */}
            <p className="mt-1.5 mb-0 max-w-xl text-sm text-white/75 md:text-[15px]">
              Here&apos;s what&apos;s happening with your workspace today.
            </p>
          </div>
        </div>

        {/* Right: Glass Theme Toggle */}
        <div className="mt-4 flex shrink-0 items-center justify-end md:mt-0 md:self-start">
          <button
            type="button"
            onClick={onToggleTheme}
            className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl border border-white/20 bg-white/10 text-white backdrop-blur-md transition-all hover:bg-white/20 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            title={
              theme === "dark"
                ? "Switch to light theme"
                : "Switch to dark theme"
            }
            aria-label={
              theme === "dark"
                ? "Switch to light theme"
                : "Switch to dark theme"
            }
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </div>
    </header>
  );
}
