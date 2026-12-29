"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/giao-vien/dashboard", label: "Tổng quan" },
  { href: "/giao-vien/lop-hoc", label: "Lớp học" },
  { href: "/giao-vien/cau-hoi", label: "Câu hỏi khảo sát" },
  { href: "/giao-vien/hoat-dong", label: "Hoạt động" },
  { href: "/giao-vien/tai-nguyen", label: "Tài nguyên" },
];

export function TeacherNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const items = isAdmin ? [...NAV_ITEMS, { href: "/giao-vien/giao-vien", label: "Giáo viên" }] : NAV_ITEMS;

  return (
    <nav aria-label="Điều hướng giáo viên" className="overflow-x-auto">
      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`focus-ring inline-flex min-h-[40px] items-center whitespace-nowrap rounded border px-3.5 py-2 text-sm font-semibold ${
                active
                  ? "border-brand-800 bg-brand-600 text-white"
                  : "border-border-passive bg-surface-card text-ink-800 hover:border-border-interactive hover:bg-surface-sunken"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
