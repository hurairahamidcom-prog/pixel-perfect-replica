import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/features/taskflow/auth";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Create account · TaskFlow" },
      {
        name: "description",
        content: "Create a TaskFlow account for a calmer, more focused personal workspace.",
      },
      { property: "og:title", content: "Create account · TaskFlow" },
      {
        property: "og:description",
        content: "Create a TaskFlow account for a calmer, more focused personal workspace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  return <AuthPage mode="sign-up" />;
}
