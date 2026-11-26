import { createFileRoute } from "@tanstack/react-router";
import { AnalyticsPage } from "@/features/taskflow/analytics";
export const Route = createFileRoute("/analytics")({
  head: () => ({
    meta: [
      { title: "Analytics · TaskFlow" },
      {
        name: "description",
        content:
          "Explore your productivity, task completion and category and priority distributions.",
      },
      { property: "og:title", content: "Analytics · TaskFlow" },
      {
        property: "og:description",
        content:
          "Explore your productivity, task completion and category and priority distributions.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  return <AnalyticsPage />;
}
