import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  defaultPreferences,
  makeSeed,
  nextRecurringDate,
  parseStored,
  STORAGE_KEY,
  type AppData,
  type Preferences,
  type Task,
} from "./model";
export type TimerMode = "Focus" | "Short break" | "Long break";
export const timerDurations = { Focus: 25 * 60, "Short break": 5 * 60, "Long break": 15 * 60 };
function useTaskFlowState() {
  const [data, setData] = useState<AppData>(() => ({
    version: 1,
    tasks: [],
    categories: [],
    preferences: { ...defaultPreferences },
    activity: [],
  }));
  const [ready, setReady] = useState(false);
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [initialDate, setInitialDate] = useState("");
  const [focusTask, setFocusTask] = useState<string | null>(null);
  const [timerMode, setTimerMode] = useState<TimerMode>("Focus");
  const [seconds, setSeconds] = useState(timerDurations.Focus);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const stored = parseStored(raw);
      setData(stored || makeSeed());
      if (raw && !stored)
        toast.error("Saved data could not be read. A fresh workspace has been opened.");
    } catch {
      setData(makeSeed());
      toast.error("Browser storage is unavailable. Changes may not be saved.");
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    document.documentElement.classList.toggle("light", data.preferences.theme === "light");
    document.documentElement.classList.toggle("dark", data.preferences.theme === "dark");
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      toast.error("Unable to save. Your browser storage may be full.");
    }
  }, [data, ready]);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [running]);
  useEffect(() => {
    if (seconds !== 0 || !running) return;
    setRunning(false);
    if (timerMode === "Focus")
      setData((d) => ({
        ...d,
        preferences: { ...d.preferences, sessions: d.preferences.sessions + 1 },
      }));
    toast.success(
      timerMode === "Focus"
        ? "Focus session complete. Time for a break!"
        : "Break complete. Ready for your next session?",
    );
  }, [seconds, running, timerMode]);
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
    setData((d) => ({
      ...d,
      tasks: existing ? d.tasks.map((t) => (t.id === task.id ? task : t)) : [task, ...d.tasks],
      activity: [
        {
          id: crypto.randomUUID(),
          title: task.title,
          action: existing ? "updated" : "created",
          at,
        },
        ...d.activity,
      ].slice(0, 100),
    }));
    setFormOpen(false);
    notify(existing ? "Task updated" : "Task created");
  }
  function toggleTask(task: Task) {
    const completed = task.status !== "Completed";
    const at = new Date().toISOString();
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
    setData((d) => ({
      ...d,
      tasks: [
        ...(next ? [next] : []),
        ...d.tasks.map((t) =>
          t.id === task.id
            ? {
                ...t,
                status: completed ? ("Completed" as const) : ("Active" as const),
                completedAt: completed ? at : "",
              }
            : t,
        ),
      ],
      activity: [
        {
          id: crypto.randomUUID(),
          title: task.title,
          action: completed ? "completed" : "reopened",
          at,
        },
        ...d.activity,
      ].slice(0, 100),
    }));
    notify(
      completed
        ? next
          ? "Task completed. Next occurrence scheduled."
          : "Task completed. Nice work!"
        : "Task reopened",
    );
  }
  function deleteTask(task: Task) {
    setData((d) => ({
      ...d,
      tasks: d.tasks.filter((t) => t.id !== task.id),
      activity: [
        {
          id: crypto.randomUUID(),
          title: task.title,
          action: "deleted",
          at: new Date().toISOString(),
        },
        ...d.activity,
      ].slice(0, 100),
    }));
    notify("Task deleted");
  }
  function updatePreferences(p: Partial<Preferences>) {
    setData((d) => ({ ...d, preferences: { ...d.preferences, ...p } }));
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
    setData((d) => ({ ...d, categories: [...d.categories, clean] }));
    notify("Category created");
    return true;
  }
  function renameCategory(name: string, next: string) {
    if (
      !next.trim() ||
      data.categories.some((c) => c !== name && c.toLowerCase() === next.trim().toLowerCase())
    ) {
      toast.error("Choose a unique category name");
      return false;
    }
    setData((d) => ({
      ...d,
      categories: d.categories.map((c) => (c === name ? next.trim() : c)),
      tasks: d.tasks.map((t) => (t.category === name ? { ...t, category: next.trim() } : t)),
    }));
    notify("Category updated");
    return true;
  }
  function deleteCategory(name: string) {
    setData((d) => ({
      ...d,
      categories: d.categories.filter((c) => c !== name),
      tasks: d.tasks.map((t) => (t.category === name ? { ...t, category: "Personal" } : t)),
    }));
    notify("Category deleted");
  }
  function clearData() {
    setData((d) => ({
      version: 1,
      tasks: [],
      categories: ["Personal", "Work", "Education", "Projects", "Shopping", "Health"],
      preferences: { ...defaultPreferences, theme: d.preferences.theme },
      activity: [],
    }));
    setSearch("");
    resetTimer();
    setFocusTask(null);
    toast.success("Your workspace has been cleared");
  }
  return {
    ...data,
    ready,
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
