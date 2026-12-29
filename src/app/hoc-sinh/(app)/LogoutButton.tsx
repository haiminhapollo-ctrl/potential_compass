import { redirect } from "next/navigation";
import { clearSession } from "@/lib/auth/session";

async function logoutAction(): Promise<void> {
  "use server";
  await clearSession();
  redirect("/");
}

export function LogoutButton({ label = "Đổi mã" }: { label?: string }) {
  return (
    <form action={logoutAction}>
      <button
        type="submit"
        className="focus-ring inline-flex min-h-[44px] shrink-0 items-center rounded border border-border-interactive bg-surface-card px-3 text-xs font-semibold text-ink-800 hover:bg-surface-sunken"
      >
        {label}
      </button>
    </form>
  );
}
