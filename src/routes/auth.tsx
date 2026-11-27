import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/features/taskflow/auth";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in · TaskFlow" },
      {
        name: "description",
        content: "Sign in to your TaskFlow account and return to your personal workspace.",
      },
      { property: "og:title", content: "Sign in · TaskFlow" },
      {
        property: "og:description",
        content: "Sign in to your TaskFlow account and return to your personal workspace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  return <AuthPage mode="sign-in" />;
}
