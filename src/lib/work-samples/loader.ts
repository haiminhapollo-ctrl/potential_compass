import "server-only";
import { EXPLORATION_TASKS } from "@/lib/content/exploration-tasks";
import { getRepository } from "@/lib/data";
import { toPublicExplorationTask, type PublicExplorationTask, type WorkSampleDebriefGate } from "./contracts";
import { buildWidgetsForTask } from "./widgets";
import type { ExplorationTask, PairwiseComparison, TaskAttempt } from "./types";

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

export async function loadPublicActiveExplorationTasks(): Promise<PublicExplorationTask[]> {
  const tasks = await loadActiveExplorationTasks();
  return tasks.map((task) => toPublicExplorationTask(task, buildWidgetsForTask(task)));
}

export async function loadPublicActiveExplorationTaskById(
  taskId: string
): Promise<PublicExplorationTask | null> {
  const task = await loadActiveExplorationTaskById(taskId);
  if (!task) return null;
  return toPublicExplorationTask(task, buildWidgetsForTask(task));
}

export async function loadUserTaskAttempts(userId: string): Promise<TaskAttempt[]> {
  try {
    return await getRepository().listTaskAttemptsByUser(userId);
  } catch (err) {
    console.warn("[work-samples] Could not read task_attempts (returning empty list):", err);
    return [];
  }
}

export async function loadClassTaskAttempts(userIds: string[]): Promise<TaskAttempt[]> {
  if (userIds.length === 0) return [];
  try {
    return await getRepository().listTaskAttemptsByUsers(userIds);
  } catch (err) {
    console.warn("[work-samples] Could not read class task_attempts (returning empty list):", err);
    return [];
  }
}

export async function loadUserPairwiseComparisons(userId: string): Promise<PairwiseComparison[]> {
  try {
    return await getRepository().listPairwiseComparisonsByUser(userId);
  } catch (err) {
    console.warn("[work-samples] Could not read pairwise_comparisons (returning empty list):", err);
    return [];
  }
}

export async function loadClassPairwiseComparisons(userIds: string[]): Promise<PairwiseComparison[]> {
  if (userIds.length === 0) return [];
  try {
    return await getRepository().listPairwiseComparisonsByUsers(userIds);
  } catch (err) {
    console.warn("[work-samples] Could not read class pairwise_comparisons (returning empty list):", err);
    return [];
  }
}

export async function loadClassDebriefGates(classId: string): Promise<WorkSampleDebriefGate[]> {
  try {
    return await getRepository().listDebriefGatesByClass(classId);
  } catch (err) {
    console.warn("[work-samples] Could not read debrief gates (returning empty list):", err);
    return [];
  }
}
