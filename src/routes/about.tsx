import { createFileRoute } from "@tanstack/react-router";
import { AboutPage } from "@/features/taskflow/public-pages";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Us · TaskFlow" },
      {
        name: "description",
        content: "Learn about TaskFlow (Daily Work), our mission, and our privacy-first productivity approach.",
      },
      { property: "og:title", content: "About Us · TaskFlow" },
      {
        property: "og:description",
        content: "Learn about TaskFlow (Daily Work), our mission, and our privacy-first productivity approach.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  return <AboutPage />;
}
