import type { User } from "@supabase/supabase-js";
import {
  getUserDisplayName,
  isConfiguredAdminEmail,
  isSupabaseConfigured,
  supabase,
} from "@/lib/supabase";
import {
  defaultCategories,
  defaultPreferences,
  makeSeed,
  priorities,
  type Activity,
  type AppData,
  type Preferences,
  type Priority,
  type Recurrence,
  type Task,
} from "./model";

export type ProfileRow = {
  id: string;
  display_name: string;
  role: string;
  theme: string;
  default_priority: string;
  week_start: number;
  notifications: boolean;
  daily_goal: number;
  focus_minutes: number;
  short_minutes: number;
  long_minutes: number;
  sessions: number;
  categories: string[];
  is_admin?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type TaskRow = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  start_date: string;
  due_date: string;
  due_time: string;
  status: string;
  subtasks: { id: string; title: string; done: boolean }[] | null;
  recurrence: string;
  created_at: string;
  completed_at: string;
};

export type ActivityRow = {
  id: string;
  user_id: string;
  title: string;
  action: string;
  at: string;
};

export type SyncResult = {
  error: string | null;
};

export type LoadWorkspaceResult = {
  data: AppData | null;
  isAdmin: boolean;
  schemaMissing: boolean;
  permissionDenied: boolean;
  error: string | null;
};

export function toProfileRow(userId: string, prefs: Preferences, categories: string[]): ProfileRow {
  return {
    id: userId,
    display_name: prefs.name,
    role: prefs.role,
    theme: prefs.theme,
    default_priority: prefs.defaultPriority,
    week_start: prefs.weekStart,
    notifications: prefs.notifications,
    daily_goal: prefs.dailyGoal,
    focus_minutes: prefs.focusMinutes,
    short_minutes: prefs.shortMinutes,
    long_minutes: prefs.longMinutes,
    sessions: prefs.sessions,
    categories,
  };
}

export function fromProfileRow(row: ProfileRow): { preferences: Preferences; categories: string[] } {
  return {
    preferences: {
      name: row.display_name || defaultPreferences.name,
      role: row.role || defaultPreferences.role,
      theme: row.theme === "light" ? "light" : "dark",
      defaultPriority: priorities.includes(row.default_priority as Priority)
        ? (row.default_priority as Priority)
        : defaultPreferences.defaultPriority,
      weekStart: row.week_start === 0 ? 0 : 1,
      notifications: Boolean(row.notifications),
      dailyGoal: Number.isFinite(row.daily_goal) && row.daily_goal > 0 ? row.daily_goal : 5,
      focusMinutes: Number.isFinite(row.focus_minutes) ? row.focus_minutes : 25,
      shortMinutes: Number.isFinite(row.short_minutes) ? row.short_minutes : 5,
      longMinutes: Number.isFinite(row.long_minutes) ? row.long_minutes : 15,
      sessions: Number.isFinite(row.sessions) ? row.sessions : 0,
    },
    categories:
      Array.isArray(row.categories) && row.categories.length
        ? row.categories
        : [...defaultCategories],
  };
}

export function toTaskRow(userId: string, task: Task): TaskRow {
  return {
    id: task.id,
    user_id: userId,
    title: task.title,
    description: task.description,
    category: task.category,
    priority: task.priority,
    start_date: task.startDate,
    due_date: task.dueDate,
    due_time: task.dueTime,
    status: task.status,
    subtasks: task.subtasks,
    recurrence: task.recurrence,
    created_at: task.createdAt,
    completed_at: task.completedAt,
  };
}

export function fromTaskRow(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? "",
    category: row.category ?? "Personal",
    priority: priorities.includes(row.priority as Priority)
      ? (row.priority as Priority)
      : "Medium",
    startDate: row.start_date ?? "",
    dueDate: row.due_date ?? "",
    dueTime: row.due_time ?? "",
    status: row.status === "Completed" ? "Completed" : "Active",
    subtasks: Array.isArray(row.subtasks) ? row.subtasks : [],
    recurrence: ["None", "Daily", "Weekly", "Monthly"].includes(row.recurrence)
      ? (row.recurrence as Recurrence)
      : "None",
    createdAt: row.created_at ?? "",
    completedAt: row.completed_at ?? "",
  };
}

export function toActivityRow(userId: string, item: Activity): ActivityRow {
  return {
    id: item.id,
    user_id: userId,
    title: item.title,
    action: item.action,
    at: item.at,
  };
}

function classifySupabaseError(error: { code?: string; message?: string }) {
  const code = error.code ?? "";
  const msg = error.message?.toLowerCase() ?? "";
  const schemaMissing =
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("could not find the table");
  const permissionDenied =
    code === "42501" ||
    msg.includes("permission denied") ||
    msg.includes("row-level security");
  return { schemaMissing, permissionDenied };
}

export async function loadRemoteWorkspace(user: User): Promise<LoadWorkspaceResult> {
  const emailAdmin = isConfiguredAdminEmail(user.email);
  if (!isSupabaseConfigured) {
    return {
      data: null,
      isAdmin: emailAdmin,
      schemaMissing: false,
      permissionDenied: false,
      error: null,
    };
  }

  const [profileRes, tasksRes, activityRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("tasks")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("activity")
      .select("*")
      .eq("user_id", user.id)
      .order("at", { ascending: false })
      .limit(100),
  ]);

  const firstError = profileRes.error || tasksRes.error || activityRes.error;
  if (firstError) {
    const { schemaMissing, permissionDenied } = classifySupabaseError(firstError);
    return {
      data: null,
      isAdmin: emailAdmin,
      schemaMissing,
      permissionDenied,
      error: firstError.message,
    };
  }

  const metaName = getUserDisplayName(user);

  if (!profileRes.data) {
    const seed = makeSeed();
    const seededPreferences: Preferences = {
      ...seed.preferences,
      name: metaName || seed.preferences.name,
    };
    const [pUpsert, tUpsert, aUpsert] = await Promise.all([
      supabase
        .from("profiles")
        .upsert(toProfileRow(user.id, seededPreferences, seed.categories), { onConflict: "id" }),
      supabase.from("tasks").upsert(
        seed.tasks.map((t) => toTaskRow(user.id, t)),
        { onConflict: "user_id,id" },
      ),
      supabase.from("activity").upsert(
        seed.activity.map((a) => toActivityRow(user.id, a)),
        { onConflict: "user_id,id" },
      ),
    ]);

    const seedError = pUpsert.error || tUpsert.error || aUpsert.error;
    if (seedError) {
      const { schemaMissing, permissionDenied } = classifySupabaseError(seedError);
      return {
        data: { ...seed, preferences: seededPreferences },
        isAdmin: emailAdmin,
        schemaMissing,
        permissionDenied,
        error: seedError.message,
      };
    }

    return {
      data: { ...seed, preferences: seededPreferences },
      isAdmin: emailAdmin,
      schemaMissing: false,
      permissionDenied: false,
      error: null,
    };
  }

  const rawProfile = profileRes.data as ProfileRow;
  const profile = fromProfileRow(rawProfile);
  const tasks = ((tasksRes.data ?? []) as TaskRow[]).map(fromTaskRow);
  const activity = ((activityRes.data ?? []) as ActivityRow[]).map((a) => ({
    id: a.id,
    title: a.title,
    action: a.action,
    at: a.at,
  }));

  if (metaName && profile.preferences.name === defaultPreferences.name) {
    profile.preferences.name = metaName;
  }

  return {
    data: {
      version: 1,
      tasks,
      categories: profile.categories,
      preferences: profile.preferences,
      activity,
    },
    isAdmin: Boolean(rawProfile.is_admin) || emailAdmin,
    schemaMissing: false,
    permissionDenied: false,
    error: null,
  };
}

export async function syncProfile(
  userId: string,
  preferences: Preferences,
  categories: string[],
): Promise<SyncResult> {
  if (!isSupabaseConfigured) return { error: null };
  const { error } = await supabase
    .from("profiles")
    .upsert(toProfileRow(userId, preferences, categories), { onConflict: "id" });
  return { error: error?.message ?? null };
}

export async function syncTasksUpsert(userId: string, tasks: Task[]): Promise<SyncResult> {
  if (!isSupabaseConfigured || tasks.length === 0) return { error: null };
  const { error } = await supabase.from("tasks").upsert(
    tasks.map((t) => toTaskRow(userId, t)),
    { onConflict: "user_id,id" },
  );
  return { error: error?.message ?? null };
}

export async function syncTaskDelete(userId: string, taskId: string): Promise<SyncResult> {
  if (!isSupabaseConfigured) return { error: null };
  const { error } = await supabase.from("tasks").delete().eq("user_id", userId).eq("id", taskId);
  return { error: error?.message ?? null };
}

export async function syncActivityInsert(userId: string, item: Activity): Promise<SyncResult> {
  if (!isSupabaseConfigured) return { error: null };
  const { error } = await supabase
    .from("activity")
    .upsert(toActivityRow(userId, item), { onConflict: "user_id,id" });
  return { error: error?.message ?? null };
}

export async function syncClearWorkspace(
  userId: string,
  preferences: Preferences,
  categories: string[],
): Promise<SyncResult> {
  if (!isSupabaseConfigured) return { error: null };
  const [tasksDel, activityDel, profileRes] = await Promise.all([
    supabase.from("tasks").delete().eq("user_id", userId),
    supabase.from("activity").delete().eq("user_id", userId),
    syncProfile(userId, preferences, categories),
  ]);
  const errorMessage = tasksDel.error?.message ?? activityDel.error?.message ?? profileRes.error;
  return { error: errorMessage ?? null };
}
