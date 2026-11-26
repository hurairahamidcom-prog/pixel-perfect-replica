import { useState } from "react";
import { Plus, Search, ListFilter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTaskFlow } from "./store";
import { filterTasks, priorities } from "./model";
import { TaskRow, EmptyState } from "./task-ui";
export function TasksPage({ view = "All", title = "My Tasks" }: { view?: string; title?: string }) {
  const app = useTaskFlow();
  const [filter, setFilter] = useState(view);
  const [category, setCategory] = useState("All categories");
  const [priority, setPriority] = useState("All priorities");
  const [sort, setSort] = useState("Due date");
  const tasks = filterTasks(app.tasks, {
    view: filter,
    search: app.search,
    category,
    priority,
    sort,
  });
  const captions: Record<string, string> = {
    "My Tasks": "Everything on your list, all in one place.",
    Today: "A fresh day. A few meaningful steps forward.",
    Upcoming: "Stay a step ahead of what’s next.",
    Completed: "Your hard work, checked off and celebrated.",
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow mb-3">Your workspace</div>
          <h1>{title}</h1>
          <p>{captions[title]}</p>
        </div>
        <Button onClick={() => app.openTask()}>
          <Plus />
          Create task
        </Button>
      </div>
      <div className="filters">
        <div className="search-box">
          <Search />
          <input
            aria-label="Search tasks"
            placeholder="Search tasks…"
            value={app.search}
            onChange={(e) => app.setSearch(e.target.value)}
          />
        </div>
        <select
          aria-label="Task status filter"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {["All", "Active", "Completed", "Today", "Upcoming", "Overdue"].map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
        <select
          aria-label="Category filter"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option>All categories</option>
          {app.categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select
          aria-label="Priority filter"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
        >
          <option>All priorities</option>
          {priorities.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <select aria-label="Sort tasks" value={sort} onChange={(e) => setSort(e.target.value)}>
          {["Due date", "Priority", "Newest first", "Oldest first", "Alphabetical"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <section className="panel">
        <div className="panel-header pb-4 border-b">
          <h2 className="flex items-center gap-2">
            <ListFilter size={16} className="text-muted-foreground" />
            {filter === "All" ? "All tasks" : `${filter} tasks`}
            <span className="text-xs text-muted-foreground font-normal">({tasks.length})</span>
          </h2>
          <span className="text-[11px] text-muted-foreground">
            {tasks.filter((t) => t.status === "Completed").length} completed
          </span>
        </div>
        <div className="task-list-body">
          {tasks.length ? (
            tasks.map((t) => <TaskRow task={t} key={t.id} />)
          ) : (
            <EmptyState
              title={
                app.search || category !== "All categories" || priority !== "All priorities"
                  ? "No matching tasks"
                  : "Nothing on the list yet"
              }
              text="A clear list, a clear mind. Add a task or adjust your filters."
            />
          )}
        </div>
      </section>
    </>
  );
}
