import { createFileRoute } from "@tanstack/react-router";
import { CalendarPage } from "@/features/taskflow/calendar";
export const Route = createFileRoute("/calendar")({
  head: () => ({
    meta: [
      { title: "Calendar · TaskFlow" },
      {
        name: "description",
        content: "Schedule your tasks in monthly, weekly and daily calendar views.",
      },
      { property: "og:title", content: "Calendar · TaskFlow" },
      {
        property: "og:description",
        content: "Schedule your tasks in monthly, weekly and daily calendar views.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  return <CalendarPage />;
}
