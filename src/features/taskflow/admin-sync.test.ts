import { beforeEach, describe, expect, it, vi } from "vitest";
import { defaultCategories, defaultPreferences, type Task } from "./model";

const mockFrom = vi.fn();

vi.mock("@/lib/supabase", () => ({
  isSupabaseConfigured: true,
  supabase: {
    from: (...args: unknown[]) => mockFrom(...args),
  },
}));

import {
  adminClearAllActivities,
  adminDeleteActivity,
  adminDeleteTask,
  adminUpdateProfile,
  adminUpsertTask,
  fetchAdminDashboardData,
  submitContactMessageToSupabase,
} from "./admin-sync";

const sampleTask: Task = {
  id: "task-10",
  title: "Audit weekly tasks",
  description: "Created from Admin",
  category: "Work",
  priority: "High",
  startDate: "",
  dueDate: "2026-12-12",
  dueTime: "",
  status: "Active",
  subtasks: [],
  recurrence: "None",
  createdAt: "2026-12-12T08:00:00Z",
  completedAt: "",
};

describe("Admin Supabase sync", () => {
  beforeEach(() => {
    mockFrom.mockReset();
  });

  it("loads all project profiles, tasks, and activities gracefully even if contact_messages is absent", async () => {
    mockFrom.mockImplementation((table: string) => {
      if (table === "profiles") {
        return {
          select: () => ({
            order: async () => ({
              data: [
                {
                  id: "u1",
                  display_name: "Owner Admin",
                  role: "Owner",
                  theme: "dark",
                  daily_goal: 5,
                  sessions: 2,
                  categories: defaultCategories,
                  is_admin: true,
                  created_at: "2026-12-01T00:00:00Z",
                },
              ],
              error: null,
            }),
          }),
        };
      }
      if (table === "tasks") {
        return {
          select: () => ({
            order: async () => ({
              data: [
                {
                  id: "task-10",
                  user_id: "u1",
                  title: "Audit weekly tasks",
                  description: "Created from Admin",
                  category: "Work",
                  priority: "High",
                  start_date: "",
                  due_date: "2026-12-12",
                  due_time: "",
                  status: "Active",
                  subtasks: [],
                  recurrence: "None",
                  created_at: "2026-12-12T08:00:00Z",
                  completed_at: "",
                },
              ],
              error: null,
            }),
          }),
        };
      }
      if (table === "activity") {
        return {
          select: () => ({
            order: () => ({
              limit: async () => ({
                data: [
                  {
                    id: "act-1",
                    user_id: "u1",
                    title: "Audit weekly tasks",
                    action: "created",
                    at: "2026-12-12T08:00:00Z",
                  },
                ],
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === "contact_messages") {
        return {
          select: () => ({
            order: async () => ({
              data: null,
              error: { code: "42P01", message: 'relation "public.contact_messages" does not exist' },
            }),
          }),
        };
      }
      throw new Error(`Unexpected table: ${table}`);
    });

    const data = await fetchAdminDashboardData();
    expect(data.error).toBeNull();
    expect(data.contactTableAvailable).toBe(false);
    expect(data.profiles[0]?.isAdmin).toBe(true);
    expect(data.tasks[0]?.title).toBe("Audit weekly tasks");
    expect(data.activities[0]?.action).toBe("created");
  });

  it("supports creating/updating/deleting tasks, clearing activities, updating profiles, and saving contact messages", async () => {
    const upsertSpy = vi.fn().mockResolvedValue({ error: null });
    const updateEqSpy = vi.fn().mockResolvedValue({ error: null });
    const deleteFinalSpy = vi.fn().mockResolvedValue({ error: null });
    const insertSpy = vi.fn().mockResolvedValue({ error: null });

    mockFrom.mockImplementation(() => ({
      upsert: upsertSpy,
      insert: insertSpy,
      update: () => ({ eq: updateEqSpy }),
      delete: () => ({
        eq: () => ({ eq: deleteFinalSpy }),
        neq: deleteFinalSpy,
      }),
    }));

    expect(await adminUpsertTask("u1", sampleTask, "created")).toEqual({ error: null });
    expect(await adminDeleteTask("u1", "task-10")).toEqual({ error: null });
    expect(await adminDeleteActivity("u1", "act-1")).toEqual({ error: null });
    expect(await adminClearAllActivities()).toEqual({ error: null });
    expect(
      await adminUpdateProfile("u1", {
        dailyGoal: defaultPreferences.dailyGoal,
        isAdmin: true,
      }),
    ).toEqual({ error: null });

    expect(
      await submitContactMessageToSupabase({
        name: "Alex Morgan",
        email: "alex@example.com",
        topic: "General Inquiry",
        message: "Testing contact persistence",
      }),
    ).toEqual({ savedRemotely: true, error: null });

    expect(upsertSpy).toHaveBeenCalledTimes(2);
    expect(updateEqSpy).toHaveBeenCalledWith("id", "u1");
    expect(insertSpy).toHaveBeenCalledTimes(1);
  });
});
