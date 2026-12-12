import { beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "@supabase/supabase-js";
import { defaultCategories, defaultPreferences, type Task } from "./model";

const mockFrom = vi.fn();

vi.mock("@/lib/supabase", () => ({
  isSupabaseConfigured: true,
  isConfiguredAdminEmail: () => false,
  getUserDisplayName: (user: User | null | undefined) => {
    const raw = user?.user_metadata?.["display_name"];
    return typeof raw === "string" ? raw.trim() : "";
  },
  supabase: {
    from: (...args: unknown[]) => mockFrom(...args),
  },
}));

import {
  fromProfileRow,
  fromTaskRow,
  loadRemoteWorkspace,
  syncActivityInsert,
  syncClearWorkspace,
  syncProfile,
  syncTaskDelete,
  syncTasksUpsert,
  toProfileRow,
  toTaskRow,
} from "./supabase-sync";

const mockUser = {
  id: "user-123",
  email: "daily@example.com",
  user_metadata: { display_name: "Sam Taylor" },
} as unknown as User;

const sampleTask: Task = {
  id: "task-1",
  title: "Review daily plan",
  description: "Check top 3 goals",
  category: "Work",
  priority: "High",
  startDate: "2026-12-01",
  dueDate: "2026-12-01",
  dueTime: "09:00",
  status: "Active",
  subtasks: [{ id: "sub-1", title: "Step 1", done: false }],
  recurrence: "None",
  createdAt: "2026-12-01T08:00:00Z",
  completedAt: "",
};

describe("Supabase sync helpers", () => {
  beforeEach(() => {
    mockFrom.mockReset();
  });

  it("maps profile and task rows cleanly between frontend and Supabase schemas", () => {
    const profileRow = toProfileRow("user-123", defaultPreferences, defaultCategories);
    const parsedProfile = fromProfileRow(profileRow);
    expect(parsedProfile.preferences).toEqual(defaultPreferences);
    expect(parsedProfile.categories).toEqual(defaultCategories);

    const taskRow = toTaskRow("user-123", sampleTask);
    expect(taskRow.user_id).toBe("user-123");
    expect(fromTaskRow(taskRow)).toEqual(sampleTask);
  });

  it("loads existing profile, tasks, and activity for the authenticated user", async () => {
    const profileRow = toProfileRow(
      "user-123",
      { ...defaultPreferences, name: "Sam Taylor" },
      ["Work", "Personal"],
    );
    const taskRow = toTaskRow("user-123", sampleTask);

    mockFrom.mockImplementation((table: string) => {
      if (table === "profiles") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: profileRow, error: null }),
            }),
          }),
        };
      }
      if (table === "tasks") {
        return {
          select: () => ({
            eq: () => ({
              order: async () => ({ data: [taskRow], error: null }),
            }),
          }),
        };
      }
      if (table === "activity") {
        return {
          select: () => ({
            eq: () => ({
              order: () => ({
                limit: async () => ({
                  data: [{ id: "act-1", user_id: "user-123", title: "Review daily plan", action: "created", at: "2026-12-01T08:00:00Z" }],
                  error: null,
                }),
              }),
            }),
          }),
        };
      }
      throw new Error(`Unexpected table: ${table}`);
    });

    const result = await loadRemoteWorkspace(mockUser);
    expect(result.error).toBeNull();
    expect(result.schemaMissing).toBe(false);
    expect(result.permissionDenied).toBe(false);
    expect(result.data?.preferences.name).toBe("Sam Taylor");
    expect(result.data?.categories).toEqual(["Work", "Personal"]);
    expect(result.data?.tasks).toEqual([sampleTask]);
    expect(result.data?.activity).toHaveLength(1);
  });

  it("reports RLS permission errors clearly instead of silently dropping them", async () => {
    mockFrom.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: null,
            error: { code: "42501", message: "permission denied for table profiles" },
          }),
          order: () => ({
            limit: async () => ({ data: null, error: null }),
          }),
        }),
      }),
    }));

    const result = await loadRemoteWorkspace(mockUser);
    expect(result.data).toBeNull();
    expect(result.permissionDenied).toBe(true);
    expect(result.schemaMissing).toBe(false);
    expect(result.error).toContain("permission denied");
  });

  it("creates, updates, deletes tasks, updates profiles, and clears workspace", async () => {
    const upsertSpy = vi.fn().mockResolvedValue({ error: null });
    const deleteEq2Spy = vi.fn().mockResolvedValue({ error: null });
    const deleteEq1Spy = vi.fn(() => ({
      eq: deleteEq2Spy,
      then: (cb: (res: { error: null }) => unknown) => Promise.resolve(cb({ error: null })),
    }));

    mockFrom.mockImplementation(() => ({
      upsert: upsertSpy,
      delete: () => ({ eq: deleteEq1Spy }),
    }));

    expect(await syncTasksUpsert("user-123", [sampleTask])).toEqual({ error: null });
    expect(await syncTaskDelete("user-123", "task-1")).toEqual({ error: null });
    expect(await syncProfile("user-123", defaultPreferences, defaultCategories)).toEqual({
      error: null,
    });
    expect(
      await syncActivityInsert("user-123", {
        id: "act-1",
        title: "Review daily plan",
        action: "created",
        at: "2026-12-01T08:00:00Z",
      }),
    ).toEqual({ error: null });
    expect(await syncClearWorkspace("user-123", defaultPreferences, defaultCategories)).toEqual({
      error: null,
    });

    expect(upsertSpy).toHaveBeenCalled();
    expect(deleteEq2Spy).toHaveBeenCalledWith("id", "task-1");
  });

  it("returns error messages when task mutations fail", async () => {
    mockFrom.mockImplementation(() => ({
      upsert: vi.fn().mockResolvedValue({
        error: { message: "new row violates row-level security policy" },
      }),
      delete: () => ({
        eq: () => ({
          eq: vi.fn().mockResolvedValue({ error: { message: "delete blocked by RLS" } }),
        }),
      }),
    }));

    expect(await syncTasksUpsert("user-123", [sampleTask])).toEqual({
      error: "new row violates row-level security policy",
    });
    expect(await syncTaskDelete("user-123", "task-1")).toEqual({
      error: "delete blocked by RLS",
    });
  });
});
