import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordPage } from "@/features/finance/auth";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Redefinir senha | Finance" },
      { name: "description", content: "Defina uma nova senha para sua conta Finance." },
      { property: "og:title", content: "Redefinir senha | Finance" },
      { property: "og:description", content: "Recupere o acesso à sua conta Finance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});
