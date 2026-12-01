import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { useAuth } from "./auth-context";
import { getUserDisplayName } from "@/lib/supabase";
import {
  defaultCategories,
  defaultPreferences,
  makeSeed,
  nextRecurringDate,
  parseStored,
  STORAGE_KEY,
  type Activity,
  type AppData,
  type Preferences,
  type Task,
} from "./model";
import {
  loadRemoteWorkspace,
  syncActivityInsert,
  syncClearWorkspace,
  syncProfile,
  syncTaskDelete,
  syncTasksUpsert,
  type SyncResult,
} from "./supabase-sync";

export type TimerMode = "Focus" | "Short break" | "Long break";
export const timerDurations = { Focus: 25 * 60, "Short break": 5 * 60, "Long break": 15 * 60 };

function loadLocalWorkspace(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const stored = parseStored(raw);
    if (raw && !stored) {
      toast.error("Saved data could not be read. A fresh workspace has been opened.");
    }
    return stored || makeSeed();
  } catch {
    toast.error("Browser storage is unavailable. Changes may not be saved.");
    return makeSeed();
  }
}

function reportSyncError(action: string, promise: Promise<SyncResult>) {
  void promise
    .then(({ error }) => {
      if (error) {
        toast.error(`Failed to ${action} in Supabase: ${error}`);
      }
    })
    .catch((err: unknown) => {
      toast.error(
        `Failed to ${action} in Supabase: ${err instanceof Error ? err.message : "Unknown error"}`,
      );
    });
}

function useTaskFlowState() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<AppData>(() => ({
    version: 1,
    tasks: [],
    categories: [],
    preferences: { ...defaultPreferences },
    activity: [],
  }));
  const [ready, setReady] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [initialDate, setInitialDate] = useState("");
  const [focusTask, setFocusTask] = useState<string | null>(null);
  const [timerMode, setTimerMode] = useState<TimerMode>("Focus");
  const [seconds, setSeconds] = useState(timerDurations.Focus);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    setReady(false);
    setSyncError(null);

    async function hydrate() {
      if (!user) {
        if (!active) return;
        setData(loadLocalWorkspace());
        setReady(true);
        return;
      }

      try {
        const { data: remote, schemaMissing, permissionDenied, error } =
          await loadRemoteWorkspace(user);
        if (!active) return;

        if (remote) {
          setData(remote);
          if (error) {
            setSyncError(error);
            toast.warning(`Workspace loaded, but initial sync reported: ${error}`);
          }
        } else {
          const local = loadLocalWorkspace();
          const metaName = getUserDisplayName(user);
          setData(
            metaName
              ? { ...local, preferences: { ...local.preferences, name: metaName } }
              : local,
          );
          if (schemaMissing) {
            const msg = "Supabase tables (profiles, tasks, activity) were not found.";
            setSyncError(msg);
            toast.warning(msg);
          } else if (permissionDenied) {
            const msg =
              "Supabase Row Level Security or table grants denied access. Check your RLS policies for authenticated users.";
            setSyncError(msg);
            toast.error(msg);
          } else if (error) {
            setSyncError(error);
            toast.error(`Unable to load Supabase data: ${error}`);
          }
        }
      } catch (err: unknown) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to load Supabase workspace";
        setSyncError(msg);
        toast.error(msg);
        setData(loadLocalWorkspace());
      }
      setReady(true);
    }

    void hydrate();
    return () => {
      active = false;
    };
  }, [authLoading, user]);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.classList.toggle("light", data.preferences.theme === "light");
    document.documentElement.classList.toggle("dark", data.preferences.theme === "dark");
    if (!user) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch {
        toast.error("Unable to save. Your browser storage may be full.");
      }
    }
  }, [data, ready, user]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (seconds !== 0 || !running) return;
    setRunning(false);
    if (timerMode === "Focus") {
      setData((d) => {
        const nextPrefs = { ...d.preferences, sessions: d.preferences.sessions + 1 };
        if (user) reportSyncError("update profile", syncProfile(user.id, nextPrefs, d.categories));
        return { ...d, preferences: nextPrefs };
      });
    }
    toast.success(
      timerMode === "Focus"
        ? "Focus session complete. Time for a break!"
        : "Break complete. Ready for your next session?",
    );
  }, [seconds, running, timerMode, user]);

  function notify(message: string) {
    if (data.preferences.notifications) toast.success(message);
  }

  function openTask(task: Task | null = null, date = "") {
    setEditing(task);
    setInitialDate(date);
    setFormOpen(true);
  }

  function saveTask(task: Task) {
    const existing = data.tasks.some((t) => t.id === task.id);
    const at = new Date().toISOString();
    const activityItem: Activity = {
      id: crypto.randomUUID(),
      title: task.title,
      action: existing ? "updated" : "created",
      at,
    };
    setData((d) => ({
      ...d,
      tasks: existing ? d.tasks.map((t) => (t.id === task.id ? task : t)) : [task, ...d.tasks],
      activity: [activityItem, ...d.activity].slice(0, 100),
    }));
    if (user) {
      reportSyncError("save task", syncTasksUpsert(user.id, [task]));
      reportSyncError("save activity", syncActivityInsert(user.id, activityItem));
    }
    setFormOpen(false);
    notify(existing ? "Task updated" : "Task created");
  }

  function toggleTask(task: Task) {
    const completed = task.status !== "Completed";
    const at = new Date().toISOString();
    const updatedTask: Task = {
      ...task,
      status: completed ? "Completed" : "Active",
      completedAt: completed ? at : "",
    };
    const next: Task | null =
      completed && task.recurrence !== "None"
        ? {
            ...task,
            id: crypto.randomUUID(),
            dueDate: nextRecurringDate(task.dueDate || at.slice(0, 10), task.recurrence),
            startDate: task.startDate ? nextRecurringDate(task.startDate, task.recurrence) : "",
            status: "Active",
            completedAt: "",
            createdAt: at,
            subtasks: task.subtasks.map((s) => ({ ...s, id: crypto.randomUUID(), done: false })),
          }
        : null;
    const activityItem: Activity = {
      id: crypto.randomUUID(),
      title: task.title,
      action: completed ? "completed" : "reopened",
      at,
    };
    setData((d) => ({
      ...d,
      tasks: [
        ...(next ? [next] : []),
        ...d.tasks.map((t) => (t.id === task.id ? updatedTask : t)),
      ],
      activity: [activityItem, ...d.activity].slice(0, 100),
    }));
    if (user) {
      reportSyncError(
        "update task",
        syncTasksUpsert(user.id, next ? [updatedTask, next] : [updatedTask]),
      );
      reportSyncError("save activity", syncActivityInsert(user.id, activityItem));
    }
    notify(
      completed
        ? next
          ? "Task completed. Next occurrence scheduled."
          : "Task completed. Nice work!"
        : "Task reopened",
    );
  }

  function deleteTask(task: Task) {
    const activityItem: Activity = {
      id: crypto.randomUUID(),
      title: task.title,
      action: "deleted",
      at: new Date().toISOString(),
    };
    setData((d) => ({
      ...d,
      tasks: d.tasks.filter((t) => t.id !== task.id),
      activity: [activityItem, ...d.activity].slice(0, 100),
    }));
    if (user) {
      reportSyncError("delete task", syncTaskDelete(user.id, task.id));
      reportSyncError("save activity", syncActivityInsert(user.id, activityItem));
    }
    notify("Task deleted");
  }

  function updatePreferences(p: Partial<Preferences>) {
    setData((d) => {
      const nextPrefs = { ...d.preferences, ...p };
      if (user) reportSyncError("update profile", syncProfile(user.id, nextPrefs, d.categories));
      return { ...d, preferences: nextPrefs };
    });
  }

  function setMode(mode: TimerMode) {
    setTimerMode(mode);
    setRunning(false);
    setSeconds(timerDurations[mode]);
  }

  function resetTimer() {
    setRunning(false);
    setSeconds(timerDurations[timerMode]);
  }

  function addCategory(name: string) {
    const clean = name.trim();
    if (!clean || data.categories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      toast.error("Choose a unique category name");
      return false;
    }
    const nextCategories = [...data.categories, clean];
    setData((d) => ({ ...d, categories: nextCategories }));
    if (user) reportSyncError("save categories", syncProfile(user.id, data.preferences, nextCategories));
    notify("Category created");
    return true;
  }

  function renameCategory(name: string, next: string) {
    const cleanNext = next.trim();
    if (
      !cleanNext ||
      data.categories.some((c) => c !== name && c.toLowerCase() === cleanNext.toLowerCase())
    ) {
      toast.error("Choose a unique category name");
      return false;
    }
    const nextCategories = data.categories.map((c) => (c === name ? cleanNext : c));
    const affectedTasks = data.tasks
      .filter((t) => t.category === name)
      .map((t) => ({ ...t, category: cleanNext }));
    setData((d) => ({
      ...d,
      categories: nextCategories,
      tasks: d.tasks.map((t) => (t.category === name ? { ...t, category: cleanNext } : t)),
    }));
    if (user) {
      reportSyncError("save categories", syncProfile(user.id, data.preferences, nextCategories));
      reportSyncError("update task categories", syncTasksUpsert(user.id, affectedTasks));
    }
    notify("Category updated");
    return true;
  }

  function deleteCategory(name: string) {
    const nextCategories = data.categories.filter((c) => c !== name);
    const affectedTasks = data.tasks
      .filter((t) => t.category === name)
      .map((t) => ({ ...t, category: "Personal" }));
    setData((d) => ({
      ...d,
      categories: nextCategories,
      tasks: d.tasks.map((t) => (t.category === name ? { ...t, category: "Personal" } : t)),
    }));
    if (user) {
      reportSyncError("save categories", syncProfile(user.id, data.preferences, nextCategories));
      reportSyncError("update task categories", syncTasksUpsert(user.id, affectedTasks));
    }
    notify("Category deleted");
  }

  function clearData() {
    const nextPrefs = { ...defaultPreferences, theme: data.preferences.theme };
    const nextCategories = [...defaultCategories];
    setData({
      version: 1,
      tasks: [],
      categories: nextCategories,
      preferences: nextPrefs,
      activity: [],
    });
    if (user) reportSyncError("clear workspace", syncClearWorkspace(user.id, nextPrefs, nextCategories));
    setSearch("");
    resetTimer();
    setFocusTask(null);
    toast.success("Your workspace has been cleared");
  }

  return {
    ...data,
    ready,
    syncError,
    search,
    setSearch,
    formOpen,
    setFormOpen,
    editing,
    initialDate,
    openTask,
    saveTask,
    toggleTask,
    deleteTask,
    updatePreferences,
    addCategory,
    renameCategory,
    deleteCategory,
    clearData,
    focusTask,
    setFocusTask,
    timerMode,
    seconds,
    running,
    setRunning,
    setMode,
    resetTimer,
  };
}

type TaskFlowContext = ReturnType<typeof useTaskFlowState>;
const Context = createContext<TaskFlowContext | null>(null);

export function TaskFlowProvider({ children }: { children: ReactNode }) {
  const state = useTaskFlowState();
  return <Context.Provider value={state}>{children}</Context.Provider>;
}

export function useTaskFlow() {
  const value = useContext(Context);
  if (!value) throw new Error("TaskFlowProvider is missing");
  return value;
}
