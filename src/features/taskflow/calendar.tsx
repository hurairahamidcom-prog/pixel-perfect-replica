import { useState } from "react";
import {
  addDays,
  addMonths,
  addWeeks,
  format,
  startOfMonth,
  startOfWeek,
  isSameMonth,
} from "date-fns";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTaskFlow } from "./store";
import { dateKey } from "./model";
import { TaskRow, EmptyState } from "./task-ui";
export function CalendarPage() {
  const app = useTaskFlow();
  const [date, setDate] = useState(() => new Date());
  const [view, setView] = useState("Month");
  const start =
    view === "Month"
      ? startOfWeek(startOfMonth(date), { weekStartsOn: app.preferences.weekStart })
      : view === "Week"
        ? startOfWeek(date, { weekStartsOn: app.preferences.weekStart })
        : date;
  const days = Array.from({ length: view === "Month" ? 42 : view === "Week" ? 7 : 1 }, (_, i) =>
    addDays(start, i),
  );
  function move(direction: number) {
    setDate((d) =>
      view === "Month"
        ? addMonths(d, direction)
        : view === "Week"
          ? addWeeks(d, direction)
          : addDays(d, direction),
    );
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow mb-3">Make time for what matters</div>
          <h1>Calendar</h1>
          <p>Your plans, with a little room to breathe.</p>
        </div>
        <Button onClick={() => app.openTask(null, dateKey(date))}>
          <Plus />
          Schedule task
        </Button>
      </div>
      <section className="panel">
        <div className="panel-header calendar-toolbar pb-5">
          <div className="flex items-center gap-3">
            <h2 className="min-w-40">
              {format(date, view === "Day" ? "MMMM d, yyyy" : "MMMM yyyy")}
            </h2>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Previous period"
              onClick={() => move(-1)}
            >
              <ChevronLeft />
            </Button>
            <Button variant="ghost" size="icon" aria-label="Next period" onClick={() => move(1)}>
              <ChevronRight />
            </Button>
            <Button variant="outline" size="sm" onClick={() => setDate(new Date())}>
              Today
            </Button>
          </div>
          <div className="timer-mode">
            {["Month", "Week", "Day"].map((v) => (
              <Button
                key={v}
                size="sm"
                variant="ghost"
                data-active={v === view}
                onClick={() => setView(v)}
              >
                {v}
              </Button>
            ))}
          </div>
        </div>
        {view === "Day" ? (
          <div className="task-list-body">
            {app.tasks.filter((t) => t.dueDate === dateKey(date)).length ? (
              app.tasks
                .filter((t) => t.dueDate === dateKey(date))
                .map((t) => <TaskRow key={t.id} task={t} />)
            ) : (
              <EmptyState
                title="An open day"
                text="Make a little space for something meaningful."
              />
            )}
            <div className="py-5">
              <Button variant="outline" onClick={() => app.openTask(null, dateKey(date))}>
                <Plus />
                Add task for {format(date, "MMM d")}
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="calendar-grid">
              {Array.from({ length: 7 }, (_, i) => (
                <div key={i} className="calendar-week-label">
                  {format(addDays(start, i), "EEEE")}
                </div>
              ))}
            </div>
            <div className="calendar-grid">
              {days.map((day) => {
                const key = dateKey(day);
                const tasks = app.tasks.filter((t) => t.dueDate === key);
                return (
                  <div
                    className={`calendar-day ${!isSameMonth(day, date) && view === "Month" ? "other-month" : ""}`}
                    key={key}
                  >
                    <Button
                      variant="ghost"
                      className={`calendar-date ${key === dateKey() ? "current" : ""}`}
                      aria-label={`Create task on ${key}`}
                      title={`Add task on ${format(day, "MMM d")}`}
                      onClick={() => app.openTask(null, key)}
                    >
                      {format(day, "d")}
                    </Button>
                    {tasks.map((t) => (
                      <Button
                        key={t.id}
                        variant="ghost"
                        className={`calendar-event ${t.status === "Completed" ? "opacity-50 line-through" : ""}`}
                        onClick={() => app.openTask(t)}
                      >
                        {t.title}
                      </Button>
                    ))}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </>
  );
}
