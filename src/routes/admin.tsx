import { createFileRoute } from "@tanstack/react-router";
import { AdminDashboard } from "@/features/taskflow/admin";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin Dashboard · TaskFlow" },
      {
        name: "description",
        content: "Private administrator console for TaskFlow (Daily Work).",
      },
      { property: "og:title", content: "Admin Dashboard · TaskFlow" },
      {
        property: "og:description",
        content: "Private administrator console for TaskFlow (Daily Work).",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  return <AdminDashboard />;
}
