import { useEffect, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  ArrowLeftRight,
  UserRound,
  ChevronRight,
  Search,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useFinance } from "./store";
import { RecordDialogs } from "./dialogs";
const links = [
  { to: "/" as const, label: "Dashboard", icon: LayoutDashboard },
  { to: "/registros" as const, label: "Meus Registros", icon: ArrowLeftRight },
  { to: "/perfil" as const, label: "Meu Perfil", icon: UserRound },
] as const;
export function FinanceLayout({ children }: { children: ReactNode }) {
  const store = useFinance();
  const { profile, newRecord, close, modal } = store;
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState("");
  useEffect(() => {
    if (path === "/auth" || path === "/reset-password") return;
    const handler = (e: KeyboardEvent) => {
      const target = e.target;
      const typing =
        target instanceof HTMLElement &&
        (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch((v) => !v);
      } else if (e.key.toLowerCase() === "n" && !typing && !e.ctrlKey && !e.metaKey && !modal) {
        e.preventDefault();
        newRecord();
      } else if (e.key === "Escape") {
        close();
        setSearch(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [newRecord, close, modal, path]);
  if (path === "/auth" || path === "/reset-password") return children;
  const nav = (item: (typeof links)[number]) => (
    <Link
      key={item.to}
      to={item.to}
      className={`nav-link ${path === item.to ? "active" : ""}`}
      aria-current={path === item.to ? "page" : undefined}
    >
      <item.icon />
      <span>{item.label}</span>
    </Link>
  );
  const initials = profile.name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <>
      <aside className="app-sidebar">
        <Link to="/" className="brand">
          Finance<span className="text-primary">.</span>
        </Link>
        <div className="sidebar-nav w-full">
          <p className="nav-label">Principal</p>
          {links.slice(0, 2).map(nav)}
        </div>
        <div className="sidebar-bottom w-full">
          {nav(links[2] ?? links[0])}
          <div className="sidebar-account border-t border-border mt-6 pt-6 px-3 flex gap-3 items-center">
            <div className="avatar">{initials}</div>
            <div className="min-w-0">
              <p className="text-xs font-medium truncate">{profile.name}</p>
              <p className="text-[10px] text-muted-foreground mt-1">Conta pessoal</p>
            </div>
          </div>
        </div>
      </aside>
      <main className="app-main">
        <header className="topbar">
          <div className="topbar-trail">
            <span>Finance</span>
            <ChevronRight size={13} />
            <span>{links.find((l) => l.to === path)?.label ?? "Dashboard"}</span>
          </div>
          <div className="flex items-center gap-5">
            <Button
              variant="ghost"
              size="icon"
              title="Busca rápida"
              aria-label="Busca rápida"
              onClick={() => setSearch(true)}
            >
              <Search size={18} />
            </Button>
            <div className="h-6 w-px bg-border" />
            <Link to="/perfil" className="flex items-center gap-3">
              <div className="avatar">{initials}</div>
              <span className="topbar-account-name text-xs">
                {profile.name.split(" ")[0]}
                <ChevronRight className="inline ml-2" size={12} />
              </span>
            </Link>
          </div>
        </header>
        <div className="content">
          {store.loadError ? (
            <div className="panel empty-state">
              <p className="text-foreground mb-2">Não foi possível carregar seus dados.</p>
              <p className="text-xs mb-5">Verifique sua conexão e tente novamente.</p>
              <Button variant="outline" onClick={() => void store.reload()}>
                Tentar novamente
              </Button>
            </div>
          ) : store.ready ? (
            children
          ) : (
            <div className="panel empty-state">Carregando seus dados...</div>
          )}
          <footer className="page-footer">
            <span className="flex items-center gap-1.5">
              <ShieldCheck size={12} /> Dados protegidos e sincronizados com sua conta
            </span>
            <span>
              <i className="live-dot" />
              Ambiente seguro · Finance
            </span>
          </footer>
        </div>
      </main>
      <nav className="mobile-nav">{links.map(nav)}</nav>
      <RecordDialogs />
      <Dialog open={search} onOpenChange={setSearch}>
        <DialogContent className="modal-content">
          <DialogTitle>Busca rápida</DialogTitle>
          <DialogDescription>Finance</DialogDescription>
          <div className="field">
            <input
              aria-label="Buscar página"
              placeholder="Buscar..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {links
            .filter((l) => l.label.toLowerCase().includes(query.toLowerCase()))
            .map((l) => (
              <Button key={l.to} asChild variant="ghost" className="justify-start">
                <Link to={l.to} onClick={() => setSearch(false)}>
                  <l.icon />
                  {l.label}
                </Link>
              </Button>
            ))}
          <Button
            variant="outline"
            onClick={() => {
              setSearch(false);
              newRecord();
            }}
          >
            <Plus />
            Novo Registro
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
