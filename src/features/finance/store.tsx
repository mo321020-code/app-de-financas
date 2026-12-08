import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { createMockTransactions, type Transaction } from "./model";
type Profile = { name: string; email: string };
type Store = {
  transactions: Transaction[];
  ready: boolean;
  profile: Profile;
  save: (row: Transaction) => void;
  remove: (id: string) => void;
  restore: () => void;
  updateProfile: (profile: Profile) => void;
  newRecord: () => void;
  editRecord: (row: Transaction) => void;
  viewRecord: (row: Transaction) => void;
  deleteRecord: (row: Transaction) => void;
  modal: "new" | "edit" | "view" | "delete" | null;
  selected: Transaction | null;
  close: () => void;
};
const Context = createContext<Store | null>(null);
export function FinanceProvider({ children }: { children: ReactNode }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [profile, setProfile] = useState({
    name: "Marcos Oliveira",
    email: "marcos.oliveira@email.com",
  });
  const [ready, setReady] = useState(false);
  const [modal, setModal] = useState<Store["modal"]>(null);
  const [selected, setSelected] = useState<Transaction | null>(null);
  useEffect(() => {
    try {
      const data = localStorage.getItem("finance-transactions");
      const parsed: unknown = data ? JSON.parse(data) : null;
      setTransactions(
        Array.isArray(parsed) &&
          parsed.every(
            (r) =>
              r &&
              typeof r.id === "string" &&
              typeof r.amount === "number" &&
              typeof r.date === "string" &&
              typeof r.description === "string" &&
              typeof r.category === "string" &&
              (r.type === "income" || r.type === "expense"),
          )
          ? parsed
          : createMockTransactions(),
      );
      const p = localStorage.getItem("finance-profile");
      if (p) {
        const value = JSON.parse(p);
        if (typeof value.name === "string" && typeof value.email === "string") setProfile(value);
      }
    } catch {
      setTransactions(createMockTransactions());
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem("finance-transactions", JSON.stringify(transactions));
        localStorage.setItem("finance-profile", JSON.stringify(profile));
      } catch {
        toast.error("Não foi possível salvar neste navegador.");
      }
  }, [transactions, profile, ready]);
  const close = () => {
    setModal(null);
    setSelected(null);
  };
  const open = (kind: Store["modal"], row: Transaction | null) => {
    setSelected(row);
    setModal(kind);
  };
  return (
    <Context.Provider
      value={{
        transactions,
        profile,
        ready,
        modal,
        selected,
        close,
        newRecord: () => open("new", null),
        editRecord: (row) => open("edit", row),
        viewRecord: (row) => open("view", row),
        deleteRecord: (row) => open("delete", row),
        save: (row) => {
          setTransactions((old) =>
            old.some((r) => r.id === row.id)
              ? old.map((r) => (r.id === row.id ? row : r))
              : [row, ...old],
          );
          toast.success(
            modal === "edit" ? "Registro atualizado com sucesso." : "Registro salvo com sucesso.",
          );
          close();
        },
        remove: (id) => {
          setTransactions((old) => old.filter((r) => r.id !== id));
          toast.success("Registro excluído.");
          close();
        },
        restore: () => {
          setTransactions(createMockTransactions());
          toast.success("Dados fictícios restaurados.");
        },
        updateProfile: (p) => {
          setProfile(p);
          toast.success("Perfil atualizado.");
        },
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useFinance() {
  const store = useContext(Context);
  if (!store) throw new Error("FinanceProvider required");
  return store;
}
