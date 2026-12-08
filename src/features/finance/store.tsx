import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { validTransaction, type Transaction } from "./model";

type Profile = { name: string; email: string; createdAt: string };
type Store = {
  transactions: Transaction[];
  ready: boolean;
  authReady: boolean;
  signedIn: boolean;
  loadError: boolean;
  reload: () => Promise<void>;
  profile: Profile;
  busy: boolean;
  save: (row: Transaction) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
  updateProfile: (profile: Pick<Profile, "name">) => Promise<boolean>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<"confirmation" | "signed-in">;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  signOut: () => Promise<void>;
  newRecord: () => void;
  editRecord: (row: Transaction) => void;
  viewRecord: (row: Transaction) => void;
  deleteRecord: (row: Transaction) => void;
  modal: "new" | "edit" | "view" | "delete" | null;
  selected: Transaction | null;
  close: () => void;
};

const Context = createContext<Store | null>(null);

export function friendlyError(error: unknown, fallback: string) {
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  const code = error instanceof Error && "code" in error ? error.code : undefined;
  if (
    code === "weak_password" ||
    message.includes("weak password") ||
    message.includes("password is known to be weak") ||
    message.includes("easy to guess")
  )
    return "Senha muito fraca ou comum. Escolha uma senha mais segura.";
  if (message.includes("invalid login")) return "E-mail ou senha incorretos.";
  if (message.includes("email not confirmed")) return "Confirme seu e-mail antes de entrar.";
  if (message.includes("user already registered")) return "Este e-mail já possui uma conta.";
  if (message.includes("same password")) return "Escolha uma senha diferente da atual.";
  if (message.includes("at least"))
    return "A senha não atende aos requisitos de segurança.";
  if (message.includes("session") || message.includes("jwt") || message.includes("unauthorized"))
    return "Sua sessão expirou. Entre novamente para continuar.";
  return fallback;
}

function mapTransaction(row: {
  id: string;
  description: string;
  amount: number;
  type: string;
  category: string;
  date: string;
  notes: string | null;
}): Transaction {
  if (row.type !== "income" && row.type !== "expense") throw new Error("Tipo inválido.");
  return { ...row, amount: Number(row.amount), type: row.type, notes: row.notes ?? "" };
}

export function FinanceProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const userQuery = useQuery({
    queryKey: ["auth-user"],
    queryFn: async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error) return null;
      return data.user;
    },
    staleTime: Infinity,
    retry: false,
  });
  const user = userQuery.data ?? null;
  const userId = user?.id;

  const profileQuery = useQuery({
    queryKey: ["profile", userId],
    enabled: Boolean(userId),
    queryFn: async ({ signal }) => {
      if (!userId) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email, created_at")
        .eq("id", userId)
        .abortSignal(signal)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const transactionsQuery = useQuery({
    queryKey: ["transactions", userId],
    enabled: Boolean(userId),
    queryFn: async ({ signal }) => {
      if (!userId) return [];
      const rows: Transaction[] = [];
      const pageSize = 1000;
      for (let offset = 0; ; offset += pageSize) {
        const { data, error } = await supabase
          .from("transactions")
          .select("id, description, amount, type, category, date, notes")
          .eq("user_id", userId)
          .order("date", { ascending: false })
          .order("id", { ascending: true })
          .range(offset, offset + pageSize - 1)
          .abortSignal(signal);
        if (error) throw error;
        rows.push(...data.map(mapTransaction));
        if (data.length < pageSize) return rows;
      }
    },
  });

  const saveMutation = useMutation({
    mutationFn: async ({ row, editing }: { row: Transaction; editing: boolean }) => {
      if (!userId || !validTransaction(row)) throw new Error("Dados inválidos.");
      const payload = {
        user_id: userId,
        description: row.description,
        amount: row.amount,
        type: row.type,
        category: row.category,
        date: row.date,
        notes: row.notes || null,
      };
      const request = editing
        ? supabase
            .from("transactions")
            .update(payload)
            .eq("id", row.id)
            .eq("user_id", userId)
            .select("id, description, amount, type, category, date, notes")
            .single()
        : supabase
            .from("transactions")
            .insert(payload)
            .select("id, description, amount, type, category, date, notes")
            .single();
      const { data, error } = await request;
      if (error) throw error;
      return { row: mapTransaction(data), userId };
    },
    onSuccess: async ({ row, userId: ownerId }) => {
      if (queryClient.getQueryData<{ id: string }>(["auth-user"])?.id !== ownerId) return;
      queryClient.setQueryData<Transaction[]>(["transactions", ownerId], (old = []) =>
        old.some((item) => item.id === row.id)
          ? old.map((item) => (item.id === row.id ? row : item))
          : [row, ...old],
      );
      await queryClient.invalidateQueries({ queryKey: ["transactions", ownerId] });
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!userId) throw new Error("Sessão expirada.");
      const { error } = await supabase
        .from("transactions")
        .delete()
        .eq("id", id)
        .eq("user_id", userId)
        .select("id")
        .single();
      if (error) throw error;
      return { id, userId };
    },
    onSuccess: async ({ id, userId: ownerId }) => {
      if (queryClient.getQueryData<{ id: string }>(["auth-user"])?.id !== ownerId) return;
      queryClient.setQueryData<Transaction[]>(["transactions", ownerId], (old = []) =>
        old.filter((row) => row.id !== id),
      );
      await queryClient.invalidateQueries({ queryKey: ["transactions", ownerId] });
    },
  });

  const profileMutation = useMutation({
    mutationFn: async ({ name }: Pick<Profile, "name">) => {
      if (!userId || !name.trim()) throw new Error("Dados inválidos.");
      const { data, error } = await supabase
        .from("profiles")
        .update({ full_name: name.trim() })
        .eq("id", userId)
        .select("id, full_name, email, created_at")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      if (queryClient.getQueryData<{ id: string }>(["auth-user"])?.id === data.id)
        queryClient.setQueryData(["profile", data.id], data);
    },
  });

  const modal = useModalState(userId);
  const transactions = userId ? (transactionsQuery.data ?? []) : [];
  const profile: Profile = profileQuery.data
    ? {
        name: profileQuery.data.full_name ?? "",
        email: profileQuery.data.email ?? user?.email ?? "",
        createdAt: profileQuery.data.created_at,
      }
    : {
        name: String(user?.user_metadata?.["full_name"] ?? ""),
        email: user?.email ?? "",
        createdAt: user?.created_at ?? "",
      };

  const signOut = async () => {
    modal.close();
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Não foi possível encerrar a sessão. Tente novamente.");
      return;
    }
    navigate({ to: "/auth", replace: true });
  };

  return (
    <Context.Provider
      value={{
        transactions,
        profile,
        ready:
          !userQuery.isPending &&
          (!userId || (!profileQuery.isPending && !transactionsQuery.isPending)),
        authReady: !userQuery.isPending,
        signedIn: Boolean(userId),
        loadError: Boolean(userId && (profileQuery.isError || transactionsQuery.isError)),
        reload: async () => {
          await queryClient.invalidateQueries();
        },
        busy: saveMutation.isPending || removeMutation.isPending || profileMutation.isPending,
        signIn: async (email, password) => {
          const { error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) throw new Error(friendlyError(error, "Não foi possível entrar."));
        },
        signUp: async (name, email, password) => {
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: { full_name: name },
              emailRedirectTo: window.location.origin,
            },
          });
          if (error) throw new Error(friendlyError(error, "Não foi possível criar sua conta."));
          return data.session ? "signed-in" : "confirmation";
        },
        resetPassword: async (email) => {
          const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/reset-password`,
          });
          if (error)
            throw new Error(
              friendlyError(error, "Não foi possível enviar o e-mail de recuperação."),
            );
        },
        updatePassword: async (password) => {
          const { error } = await supabase.auth.updateUser({ password });
          if (error) throw new Error(friendlyError(error, "Não foi possível atualizar a senha."));
        },
        signOut,
        newRecord: modal.openNew,
        editRecord: modal.openEdit,
        viewRecord: modal.openView,
        deleteRecord: modal.openDelete,
        modal: modal.modal,
        selected: modal.selected,
        close: modal.close,
        save: async (row) => {
          const editing = modal.modal === "edit";
          try {
            const result = await saveMutation.mutateAsync({ row, editing });
            if (queryClient.getQueryData<{ id: string }>(["auth-user"])?.id !== result.userId)
              return false;
            toast.success(
              editing ? "Registro atualizado com sucesso." : "Registro salvo com sucesso.",
            );
            modal.close();
            return true;
          } catch (error) {
            toast.error(friendlyError(error, "Não foi possível salvar o registro."));
            return false;
          }
        },
        remove: async (id) => {
          try {
            const result = await removeMutation.mutateAsync(id);
            if (queryClient.getQueryData<{ id: string }>(["auth-user"])?.id !== result.userId)
              return false;
            toast.success("Registro excluído.");
            modal.close();
            return true;
          } catch (error) {
            toast.error(friendlyError(error, "Não foi possível excluir o registro."));
            return false;
          }
        },
        updateProfile: async (value) => {
          try {
            const result = await profileMutation.mutateAsync(value);
            if (queryClient.getQueryData<{ id: string }>(["auth-user"])?.id !== result.id)
              return false;
            toast.success("Perfil atualizado.");
            return true;
          } catch (error) {
            toast.error(friendlyError(error, "Não foi possível atualizar o perfil."));
            return false;
          }
        },
      }}
    >
      {children}
    </Context.Provider>
  );
}

function useModalState(userId: string | undefined) {
  const [modal, setModal] = useState<Store["modal"]>(null);
  const [selected, setSelected] = useState<Transaction | null>(null);
  useEffect(() => {
    setModal(null);
    setSelected(null);
  }, [userId]);
  const open = (kind: Store["modal"], row: Transaction | null) => {
    setSelected(row);
    setModal(kind);
  };
  return {
    modal,
    selected,
    close: () => {
      setModal(null);
      setSelected(null);
    },
    openNew: () => open("new", null),
    openEdit: (row: Transaction) => open("edit", row),
    openView: (row: Transaction) => open("view", row),
    openDelete: (row: Transaction) => open("delete", row),
  };
}

export function useFinance() {
  const store = useContext(Context);
  if (!store) throw new Error("FinanceProvider required");
  return store;
}
