import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/features/finance/dashboard";
export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { title: "Dashboard | Finance" },
      {
        name: "description",
        content: "Acompanhe suas entradas, despesas e hábitos financeiros no Finance.",
      },
      { property: "og:title", content: "Dashboard | Finance" },
      { property: "og:description", content: "Sua vida financeira organizada em um só lugar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});
