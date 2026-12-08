import { useEffect, useState, type FormEvent } from "react";
import { UserRound, LogOut, RotateCcw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useNavigate } from "@tanstack/react-router";
import { useFinance } from "./store";
export function Profile() {
  const store = useFinance();
  const navigate = useNavigate();
  const [name, setName] = useState(store.profile.name);
  const [email, setEmail] = useState(store.profile.email);
  const [confirmation, setConfirmation] = useState<"restore" | "logout" | "access" | null>(null);
  useEffect(() => {
    setName(store.profile.name);
    setEmail(store.profile.email);
  }, [store.profile]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) store.updateProfile({ name: name.trim(), email: email.trim() });
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Meu Perfil</h1>
          <p>Gerencie suas informações pessoais.</p>
        </div>
      </div>
      <div className="profile-section pt-0!">
        <div className="flex gap-4 items-center mb-8">
          <div className="icon-tile purple w-14! h-14!">
            <UserRound size={25} />
          </div>
          <div>
            <h2 className="text-base font-medium">Informações da conta</h2>
            <p className="text-xs text-muted-foreground mt-1">Sua conta pessoal no Finance</p>
          </div>
        </div>
        <form onSubmit={submit} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="field">
              <label htmlFor="profile-name">Nome completo</label>
              <input
                id="profile-name"
                value={name}
                required
                maxLength={80}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="profile-email">E-mail</label>
              <input
                id="profile-email"
                type="email"
                value={email}
                required
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-5 text-sm">
            <div>
              <p className="text-xs text-muted-foreground mb-2">Data de criação</p>
              <p>01 de novembro de 2026</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-2">Tipo de conta</p>
              <span className="category-tag">Pessoal · Demonstrativa</span>
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit">Salvar Alterações</Button>
          </div>
        </form>
      </div>
      <section className="profile-section">
        <h2 className="section-title">
          <ShieldCheck size={18} className="text-primary-soft" />
          Segurança e sessão
        </h2>
        <div className="flex flex-wrap gap-4 justify-between items-center mt-6">
          <div>
            <p className="text-sm">Sessão demonstrativa</p>
            <p className="text-xs text-muted-foreground mt-2">Nenhuma conta real está conectada.</p>
          </div>
          <Button variant="outline" onClick={() => setConfirmation("logout")}>
            <LogOut />
            Sair da Conta
          </Button>
        </div>
      </section>
      <section className="profile-section">
        <h2 className="section-title">Dados de demonstração</h2>
        <div className="flex flex-wrap gap-4 justify-between items-center mt-5">
          <p className="text-xs text-muted-foreground">
            Voltar às movimentações fictícias originais.
          </p>
          <Button variant="outline" onClick={() => setConfirmation("restore")}>
            <RotateCcw />
            Restaurar dados fictícios
          </Button>
        </div>
      </section>
      <Dialog
        open={confirmation !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmation(null);
        }}
      >
        <DialogContent className="modal-content">
          <DialogTitle>
            {confirmation === "restore"
              ? "Restaurar dados fictícios?"
              : confirmation === "access"
                ? "Você saiu da conta"
                : "Sair da Conta?"}
          </DialogTitle>
          <DialogDescription>
            {confirmation === "restore"
              ? "Seus registros atuais serão substituídos pelos dados originais da demonstração."
              : confirmation === "access"
                ? "Sua saída foi simulada. Seus registros continuam salvos neste navegador."
                : "Esta ação simula a saída da sua sessão demonstrativa."}
          </DialogDescription>
          <DialogFooter className="mt-5">
            {confirmation === "access" ? (
              <Button
                onClick={() => {
                  setConfirmation(null);
                  navigate({ to: "/" });
                }}
              >
                Acessar demonstração
              </Button>
            ) : (
              <>
                <Button variant="outline" onClick={() => setConfirmation(null)}>
                  Cancelar
                </Button>
                <Button
                  onClick={() => {
                    if (confirmation === "restore") {
                      store.restore();
                      setConfirmation(null);
                    } else setConfirmation("access");
                  }}
                >
                  {confirmation === "restore" ? "Restaurar" : "Sair da Conta"}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
