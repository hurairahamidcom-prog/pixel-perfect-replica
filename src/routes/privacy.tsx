import { createFileRoute } from "@tanstack/react-router";
import { PrivacyPage } from "@/features/taskflow/public-pages";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy & Issues · TaskFlow" },
      {
        name: "description",
        content: "TaskFlow (Daily Work) privacy policy, data protection standards, and how to report privacy issues.",
      },
      { property: "og:title", content: "Privacy Policy & Issues · TaskFlow" },
      {
        property: "og:description",
        content: "TaskFlow (Daily Work) privacy policy, data protection standards, and how to report privacy issues.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  return <PrivacyPage />;
}
