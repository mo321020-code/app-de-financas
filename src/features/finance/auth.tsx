import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFinance } from "./store";

type Mode = "login" | "signup" | "forgot";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthPage() {
  const store = useFinance();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (store.authReady && store.signedIn) navigate({ to: "/", replace: true });
  }, [store.authReady, store.signedIn, navigate]);

  const changeMode = (next: Mode) => {
    setMode(next);
    setError("");
    setMessage("");
    setPassword("");
    setConfirmation("");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    const cleanEmail = email.trim();
    if (!emailPattern.test(cleanEmail)) {
      setError("Informe um e-mail válido.");
      return;
    }
    if (mode === "signup") {
      if (!name.trim()) {
        setError("Informe seu nome completo.");
        return;
      }
      if (password.length < 6) {
        setError("A senha deve ter pelo menos 6 caracteres.");
        return;
      }
      if (password !== confirmation) {
        setError("As senhas não coincidem.");
        return;
      }
    }
    setBusy(true);
    try {
      if (mode === "login") {
        await store.signIn(cleanEmail, password);
        await navigate({ to: "/", replace: true });
      } else if (mode === "signup") {
        const result = await store.signUp(name.trim(), cleanEmail, password);
        if (result === "signed-in") await navigate({ to: "/", replace: true });
        else setMessage("Enviamos um link de confirmação para seu e-mail. Confirme para entrar.");
      } else {
        await store.resetPassword(cleanEmail);
        setMessage("Se houver uma conta com este e-mail, enviaremos o link de recuperação.");
      }
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Não foi possível concluir. Tente novamente.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="brand auth-brand">
          Finance<span className="text-primary">.</span>
        </div>
        <div className="icon-tile purple auth-icon">
          {message ? <CheckCircle2 size={24} /> : <ShieldCheck size={24} />}
        </div>
        <h1 id="auth-title">
          {message
            ? mode === "signup"
              ? "Confirme seu e-mail"
              : "Verifique seu e-mail"
            : mode === "login"
              ? "Bem-vindo de volta"
              : mode === "signup"
                ? "Crie sua conta"
                : "Recupere sua senha"}
        </h1>
        <p className="auth-subtitle">
          {message ||
            (mode === "login"
              ? "Acesse sua vida financeira em um só lugar."
              : mode === "signup"
                ? "Comece a organizar suas finanças com segurança."
                : "Enviaremos um link para redefinir sua senha.")}
        </p>
        {!message && (
          <form onSubmit={submit} className="auth-form">
            {mode === "signup" && (
              <div className="field">
                <label htmlFor="auth-name">Nome completo</label>
                <input
                  id="auth-name"
                  autoComplete="name"
                  required
                  maxLength={80}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Seu nome"
                />
              </div>
            )}
            <div className="field">
              <label htmlFor="auth-email">E-mail</label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="voce@email.com"
              />
            </div>
            {mode !== "forgot" && (
              <div className="field">
                <label htmlFor="auth-password">Senha</label>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Mínimo de 6 caracteres"
                />
              </div>
            )}
            {mode === "signup" && (
              <div className="field">
                <label htmlFor="auth-confirmation">Confirmar senha</label>
                <input
                  id="auth-confirmation"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  placeholder="Repita sua senha"
                />
              </div>
            )}
            {error && (
              <p role="alert" className="auth-error">
                {error}
              </p>
            )}
            <Button type="submit" size="lg" disabled={busy} className="w-full">
              {busy
                ? "Aguarde..."
                : mode === "login"
                  ? "Entrar"
                  : mode === "signup"
                    ? "Criar conta"
                    : "Enviar link de recuperação"}
            </Button>
          </form>
        )}
        {message && (
          <Button
            className="w-full mt-6"
            onClick={() => {
              setMode("login");
              setMessage("");
            }}
          >
            Voltar para o login
          </Button>
        )}
        <div className="auth-links">
          {mode === "login" ? (
            <>
              <button type="button" onClick={() => changeMode("forgot")}>
                Esqueci minha senha
              </button>
              <p>
                Ainda não tem conta?{" "}
                <button type="button" onClick={() => changeMode("signup")}>
                  Criar conta
                </button>
              </p>
            </>
          ) : (
            <button type="button" onClick={() => changeMode("login")}>
              <ArrowLeft className="inline mr-1" size={13} /> Voltar para o login
            </button>
          )}
        </div>
        <p className="auth-security">
          <ShieldCheck size={12} /> Seus dados são privados e protegidos.
        </p>
      </section>
    </main>
  );
}

export function ResetPasswordPage() {
  const store = useFinance();
  const navigate = useNavigate();
  const [recovery, setRecovery] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    setRecovery(params.get("type") === "recovery");
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (password.length < 6) {
      setError("A senha deve ter pelo menos 6 caracteres.");
      return;
    }
    if (password !== confirmation) {
      setError("As senhas não coincidem.");
      return;
    }
    setBusy(true);
    try {
      await store.updatePassword(password);
      setDone(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível atualizar a senha.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="reset-title">
        <div className="brand auth-brand">
          Finance<span className="text-primary">.</span>
        </div>
        <div className="icon-tile purple auth-icon">
          <ShieldCheck size={24} />
        </div>
        <h1 id="reset-title">{done ? "Senha atualizada" : "Defina uma nova senha"}</h1>
        <p className="auth-subtitle">
          {done
            ? "Sua senha foi alterada com sucesso."
            : recovery === false
              ? "Este link de recuperação é inválido ou expirou."
              : "Escolha uma senha segura para sua conta."}
        </p>
        {recovery === true && !done && (
          <form onSubmit={submit} className="auth-form">
            <div className="field">
              <label htmlFor="new-password">Nova senha</label>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                minLength={6}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="confirm-new-password">Confirmar nova senha</label>
              <input
                id="confirm-new-password"
                type="password"
                autoComplete="new-password"
                minLength={6}
                required
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
              />
            </div>
            {error && (
              <p role="alert" className="auth-error">
                {error}
              </p>
            )}
            <Button type="submit" size="lg" className="w-full" disabled={busy}>
              {busy ? "Salvando..." : "Salvar nova senha"}
            </Button>
          </form>
        )}
        {(done || recovery === false) && (
          <Button
            className="w-full mt-6"
            onClick={async () => {
              if (done) {
                await store.signOut();
              } else {
                await navigate({ to: "/auth" });
              }
            }}
          >
            {done ? "Entrar com a nova senha" : "Voltar para o login"}
          </Button>
        )}
      </section>
    </main>
  );
}
