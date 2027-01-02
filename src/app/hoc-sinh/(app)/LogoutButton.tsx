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
        className="focus-ring inline-flex min-h-[38px] shrink-0 items-center rounded-full bg-[#1D1D1F] px-4 py-1.5 text-xs font-medium text-white transition-all duration-200 hover:bg-[#333336]"
      >
        {label}
      </button>
    </form>
  );
}
