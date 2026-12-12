import { addDays, addMonths, addWeeks, format, isValid, parseISO, startOfWeek } from "date-fns";
export const priorities = ["Low", "Medium", "High", "Urgent"] as const;
export type Priority = (typeof priorities)[number];
export type Recurrence = "None" | "Daily" | "Weekly" | "Monthly";
export type Task = {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: Priority;
  startDate: string;
  dueDate: string;
  dueTime: string;
  status: "Active" | "Completed";
  subtasks: { id: string; title: string; done: boolean }[];
  recurrence: Recurrence;
  createdAt: string;
  completedAt: string;
};
export type Preferences = {
  name: string;
  theme: "dark" | "light";
  defaultPriority: Priority;
  weekStart: 0 | 1;
  notifications: boolean;
  dailyGoal: number;
  focusMinutes: number;
  shortMinutes: number;
  longMinutes: number;
  sessions: number;
  role: string;
};
export type Activity = { id: string; title: string; action: string; at: string };
export type AppData = {
  version: 1;
  tasks: Task[];
  categories: string[];
  preferences: Preferences;
  activity: Activity[];
};
export const defaultCategories = [
  "Personal",
  "Work",
  "Education",
  "Projects",
  "Shopping",
  "Health",
];
export const defaultPreferences: Preferences = {
  name: "Alex Morgan",
  theme: "dark",
  defaultPriority: "Medium",
  weekStart: 1,
  notifications: true,
  dailyGoal: 5,
  focusMinutes: 25,
  shortMinutes: 5,
  longMinutes: 15,
  sessions: 0,
  role: "Product designer",
};
export const STORAGE_KEY = "taskflow-data-v1";
export const NOTIFIED_STORAGE_KEY = "taskflow-notified-v1";
export function taskNotificationKey(task: Pick<Task, "id" | "dueDate" | "dueTime">) {
  return `${task.id}|${task.dueDate}|${task.dueTime}`;
}
export function findDueTasksForNotification(
  tasks: Task[],
  now = new Date(),
  notifiedKeys: ReadonlySet<string> = new Set(),
  windowMinutes = 5,
): Task[] {
  const nowMs = now.getTime();
  const maxDelayMs = windowMinutes * 60_000;
  return tasks.filter((task) => {
    if (task.status !== "Active" || !task.dueDate || !task.dueTime) return false;
    const key = taskNotificationKey(task);
    if (notifiedKeys.has(key)) return false;
    const scheduled = parseISO(`${task.dueDate}T${task.dueTime}`);
    if (!isValid(scheduled)) return false;
    const diffMs = nowMs - scheduled.getTime();
    return diffMs >= 0 && diffMs <= maxDelayMs;
  });
}
export function dateKey(date: Date = new Date()) {
  return format(date, "yyyy-MM-dd");
}
export function safeDate(value: string) {
  const date = parseISO(value);
  return isValid(date) ? date : null;
}
export function isOverdue(task: Task, now = new Date()) {
  return (
    task.status !== "Completed" &&
    Boolean(task.dueDate) &&
    (task.dueDate < dateKey(now) ||
      (task.dueDate === dateKey(now) &&
        Boolean(task.dueTime) &&
        task.dueTime < format(now, "HH:mm")))
  );
}
export function nextRecurringDate(date: string, recurrence: Recurrence) {
  const base = safeDate(date);
  if (!base) return "";
  return dateKey(
    recurrence === "Daily"
      ? addDays(base, 1)
      : recurrence === "Weekly"
        ? addWeeks(base, 1)
        : recurrence === "Monthly"
          ? addMonths(base, 1)
          : base,
  );
}
export function filterTasks(
  tasks: Task[],
  options: { view?: string; search?: string; category?: string; priority?: string; sort?: string },
  now = new Date(),
) {
  const today = dateKey(now);
  const query = (options.search || "").toLowerCase().trim();
  return tasks
    .filter(
      (t) =>
        (!query || `${t.title} ${t.description} ${t.category}`.toLowerCase().includes(query)) &&
        (!options.category ||
          options.category === "All categories" ||
          t.category === options.category) &&
        (!options.priority ||
          options.priority === "All priorities" ||
          t.priority === options.priority) &&
        (options.view === "Completed"
          ? t.status === "Completed"
          : options.view === "Active"
            ? t.status === "Active"
            : options.view === "Today"
              ? t.dueDate === today && t.status === "Active"
              : options.view === "Upcoming"
                ? t.dueDate > today && t.status === "Active"
                : options.view === "Overdue"
                  ? isOverdue(t, now)
                  : true),
    )
    .sort((a, b) =>
      options.sort === "Alphabetical"
        ? a.title.localeCompare(b.title)
        : options.sort === "Priority"
          ? priorities.indexOf(b.priority) - priorities.indexOf(a.priority)
          : options.sort === "Oldest first"
            ? a.createdAt.localeCompare(b.createdAt)
            : options.sort === "Due date"
              ? (a.dueDate || "9999").localeCompare(b.dueDate || "9999") ||
                a.dueTime.localeCompare(b.dueTime)
              : b.createdAt.localeCompare(a.createdAt),
    );
}
export function weeklyData(tasks: Task[], now = new Date(), weekStart: 0 | 1 = 1) {
  const start = startOfWeek(now, { weekStartsOn: weekStart });
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(start, i);
    const key = dateKey(day);
    return {
      name: format(day, "EEE"),
      completed: tasks.filter((t) => t.status === "Completed" && t.completedAt.slice(0, 10) === key)
        .length,
      pending: tasks.filter((t) => t.status === "Active" && t.dueDate === key).length,
    };
  });
}
export function monthlyData(tasks: Task[], now = new Date()) {
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return Array.from({ length: Math.ceil(end / 7) }, (_, i) => {
    const first = dateKey(new Date(now.getFullYear(), now.getMonth(), 1 + i * 7));
    const last = dateKey(new Date(now.getFullYear(), now.getMonth(), Math.min(end, (i + 1) * 7)));
    return {
      name: `Week ${i + 1}`,
      completed: tasks.filter(
        (t) =>
          t.status === "Completed" &&
          t.completedAt.slice(0, 10) >= first &&
          t.completedAt.slice(0, 10) <= last,
      ).length,
      pending: tasks.filter((t) => t.status === "Active" && t.dueDate >= first && t.dueDate <= last)
        .length,
    };
  });
}
export function validateTask(task: Task): string | null {
  if (!task.title.trim()) return "A task title is required";
  if (task.startDate && task.dueDate && task.startDate > task.dueDate)
    return "Due date must be on or after the start date";
  return null;
}
export function makeSeed(now = new Date()): AppData {
  const titles = [
    "Finalize homepage design",
    "Review Q4 marketing strategy",
    "Team standup meeting",
    "Read 20 pages of Atomic Habits",
    "Update project documentation",
    "Prepare client presentation",
    "Website usability testing",
    "Plan next week’s sprint",
    "Weekly grocery shopping",
    "Book annual health check",
    "Explore new design inspiration",
    "Complete React course module",
    "Send proposal to client",
    "Review design system components",
    "Morning workout",
    "Organize project files",
    "Update personal portfolio",
    "Research competitor products",
    "Write meeting notes",
    "Create dashboard wireframes",
    "Reply to client feedback",
    "Plan weekly meals",
    "Finish product brief",
    "Review monthly budget",
  ];
  const categories = [
    "Work",
    "Work",
    "Work",
    "Personal",
    "Projects",
    "Work",
    "Projects",
    "Work",
    "Shopping",
    "Health",
    "Personal",
    "Education",
  ];
  const tasks = titles.map((title, i): Task => {
    const completed = i >= 14;
    const offset = i < 5 ? 0 : i < 8 ? i - 4 : i < 11 ? -(i - 7) : i - 9;
    const due = addDays(now, offset);
    const completedDate = addDays(now, i < 17 ? 0 : -(i - 16) % 5);
    return {
      id: `seed-${i}`,
      title,
      description:
        [
          "Bring the final details together and share with the team.",
          "A little progress today makes a big difference tomorrow.",
          "Review notes, align on next steps, and wrap up any loose ends.",
        ][i % 3] || "",
      category: categories[i % categories.length] || "Work",
      priority: priorities[[2, 2, 1, 0, 1, 3, 2, 1, 0, 1, 0, 2, 2, 1][i % 14] || 0] || "Medium",
      startDate: "",
      dueDate: dateKey(due),
      dueTime: ["16:00", "17:00", "15:00", "20:00", "18:00"][i % 5] || "17:00",
      status: completed ? "Completed" : "Active",
      subtasks: [],
      recurrence: i === 3 ? "Daily" : "None",
      createdAt: addDays(now, -10 + (i % 6)).toISOString(),
      completedAt: completed ? `${dateKey(completedDate)}T10:00:00` : "",
    };
  });
  return {
    version: 1,
    tasks,
    categories: [...defaultCategories],
    preferences: { ...defaultPreferences },
    activity: [
      {
        id: "a1",
        title: "Morning workout",
        action: "completed",
        at: new Date(now.getTime() - 600000).toISOString(),
      },
      {
        id: "a2",
        title: "Finalize homepage design",
        action: "updated",
        at: new Date(now.getTime() - 2400000).toISOString(),
      },
      {
        id: "a3",
        title: "Prepare client presentation",
        action: "created",
        at: new Date(now.getTime() - 3600000).toISOString(),
      },
    ],
  };
}
export function parseStored(raw: string | null): AppData | null {
  if (!raw) return null;
  try {
    const d: unknown = JSON.parse(raw);
    if (
      !d ||
      typeof d !== "object" ||
      !("version" in d) ||
      d.version !== 1 ||
      !("tasks" in d) ||
      !Array.isArray(d.tasks) ||
      !("preferences" in d) ||
      !d.preferences ||
      typeof d.preferences !== "object"
    )
      return null;
    const obj = d as AppData;
    const tasks = obj.tasks
      .filter((t) => t && typeof t.id === "string" && typeof t.title === "string")
      .map((t) => ({
        ...t,
        description: typeof t.description === "string" ? t.description : "",
        category: typeof t.category === "string" ? t.category : "Personal",
        priority: priorities.includes(t.priority) ? t.priority : ("Medium" as Priority),
        status: t.status === "Completed" ? ("Completed" as const) : ("Active" as const),
        dueDate: typeof t.dueDate === "string" ? t.dueDate : "",
        dueTime: typeof t.dueTime === "string" ? t.dueTime : "",
        startDate: typeof t.startDate === "string" ? t.startDate : "",
        completedAt: typeof t.completedAt === "string" ? t.completedAt : "",
        createdAt: typeof t.createdAt === "string" ? t.createdAt : "",
        recurrence: ["None", "Daily", "Weekly", "Monthly"].includes(t.recurrence)
          ? t.recurrence
          : ("None" as Recurrence),
        subtasks: Array.isArray(t.subtasks)
          ? t.subtasks.filter((s) => s && typeof s.title === "string" && typeof s.id === "string")
          : [],
      }));
    const p = { ...defaultPreferences, ...obj.preferences };
    p.dailyGoal = Number.isFinite(p.dailyGoal) && p.dailyGoal > 0 ? p.dailyGoal : 5;
    p.theme = p.theme === "light" ? "light" : "dark";
    p.weekStart = p.weekStart === 0 ? 0 : 1;
    p.name = typeof p.name === "string" ? p.name : defaultPreferences.name;
    p.defaultPriority = priorities.includes(p.defaultPriority) ? p.defaultPriority : "Medium";
    return {
      version: 1,
      tasks,
      categories: Array.isArray(obj.categories)
        ? obj.categories.filter((c) => typeof c === "string")
        : [...defaultCategories],
      preferences: p,
      activity: Array.isArray(obj.activity)
        ? obj.activity.filter((a) => a && typeof a.title === "string" && typeof a.at === "string")
        : [],
    };
  } catch {
    return null;
  }
}
