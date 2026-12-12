import { describe, expect, it } from "vitest";
import { findDueTasksForNotification, taskNotificationKey, type Task } from "./model";
import {
  sanitizeAlphabetInput,
  validateAlphabetName,
  validateCategoryName,
  validateConfirmPassword,
  validateContactMessage,
  validateDailyGoal,
  validateEmail,
  validatePassword,
  validateTaskFields,
} from "./validation";

const baseTask: Task = {
  id: "t1",
  title: "Morning standup",
  description: "",
  category: "Work",
  priority: "Medium",
  startDate: "",
  dueDate: "2026-12-03",
  dueTime: "09:30",
  status: "Active",
  subtasks: [],
  recurrence: "None",
  createdAt: "2026-12-03T08:00:00Z",
  completedAt: "",
};

describe("Separate field validation helpers", () => {
  it("allows only alphabets and spaces for names", () => {
    expect(validateAlphabetName("Alex Morgan", "Display name")).toBeUndefined();
    expect(validateAlphabetName("Sara", "Full name")).toBeUndefined();
    expect(validateAlphabetName("", "Display name")).toBe("Enter your display name.");
    expect(validateAlphabetName("Alex123", "Display name")).toBe(
      "Display name can only contain alphabets (A-Z, a-z).",
    );
    expect(validateAlphabetName("Alex_Morgan!", "Full name")).toBe(
      "Full name can only contain alphabets (A-Z, a-z).",
    );
    expect(validateAlphabetName("A", "Display name")).toBe(
      "Display name must be at least 2 characters.",
    );

    expect(sanitizeAlphabetInput("Alex123!@# Morgan")).toEqual({
      sanitized: "Alex Morgan",
      hadBlockedChars: true,
    });
    expect(sanitizeAlphabetInput("Sara Khan")).toEqual({
      sanitized: "Sara Khan",
      hadBlockedChars: false,
    });
  });

  it("validates email, password, confirmation, and contact message separately", () => {
    expect(validateEmail("")).toBe("Enter your email address.");
    expect(validateEmail("not-an-email")).toContain("valid email");
    expect(validateEmail("alex@example.com")).toBeUndefined();

    expect(validatePassword("")).toBe("Enter your password.");
    expect(validatePassword("short")).toContain("at least 8 characters");
    expect(validatePassword("strongpass1")).toBeUndefined();

    expect(validateConfirmPassword("strongpass1", "")).toBe("Please confirm your password.");
    expect(validateConfirmPassword("strongpass1", "different")).toBe("The passwords do not match.");
    expect(validateConfirmPassword("strongpass1", "strongpass1")).toBeUndefined();

    expect(validateContactMessage("")).toBe("Please enter your message.");
    expect(validateContactMessage("hi")).toContain("at least 10 characters");
    expect(validateContactMessage("Hello, I need help with my tasks.")).toBeUndefined();
  });

  it("validates task fields, daily goal, and categories separately", () => {
    const invalidTask: Task = {
      ...baseTask,
      title: "",
      startDate: "2026-12-05",
      dueDate: "2026-12-03",
    };
    expect(validateTaskFields(invalidTask)).toEqual({
      title: "A task title is required.",
      dueDate: "Due date must be on or after the start date.",
    });

    expect(validateTaskFields({ ...baseTask, dueDate: "", dueTime: "10:00" }).dueTime).toBe(
      "Select a due date for this reminder time.",
    );

    expect(validateDailyGoal(0)).toBe("Daily goal must be a whole number between 1 and 100.");
    expect(validateDailyGoal(10)).toBeUndefined();

    expect(validateCategoryName("", ["Work"])).toBe("Enter a category name.");
    expect(validateCategoryName("work", ["Work"])).toBe("Choose a unique category name.");
    expect(validateCategoryName("Fitness", ["Work"])).toBeUndefined();
  });
});

describe("Scheduled task notifications", () => {
  it("triggers notification when scheduled time arrives and skips duplicates/completed/old tasks", () => {
    const dueNow = new Date("2026-12-03T09:30:10");
    const completedTask: Task = { ...baseTask, id: "t2", status: "Completed" };
    const futureTask: Task = { ...baseTask, id: "t3", dueTime: "10:00" };
    const oldTask: Task = { ...baseTask, id: "t4", dueTime: "08:00" };

    const due = findDueTasksForNotification(
      [baseTask, completedTask, futureTask, oldTask],
      dueNow,
      new Set(),
    );
    expect(due.map((t) => t.id)).toEqual(["t1"]);

    const notified = new Set([taskNotificationKey(baseTask)]);
    expect(findDueTasksForNotification([baseTask], dueNow, notified)).toEqual([]);

    // Editing the dueTime creates a new key so the updated time can notify again
    const rescheduled: Task = { ...baseTask, dueTime: "09:32" };
    expect(
      findDueTasksForNotification([rescheduled], new Date("2026-12-03T09:32:05"), notified).map(
        (t) => t.id,
      ),
    ).toEqual(["t1"]);
  });
});
