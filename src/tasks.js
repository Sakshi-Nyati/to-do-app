export const STORAGE_KEY = "todo-manager-tasks";
export const BACKUP_STORAGE_KEY = "todo-manager-tasks.backup";

/** Returns the trimmed title, or null when it is empty/whitespace-only. */
export function normalizeTitle(title) {
  if (typeof title !== "string") return null;
  const trimmed = title.trim();
  return trimmed ? trimmed : null;
}

/** Creates a new pending task, or null if the title is invalid. */
export function createTask(title, id = crypto.randomUUID()) {
  const normalized = normalizeTitle(title);
  if (!normalized) return null;
  return { id, title: normalized, completed: false };
}

export function toggleTask(tasks, taskId) {
  return tasks.map((task) =>
    task.id === taskId ? { ...task, completed: !task.completed } : task
  );
}

export function deleteTask(tasks, taskId) {
  return tasks.filter((task) => task.id !== taskId);
}

/** Renames a task. An invalid title leaves the tasks unchanged. */
export function renameTask(tasks, taskId, title) {
  const normalized = normalizeTitle(title);
  if (!normalized) return tasks;
  return tasks.map((task) =>
    task.id === taskId ? { ...task, title: normalized } : task
  );
}

/** TODO-012: removes completed tasks only; pending tasks are untouched. */
export function clearCompletedTasks(tasks) {
  return tasks.filter((task) => !task.completed);
}

/**
 * Loads saved tasks without ever discarding user data. Previously saved tasks
 * keep all their fields; missing fields get safe defaults. If the stored value
 * cannot be understood, it is copied to a backup key before an empty list is
 * returned, so the later save cannot destroy it.
 */
export function loadTasks(storage) {
  let raw = null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return [];
  }
  if (raw === null) return [];

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    backUp(storage, raw);
    return [];
  }

  if (!Array.isArray(parsed)) {
    backUp(storage, raw);
    return [];
  }

  const tasks = [];
  let unusable = false;
  for (const entry of parsed) {
    if (entry && typeof entry === "object" && typeof entry.title === "string") {
      tasks.push({
        ...entry,
        id: entry.id ?? crypto.randomUUID(),
        completed: entry.completed === true
      });
    } else {
      unusable = true;
    }
  }
  if (unusable) backUp(storage, raw);
  return tasks;
}

export function saveTasks(storage, tasks) {
  storage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function backUp(storage, raw) {
  try {
    storage.setItem(BACKUP_STORAGE_KEY, raw);
  } catch {
    // Best effort only.
  }
}
