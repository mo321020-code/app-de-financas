import { createFileRoute } from "@tanstack/react-router";
import { Profile } from "@/features/finance/profile";
export const Route = createFileRoute("/_authenticated/perfil")({
  head: () => ({
    meta: [
      { title: "Meu Perfil | Finance" },
      {
        name: "description",
        content: "Gerencie suas informações pessoais e a segurança da sua conta Finance.",
      },
      { property: "og:title", content: "Meu Perfil | Finance" },
      { property: "og:description", content: "Suas informações e preferências no Finance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Profile,
});
