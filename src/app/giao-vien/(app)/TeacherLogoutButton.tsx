import { redirect } from "next/navigation";
import { clearSession } from "@/lib/auth/session";

async function logoutAction(): Promise<void> {
  "use server";
  await clearSession();
  redirect("/");
}

export function TeacherLogoutButton() {
  return (
    <form action={logoutAction}>
      <button type="submit" className="focus-ring shrink-0 rounded bg-surface-card px-3.5 py-2 text-xs font-semibold text-ink-500   hover:bg-surface-sunken hover:text-ink-800  active:shadow-ed">
        Đăng xuất
      </button>
    </form>
  );
}
