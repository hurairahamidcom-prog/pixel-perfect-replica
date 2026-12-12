import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/features/taskflow/auth-context";
import { Dashboard } from "@/features/taskflow/dashboard";
import { AppLayout } from "@/features/taskflow/layout";
import { HomePage, PublicLayout } from "@/features/taskflow/public-pages";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TaskFlow — Daily Work & Personal Productivity" },
      {
        name: "description",
        content:
          "Organize daily tasks, focus sessions, deadlines, and personal goals in one calm workspace.",
      },
      { property: "og:title", content: "TaskFlow — Daily Work & Personal Productivity" },
      {
        property: "og:description",
        content:
          "Organize daily tasks, focus sessions, deadlines, and personal goals in one calm workspace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  const { user, loading } = useAuth();

  if (!loading && user) {
    return (
      <AppLayout>
        <Dashboard />
      </AppLayout>
    );
  }

  return (
    <PublicLayout>
      <HomePage />
    </PublicLayout>
  );
}
