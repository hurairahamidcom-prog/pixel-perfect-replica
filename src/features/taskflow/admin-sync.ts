import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { Task } from "./model";
import {
  fromTaskRow,
  toActivityRow,
  toTaskRow,
  type ActivityRow,
  type ProfileRow,
  type SyncResult,
  type TaskRow,
} from "./supabase-sync";

export type AdminProfile = {
  id: string;
  displayName: string;
  role: string;
  theme: "dark" | "light";
  dailyGoal: number;
  sessions: number;
  categories: string[];
  isAdmin: boolean;
  createdAt: string;
};

export type AdminTask = Task & {
  userId: string;
};

export type AdminActivity = {
  id: string;
  userId: string;
  title: string;
  action: string;
  at: string;
};

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  status: "New" | "Resolved";
  createdAt: string;
};

export type AdminDashboardData = {
  profiles: AdminProfile[];
  tasks: AdminTask[];
  activities: AdminActivity[];
  contactMessages: ContactMessage[];
  contactTableAvailable: boolean;
  error: string | null;
};

type ContactRow = {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  status: string;
  created_at: string;
};

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = error.code ?? "";
  const msg = error.message?.toLowerCase() ?? "";
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("could not find the table")
  );
}

export async function fetchAdminDashboardData(): Promise<AdminDashboardData> {
  if (!isSupabaseConfigured) {
    return {
      profiles: [],
      tasks: [],
      activities: [],
      contactMessages: [],
      contactTableAvailable: false,
      error: "Supabase is not configured. Check your .env.local keys.",
    };
  }

  const [profilesRes, tasksRes, activitiesRes, contactsRes] = await Promise.all([
    supabase.from("profiles").select("*").order("created_at", { ascending: false }),
    supabase.from("tasks").select("*").order("created_at", { ascending: false }),
    supabase.from("activity").select("*").order("at", { ascending: false }).limit(500),
    supabase.from("contact_messages").select("*").order("created_at", { ascending: false }),
  ]);

  const coreError = profilesRes.error || tasksRes.error || activitiesRes.error;
  if (coreError) {
    return {
      profiles: [],
      tasks: [],
      activities: [],
      contactMessages: [],
      contactTableAvailable: false,
      error: coreError.message,
    };
  }

  const profiles: AdminProfile[] = ((profilesRes.data ?? []) as ProfileRow[]).map((p) => ({
    id: p.id,
    displayName: p.display_name || "Unnamed user",
    role: p.role || "Member",
    theme: p.theme === "light" ? "light" : "dark",
    dailyGoal: p.daily_goal ?? 5,
    sessions: p.sessions ?? 0,
    categories: Array.isArray(p.categories) ? p.categories : [],
    isAdmin: Boolean(p.is_admin),
    createdAt: p.created_at ?? "",
  }));

  const tasks: AdminTask[] = ((tasksRes.data ?? []) as TaskRow[]).map((t) => ({
    ...fromTaskRow(t),
    userId: t.user_id,
  }));

  const activities: AdminActivity[] = ((activitiesRes.data ?? []) as ActivityRow[]).map((a) => ({
    id: a.id,
    userId: a.user_id,
    title: a.title,
    action: a.action,
    at: a.at,
  }));

  const contactTableAvailable = !isMissingTableError(contactsRes.error);
  const contactMessages: ContactMessage[] =
    contactTableAvailable && !contactsRes.error
      ? ((contactsRes.data ?? []) as ContactRow[]).map((c) => ({
          id: c.id,
          name: c.name,
          email: c.email,
          topic: c.topic,
          message: c.message,
          status: c.status === "Resolved" ? "Resolved" : "New",
          createdAt: c.created_at,
        }))
      : [];

  return {
    profiles,
    tasks,
    activities,
    contactMessages,
    contactTableAvailable,
    error: contactsRes.error && contactTableAvailable ? contactsRes.error.message : null,
  };
}

export async function adminUpsertTask(
  targetUserId: string,
  task: Task,
  actionLabel: "created" | "updated" | "completed" | "reopened",
): Promise<SyncResult> {
  if (!isSupabaseConfigured) return { error: "Supabase is not configured." };
  const activityItem = {
    id: crypto.randomUUID(),
    title: task.title,
    action: actionLabel,
    at: new Date().toISOString(),
  };
  const [taskRes, actRes] = await Promise.all([
    supabase.from("tasks").upsert(toTaskRow(targetUserId, task), { onConflict: "user_id,id" }),
    supabase
      .from("activity")
      .upsert(toActivityRow(targetUserId, activityItem), { onConflict: "user_id,id" }),
  ]);
  return { error: taskRes.error?.message ?? actRes.error?.message ?? null };
}

export async function adminDeleteTask(targetUserId: string, taskId: string): Promise<SyncResult> {
  if (!isSupabaseConfigured) return { error: "Supabase is not configured." };
  const { error } = await supabase
    .from("tasks")
    .delete()
    .eq("user_id", targetUserId)
    .eq("id", taskId);
  return { error: error?.message ?? null };
}

export async function adminDeleteActivity(
  targetUserId: string,
  activityId: string,
): Promise<SyncResult> {
  if (!isSupabaseConfigured) return { error: "Supabase is not configured." };
  const { error } = await supabase
    .from("activity")
    .delete()
    .eq("user_id", targetUserId)
    .eq("id", activityId);
  return { error: error?.message ?? null };
}

export async function adminClearAllActivities(): Promise<SyncResult> {
  if (!isSupabaseConfigured) return { error: "Supabase is not configured." };
  const { error } = await supabase.from("activity").delete().neq("id", "");
  return { error: error?.message ?? null };
}

export async function adminUpdateProfile(
  profileId: string,
  updates: { role?: string; dailyGoal?: number; isAdmin?: boolean },
): Promise<SyncResult> {
  if (!isSupabaseConfigured) return { error: "Supabase is not configured." };
  const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (updates.role !== undefined) payload["role"] = updates.role;
  if (updates.dailyGoal !== undefined) payload["daily_goal"] = updates.dailyGoal;
  if (updates.isAdmin !== undefined) payload["is_admin"] = updates.isAdmin;

  const { error } = await supabase.from("profiles").update(payload).eq("id", profileId);
  return { error: error?.message ?? null };
}

export async function adminUpdateContactStatus(
  id: string,
  status: "New" | "Resolved",
): Promise<SyncResult> {
  if (!isSupabaseConfigured) return { error: "Supabase is not configured." };
  const { error } = await supabase.from("contact_messages").update({ status }).eq("id", id);
  return { error: error?.message ?? null };
}

export async function adminDeleteContactMessage(id: string): Promise<SyncResult> {
  if (!isSupabaseConfigured) return { error: "Supabase is not configured." };
  const { error } = await supabase.from("contact_messages").delete().eq("id", id);
  return { error: error?.message ?? null };
}

export async function submitContactMessageToSupabase(input: {
  name: string;
  email: string;
  topic: string;
  message: string;
}): Promise<{ savedRemotely: boolean; error: string | null }> {
  if (!isSupabaseConfigured) return { savedRemotely: false, error: null };
  try {
    const { error } = await supabase.from("contact_messages").insert({
      id: crypto.randomUUID(),
      name: input.name.trim(),
      email: input.email.trim(),
      topic: input.topic.trim(),
      message: input.message.trim(),
      status: "New",
    });
    if (error) {
      if (isMissingTableError(error)) {
        return { savedRemotely: false, error: null };
      }
      return { savedRemotely: false, error: error.message };
    }
    return { savedRemotely: true, error: null };
  } catch {
    return { savedRemotely: false, error: null };
  }
}
