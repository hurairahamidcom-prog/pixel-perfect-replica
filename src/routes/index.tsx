import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/features/taskflow/dashboard";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard · TaskFlow" },
      {
        name: "description",
        content: "Your personal productivity overview, today’s tasks, deadlines and daily goals.",
      },
      { property: "og:title", content: "Dashboard · TaskFlow" },
      {
        property: "og:description",
        content: "Your personal productivity overview, today’s tasks, deadlines and daily goals.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  return <Dashboard />;
}
