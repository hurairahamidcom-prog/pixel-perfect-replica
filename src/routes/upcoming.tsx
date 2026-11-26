import { createFileRoute } from "@tanstack/react-router";
import { TasksPage } from "@/features/taskflow/tasks";
export const Route = createFileRoute("/upcoming")({
  head: () => ({
    meta: [
      { title: "Upcoming · TaskFlow" },
      {
        name: "description",
        content: "Plan ahead and keep your upcoming tasks and deadlines in view.",
      },
      { property: "og:title", content: "Upcoming · TaskFlow" },
      {
        property: "og:description",
        content: "Plan ahead and keep your upcoming tasks and deadlines in view.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  return <TasksPage view="Upcoming" title="Upcoming" />;
}
