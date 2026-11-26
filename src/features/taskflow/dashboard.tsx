import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { format, formatDistanceToNow } from "date-fns";
import {
  Plus,
  ArrowUpRight,
  ArrowRight,
  ListTodo,
  CheckCheck,
  Clock3,
  CircleAlert,
  Check,
  Pencil,
  Timer,
  Circle,
  CalendarDays,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTaskFlow } from "./store";
import { dateKey, filterTasks, isOverdue, safeDate } from "./model";
import { TaskRow, EmptyState, PriorityBadge } from "./task-ui";
import { ProductivityChart } from "./charts";
import { DailyGoal, PomodoroTimer } from "./productivity";
export function StatsOverview() {
  const app = useTaskFlow();
  const completed = app.tasks.filter((t) => t.status === "Completed").length;
  const stats = [
    {
      label: "Total tasks",
      value: app.tasks.length,
      icon: ListTodo,
      color: "text-info",
      note: "Across your workspace",
      to: "/tasks" as const,
    },
    {
      label: "Completed",
      value: completed,
      icon: CheckCheck,
      color: "text-primary",
      note: `${app.tasks.length ? Math.round((completed / app.tasks.length) * 100) : 0}% completion rate`,
      to: "/completed" as const,
    },
    {
      label: "Pending",
      value: app.tasks.length - completed,
      icon: Clock3,
      color: "text-warning",
      note: "Let’s keep the momentum",
      to: "/tasks" as const,
    },
    {
      label: "Overdue",
      value: app.tasks.filter((t) => isOverdue(t)).length,
      icon: CircleAlert,
      color: "text-destructive",
      note: "A little extra attention",
      to: "/tasks" as const,
    },
  ];
  return (
    <div className="stats-grid">
      {stats.map((s) => (
        <Button key={s.label} variant="ghost" asChild className="panel stat-card">
          <Link
            to={s.to}
            search={
              s.label === "Overdue"
                ? { view: "Overdue" }
                : s.label === "Pending"
                  ? { view: "Active" }
                  : {}
            }
            onClick={() => app.setSearch("")}
          >
            <div className="stat-top">
              <span>{s.label}</span>
              <span className={`stat-icon ${s.color}`}>
                <s.icon size={17} />
              </span>
            </div>
            <div className="stat-value">{s.value}</div>
            <div className="stat-note">
              <span className={s.color}>
                {s.label === "Completed" ? (
                  <ArrowUpRight size={12} />
                ) : (
                  <Circle size={6} fill="currentColor" />
                )}
              </span>
              {s.note}
            </div>
          </Link>
        </Button>
      ))}
    </div>
  );
}
export function Dashboard() {
  const app = useTaskFlow();
  const [week, setWeek] = useState("This week");
  const now = new Date();
  const today = filterTasks(app.tasks, { view: "Today", sort: "Due date" });
  const upcoming = filterTasks(app.tasks, { view: "Upcoming", sort: "Due date" }).slice(0, 3);
  const completed = app.tasks.filter((t) => t.status === "Completed").length;
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow mb-3">{format(now, "EEEE, MMMM d, yyyy")}</div>
          <h1>
            Good {now.getHours() < 12 ? "morning" : now.getHours() < 18 ? "afternoon" : "evening"},{" "}
            {app.preferences.name.split(" ")[0]} <span className="text-2xl">👋</span>
          </h1>
          <p>Let’s make today count. You’ve got this.</p>
        </div>
        <Button className="mt-8" onClick={() => app.openTask()}>
          <Plus />
          Create task
        </Button>
      </div>
      <StatsOverview />
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Productivity overview</h2>
              <p>A little progress adds up to big things.</p>
            </div>
            <select
              aria-label="Productivity period"
              className="w-auto text-[10px] py-2 px-3"
              value={week}
              onChange={(e) => setWeek(e.target.value)}
            >
              <option>This week</option>
              <option>Last week</option>
            </select>
          </div>
          <div className="flex gap-4 px-[22px] mt-5">
            <span className="legend">
              <span className="legend-dot" />
              Completed
            </span>
            <span className="legend">
              <span className="legend-dot pending" />
              Pending
            </span>
          </div>
          <div className="chart-wrap">
            <ProductivityChart offset={week === "Last week" ? -7 : 0} />
          </div>
          <div className="chart-footer">
            <span>
              Completion rate
              <strong className="text-primary">
                {app.tasks.length ? Math.round((completed / app.tasks.length) * 100) : 0}%
              </strong>
            </span>
            <span>
              Tasks completed<strong>{completed}</strong>
            </span>
            <span className="ml-auto hidden xl:inline-flex items-center gap-1 text-primary">
              <ArrowUpRight size={12} />
              Keep it going
            </span>
          </div>
        </section>
        <section className="panel">
          <DailyGoal />
        </section>
        <section className="panel">
          <div className="panel-header">
            <div className="flex items-center gap-2">
              <h2>Today’s tasks</h2>
              <span className="text-[10px] bg-secondary text-muted-foreground rounded px-1.5 py-0.5">
                {today.length}
              </span>
            </div>
            <Button variant="link" size="sm" asChild className="text-[10px] p-0">
              <Link to="/today">
                View all
                <ArrowRight size={12} />
              </Link>
            </Button>
          </div>
          <div className="px-[22px] mt-4">
            {today.length ? (
              today.slice(0, 5).map((t) => <TaskRow task={t} key={t.id} compact />)
            ) : (
              <EmptyState title="A clear day ahead" text="Add a task and make today your own." />
            )}
          </div>
          <div className="border-t mt-1 p-3">
            <Button
              variant="ghost"
              className="w-full text-muted-foreground text-xs"
              onClick={() => app.openTask(null, dateKey())}
            >
              <Plus size={13} />
              Add a task for today
            </Button>
          </div>
        </section>
        <section className="panel">
          <div className="panel-header">
            <h2>Upcoming deadlines</h2>
            <CalendarDays size={16} className="text-muted-foreground" />
          </div>
          <div className="px-[22px] pt-4">
            {upcoming.length ? (
              upcoming.map((t) => {
                const due = safeDate(t.dueDate) || now;
                return (
                  <div className="deadline-row" key={t.id}>
                    <div className="date-tile">
                      <span>{format(due, "MMM")}</span>
                      <strong>{format(due, "d")}</strong>
                    </div>
                    <div className="min-w-0 flex-1">
                      <Button
                        variant="ghost"
                        className="task-title text-[11px]"
                        onClick={() => app.openTask(t)}
                      >
                        {t.title}
                      </Button>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-[10px] text-muted-foreground">{t.category}</span>
                        <PriorityBadge priority={t.priority} />
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <EmptyState text="No upcoming deadlines." />
            )}
          </div>
          <div className="border-t p-3 mt-2">
            <Button variant="ghost" asChild className="w-full text-xs text-muted-foreground">
              <Link to="/calendar">
                Open calendar
                <ArrowRight size={12} />
              </Link>
            </Button>
          </div>
          <div className="mx-[22px] mt-4 mb-5">
            <p className="text-[10px] text-muted-foreground flex justify-between mb-3">
              <span>Your week at a glance</span>
              <span className="text-primary">{today.length} due today</span>
            </p>
            <div className="progress-track">
              <progress max={app.tasks.length || 1} value={completed} />
            </div>
            <p className="text-[10px] text-muted-foreground mt-3">
              One task at a time. You’re moving forward.
            </p>
          </div>
        </section>
        <section className="panel">
          <div className="panel-header">
            <h2>Recent activity</h2>
            <span className="text-[10px] text-muted-foreground">Your latest updates</span>
          </div>
          <div className="px-[22px] pb-1">
            {app.activity.length ? (
              app.activity.slice(0, 3).map((a) => (
                <div className="activity-item" key={a.id}>
                  <div className="activity-icon">
                    {a.action === "completed" ? (
                      <Check size={13} />
                    ) : a.action === "updated" ? (
                      <Pencil size={12} />
                    ) : (
                      <Plus size={13} />
                    )}
                  </div>
                  <p>
                    You {a.action} <span className="font-medium">“{a.title}”</span>
                  </p>
                  <time>
                    {formatDistanceToNow(safeDate(a.at) || now, { addSuffix: true }).replace(
                      "about ",
                      "",
                    )}
                  </time>
                </div>
              ))
            ) : (
              <EmptyState text="Your task updates will appear here." />
            )}
          </div>
        </section>
        <section className="panel">
          <div className="panel-header">
            <h2 className="flex items-center gap-2">
              <Timer size={16} className="text-primary" />
              Focus timer
            </h2>
            <span className="text-[10px] text-muted-foreground">Find your flow</span>
          </div>
          <div className="p-[22px]">
            <PomodoroTimer />
          </div>
        </section>
      </div>
    </>
  );
}
