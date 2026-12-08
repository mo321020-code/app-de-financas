import { createFileRoute } from "@tanstack/react-router";
import { Records } from "@/features/finance/records";
export const Route = createFileRoute("/_authenticated/registros")({
  head: () => ({
    meta: [
      { title: "Meus Registros | Finance" },
      {
        name: "description",
        content: "Gerencie receitas e despesas, consulte e edite suas movimentações financeiras.",
      },
      { property: "og:title", content: "Meus Registros | Finance" },
      {
        property: "og:description",
        content: "Todas as suas movimentações financeiras organizadas.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Records,
});
