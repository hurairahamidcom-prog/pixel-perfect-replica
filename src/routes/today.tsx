import { createFileRoute } from "@tanstack/react-router";
import { TasksPage } from "@/features/taskflow/tasks";
export const Route = createFileRoute("/today")({
  head: () => ({
    meta: [
      { title: "Today · TaskFlow" },
      {
        name: "description",
        content: "Focus on today’s tasks and make progress on what matters most.",
      },
      { property: "og:title", content: "Today · TaskFlow" },
      {
        property: "og:description",
        content: "Focus on today’s tasks and make progress on what matters most.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  return <TasksPage view="Today" title="Today" />;
}
