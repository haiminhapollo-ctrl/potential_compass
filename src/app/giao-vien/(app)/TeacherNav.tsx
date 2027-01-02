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
      <div className="flex flex-wrap gap-2">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`focus-ring inline-flex min-h-[38px] items-center whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-200 ${
                active
                  ? "bg-[#0071E3] text-white hover:bg-[#0077ED]"
                  : "bg-[#1D1D1F] text-white hover:bg-[#333336]"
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
