import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/features/finance/auth";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar ou criar conta | Finance" },
      { name: "description", content: "Acesse sua conta Finance com segurança." },
      { property: "og:title", content: "Acesse sua conta | Finance" },
      { property: "og:description", content: "Sua vida financeira organizada e protegida." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});
