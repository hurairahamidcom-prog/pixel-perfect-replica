import { describe, expect, it } from "vitest";
import {
  dateKey,
  defaultCategories,
  defaultPreferences,
  filterTasks,
  isOverdue,
  makeSeed,
  monthlyData,
  validateTask,
  nextRecurringDate,
  parseStored,
  priorities,
  weeklyData,
  type Task,
} from "./model";
import { timerDurations } from "./store";
const now = new Date("2026-11-26T12:00:00");
const base: Task = {
  id: "test",
  title: "Ship design",
  description: "Review the homepage",
  category: "Work",
  priority: "High",
  startDate: "",
  dueDate: "2026-11-26",
  dueTime: "15:00",
  status: "Active",
  subtasks: [],
  recurrence: "None",
  createdAt: "2026-11-25T10:00:00",
  completedAt: "",
};
describe("TaskFlow scheduling and organization", () => {
  it("supports Low, Medium, High and Urgent priorities", () =>
    expect(priorities).toEqual(["Low", "Medium", "High", "Urgent"]));
  it("includes all six requested default categories", () =>
    expect(defaultCategories).toEqual([
      "Personal",
      "Work",
      "Education",
      "Projects",
      "Shopping",
      "Health",
    ]));
  it("defaults to the dark theme", () => expect(defaultPreferences.theme).toBe("dark"));
  it("combines title search, active status, category and priority filters", () => {
    const tasks = [
      base,
      { ...base, id: "other", category: "Personal" },
      { ...base, id: "done", status: "Completed" as const },
      { ...base, id: "low", priority: "Low" as const },
    ];
    expect(
      filterTasks(
        tasks,
        { search: "ship", view: "Active", category: "Work", priority: "High" },
        now,
      ).map((t) => t.id),
    ).toEqual(["test"]);
  });
  it("searches descriptions", () =>
    expect(filterTasks([base], { search: "homepage" }, now)).toHaveLength(1));
  it("searches categories", () =>
    expect(filterTasks([base], { search: "work" }, now)).toHaveLength(1));
  it("shows only active tasks due today in Today", () =>
    expect(
      filterTasks(
        [
          base,
          { ...base, id: "tomorrow", dueDate: "2026-11-27" },
          { ...base, id: "done", status: "Completed" },
        ],
        { view: "Today" },
        now,
      ).map((t) => t.id),
    ).toEqual(["test"]));
  it("shows future active tasks in Upcoming", () =>
    expect(
      filterTasks(
        [base, { ...base, id: "tomorrow", dueDate: "2026-11-27" }],
        { view: "Upcoming" },
        now,
      ).map((t) => t.id),
    ).toEqual(["tomorrow"]));
  it("excludes completed tasks from overdue", () =>
    expect(isOverdue({ ...base, dueDate: "2026-11-20", status: "Completed" }, now)).toBe(false));
  it("marks passed due times overdue but not future due times", () => {
    expect(isOverdue({ ...base, dueTime: "10:00" }, now)).toBe(true);
    expect(isOverdue(base, now)).toBe(false);
  });
  it("sorts by priority with urgent first", () =>
    expect(
      filterTasks(
        [base, { ...base, id: "urgent", priority: "Urgent" }],
        { sort: "Priority" },
        now,
      )[0]?.id,
    ).toBe("urgent"));
  it("sorts due dates with undated tasks last", () =>
    expect(
      filterTasks([{ ...base, id: "none", dueDate: "" }, base], { sort: "Due date" }, now).map(
        (t) => t.id,
      ),
    ).toEqual(["test", "none"]));
  it("daily recurrence advances one day", () =>
    expect(nextRecurringDate("2026-11-26", "Daily")).toBe("2026-11-27"));
  it("weekly recurrence advances seven days", () =>
    expect(nextRecurringDate("2026-11-26", "Weekly")).toBe("2026-12-03"));
  it("monthly recurrence handles month-end dates", () =>
    expect(nextRecurringDate("2026-01-31", "Monthly")).toBe("2026-02-28"));
  it("weekly analytics counts actual completions on completed date", () => {
    const data = weeklyData(
      [{ ...base, status: "Completed", completedAt: "2026-11-26T10:00:00" }],
      now,
    );
    expect(data.find((d) => d.name === "Thu")?.completed).toBe(1);
    expect(data.reduce((n, d) => n + d.completed, 0)).toBe(1);
  });
  it("monthly analytics includes the last day of the month", () => {
    const data = monthlyData(
      [{ ...base, status: "Completed", completedAt: "2026-11-30T10:00:00" }],
      now,
    );
    expect(data.at(-1)?.completed).toBe(1);
    expect(data.reduce((n, d) => n + d.completed, 0)).toBe(1);
  });
  it("requires a nonempty task title", () =>
    expect(validateTask({ ...base, title: "  " })).toBe("A task title is required"));
  it("rejects due dates before the start date", () =>
    expect(validateTask({ ...base, startDate: "2026-11-27" })).toBe(
      "Due date must be on or after the start date",
    ));
  it("accepts a task with a valid title and date", () => expect(validateTask(base)).toBeNull());
  it("respects Sunday week start", () => expect(weeklyData([], now, 0)[0]?.name).toBe("Sun"));
});
describe("Browser storage safety", () => {
  it("preserves task and preference data in a storage round trip", () => {
    const data = makeSeed(now);
    expect(parseStored(JSON.stringify(data))).toEqual(data);
  });
  it("preserves an intentionally empty task list", () => {
    const data = makeSeed(now);
    data.tasks = [];
    expect(parseStored(JSON.stringify(data))?.tasks).toEqual([]);
  });
  it("handles invalid saved data safely", () => {
    expect(parseStored("{broken")).toBeNull();
    expect(parseStored("null")).toBeNull();
    expect(parseStored("{}")).toBeNull();
  });
  it("normalizes missing task fields", () => {
    const data = makeSeed(now);
    const parsed = parseStored(
      JSON.stringify({ ...data, tasks: [{ id: "minimal", title: "Saved task" }] }),
    );
    expect(parsed?.tasks[0]?.description).toBe("");
    expect(parsed?.tasks[0]?.subtasks).toEqual([]);
  });
  it("does not accept a zero daily goal", () => {
    const data = makeSeed(now);
    data.preferences.dailyGoal = 0;
    expect(parseStored(JSON.stringify(data))?.preferences.dailyGoal).toBe(5);
  });
});
describe("Pomodoro sessions", () => {
  it("focus sessions are 25 minutes", () => expect(timerDurations.Focus).toBe(25 * 60));
  it("short breaks are 5 minutes", () => expect(timerDurations["Short break"]).toBe(5 * 60));
  it("long breaks are 15 minutes", () => expect(timerDurations["Long break"]).toBe(15 * 60));
});
