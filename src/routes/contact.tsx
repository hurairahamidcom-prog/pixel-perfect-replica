import { createFileRoute } from "@tanstack/react-router";
import { ContactPage } from "@/features/taskflow/public-pages";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact Us · TaskFlow" },
      {
        name: "description",
        content: "Contact TaskFlow (Daily Work) support, product inquiries, or privacy team.",
      },
      { property: "og:title", content: "Contact Us · TaskFlow" },
      {
        property: "og:description",
        content: "Contact TaskFlow (Daily Work) support, product inquiries, or privacy team.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ContactPage />;
}
