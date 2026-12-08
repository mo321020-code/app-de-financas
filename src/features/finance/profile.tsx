import { useEffect, useState, type FormEvent } from "react";
import { UserRound, LogOut, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useFinance } from "./store";

export function Profile() {
  const store = useFinance();
  const [name, setName] = useState(store.profile.name);
  const [confirmation, setConfirmation] = useState(false);

  useEffect(() => {
    setName(store.profile.name);
  }, [store.profile.name]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (name.trim()) await store.updateProfile({ name: name.trim() });
  };

  const createdAt = store.profile.createdAt
    ? new Date(store.profile.createdAt).toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "—";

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
                autoComplete="name"
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="profile-email">E-mail</label>
              <input
                id="profile-email"
                type="email"
                value={store.profile.email}
                readOnly
                aria-describedby="profile-email-note"
              />
              <span id="profile-email-note" className="text-[10px] text-muted-foreground">
                O e-mail é gerenciado pela autenticação da conta.
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-5 text-sm">
            <div>
              <p className="text-xs text-muted-foreground mb-2">Data de criação</p>
              <p>{createdAt}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-2">Tipo de conta</p>
              <span className="category-tag">Pessoal</span>
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={store.busy}>
              {store.busy ? "Salvando..." : "Salvar Alterações"}
            </Button>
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
            <p className="text-sm">Sessão protegida</p>
            <p className="text-xs text-muted-foreground mt-2">
              Somente você pode acessar suas movimentações.
            </p>
          </div>
          <Button variant="outline" onClick={() => setConfirmation(true)}>
            <LogOut />
            Sair da Conta
          </Button>
        </div>
      </section>
      <Dialog open={confirmation} onOpenChange={setConfirmation}>
        <DialogContent className="modal-content">
          <DialogTitle>Sair da Conta?</DialogTitle>
          <DialogDescription>
            Sua sessão será encerrada e você precisará entrar novamente para acessar seus dados.
          </DialogDescription>
          <DialogFooter className="mt-5">
            <Button variant="outline" onClick={() => setConfirmation(false)}>
              Cancelar
            </Button>
            <Button
              disabled={store.busy}
              onClick={async () => {
                await store.signOut();
                setConfirmation(false);
              }}
            >
              Sair da Conta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
