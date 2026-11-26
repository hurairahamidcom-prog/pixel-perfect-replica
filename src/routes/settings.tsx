import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/features/taskflow/settings";
export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings · TaskFlow" },
      {
        name: "description",
        content:
          "Personalize your TaskFlow profile, appearance, categories and productivity preferences.",
      },
      { property: "og:title", content: "Settings · TaskFlow" },
      {
        property: "og:description",
        content:
          "Personalize your TaskFlow profile, appearance, categories and productivity preferences.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  return <SettingsPage />;
}
