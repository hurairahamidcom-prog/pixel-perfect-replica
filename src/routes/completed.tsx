import { createFileRoute } from "@tanstack/react-router";
import { TasksPage } from "@/features/taskflow/tasks";
export const Route = createFileRoute("/completed")({
  head: () => ({
    meta: [
      { title: "Completed · TaskFlow" },
      { name: "description", content: "Celebrate your completed tasks and review your progress." },
      { property: "og:title", content: "Completed · TaskFlow" },
      {
        property: "og:description",
        content: "Celebrate your completed tasks and review your progress.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  return <TasksPage view="Completed" title="Completed" />;
}
