import { createFileRoute } from "@tanstack/react-router";
import { TasksPage } from "@/features/taskflow/tasks";
export const Route = createFileRoute("/tasks")({
  validateSearch: (search: Record<string, unknown>): { view?: string } => {
    const view = search["view"];
    return typeof view === "string" &&
      ["All", "Active", "Completed", "Today", "Upcoming", "Overdue"].includes(view)
      ? { view }
      : {};
  },
  head: () => ({
    meta: [
      { title: "My Tasks · TaskFlow" },
      {
        name: "description",
        content: "Organize, search and manage every task in your TaskFlow workspace.",
      },
      { property: "og:title", content: "My Tasks · TaskFlow" },
      {
        property: "og:description",
        content: "Organize, search and manage every task in your TaskFlow workspace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  const { view } = Route.useSearch();
  return <TasksPage key={view || "All"} view={view || "All"} />;
}
