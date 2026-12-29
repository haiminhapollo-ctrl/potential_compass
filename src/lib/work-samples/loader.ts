import "server-only";
import { EXPLORATION_TASKS } from "@/lib/content/exploration-tasks";
import { getRepository } from "@/lib/data";
import type { ExplorationTask, TaskAttempt } from "./types";

// ============================================================================
// SAFE SERVER LOADER CHO WORK SAMPLES
// ----------------------------------------------------------------------------
// Dam bao trang `/hoc-sinh/trai-nghiem` khong bao gio bi loi 500 ngay ca khi
// code moi vua deploy len Vercel truoc khi kip chay SQL migration hoac seed
// tren Supabase:
//   - Neu bang `exploration_tasks` chua tao hoac chua seed -> fallback ve danh
//     sach tinh `EXPLORATION_TASKS` (pilot `task_khoa_hoc_rain_log` v2).
//   - Neu bang `task_attempts` chua tao -> tra danh sach rong, luot lam cua hoc
//     sinh van duoc giu an toan trong `localStorage` va dong bo sau.
// ============================================================================

export async function loadActiveExplorationTasks(): Promise<ExplorationTask[]> {
  try {
    const tasks = await getRepository().listExplorationTasks({ activeOnly: true });
    if (tasks.length > 0) return tasks;
    return EXPLORATION_TASKS.filter((t) => t.active);
  } catch (err) {
    console.warn("[work-samples] Fallback to static EXPLORATION_TASKS:", err);
    return EXPLORATION_TASKS.filter((t) => t.active);
  }
}

export async function loadActiveExplorationTaskById(taskId: string): Promise<ExplorationTask | null> {
  const tasks = await loadActiveExplorationTasks();
  return tasks.find((t) => t.id === taskId) ?? null;
}

export async function loadUserTaskAttempts(userId: string): Promise<TaskAttempt[]> {
  try {
    return await getRepository().listTaskAttemptsByUser(userId);
  } catch (err) {
    console.warn("[work-samples] Could not read task_attempts (returning empty list):", err);
    return [];
  }
}
