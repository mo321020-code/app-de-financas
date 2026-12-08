import { useEffect, useState, type FormEvent } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  categories,
  dateKey,
  money,
  prettyDate,
  validTransaction,
  type Transaction,
} from "./model";
import { useFinance } from "./store";
export function RecordDialogs() {
  const store = useFinance();
  const [form, setForm] = useState({
    description: "",
    amount: "",
    type: "expense" as Transaction["type"],
    category: "Alimentação",
    date: dateKey(new Date()),
    notes: "",
  });
  const [error, setError] = useState("");
  useEffect(() => {
    const r = store.selected;
    setForm(
      r
        ? { ...r, amount: String(r.amount).replace(".", ",") }
        : {
            description: "",
            amount: "",
            type: "expense",
            category: "Alimentação",
            date: dateKey(new Date()),
            notes: "",
          },
    );
    setError("");
  }, [store.modal, store.selected]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const amount = Number(
      form.amount.includes(",") ? form.amount.replace(/\./g, "").replace(",", ".") : form.amount,
    );
    const row: Transaction = {
      ...form,
      description: form.description.trim(),
      amount,
      id: store.selected?.id ?? crypto.randomUUID(),
    };
    if (!validTransaction(row)) {
      setError("Preencha os campos e informe um valor maior que zero.");
      toast.error("Confira os dados do registro.");
      return;
    }
    await store.save(row);
  };
  const r = store.selected;
  return (
    <Dialog
      open={store.modal !== null}
      onOpenChange={(open) => {
        if (!open) store.close();
      }}
    >
      <DialogContent className="modal-content">
        <DialogHeader>
          <DialogTitle>
            {store.modal === "new"
              ? "Novo Registro"
              : store.modal === "edit"
                ? "Editar Registro"
                : store.modal === "delete"
                  ? "Excluir registro?"
                  : "Detalhes do Registro"}
          </DialogTitle>
          <DialogDescription>
            {store.modal === "delete"
              ? "Esta movimentação será removida dos seus registros e indicadores."
              : store.modal === "view"
                ? "Informações da movimentação financeira."
                : "Organize suas finanças, uma movimentação de cada vez."}
          </DialogDescription>
        </DialogHeader>
        {(store.modal === "new" || store.modal === "edit") && (
          <form onSubmit={submit} className="space-y-5 mt-2">
            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant={form.type === "income" ? "default" : "outline"}
                onClick={() => setForm({ ...form, type: "income" })}
              >
                <ArrowDownLeft />
                Entrada
              </Button>
              <Button
                type="button"
                variant={form.type === "expense" ? "default" : "outline"}
                onClick={() => setForm({ ...form, type: "expense" })}
              >
                <ArrowUpRight />
                Saída
              </Button>
            </div>
            <div className="field">
              <label htmlFor="description">Descrição</label>
              <input
                id="description"
                autoFocus
                required
                maxLength={160}
                value={form.description}
                placeholder="Ex.: supermercado"
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="field">
                <label htmlFor="amount">Valor (R$)</label>
                <input
                  id="amount"
                  inputMode="decimal"
                  required
                  value={form.amount}
                  placeholder="0,00"
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="record-date">Data</label>
                <input
                  id="record-date"
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="record-category">Categoria</label>
              <select
                id="record-category"
                className="select-control"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="notes">
                Observações <span className="text-muted-foreground font-normal">(opcional)</span>
              </label>
              <textarea
                id="notes"
                value={form.notes}
                placeholder="Algum detalhe que vale lembrar?"
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
            {error && (
              <p role="alert" className="text-negative text-xs">
                {error}
              </p>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={store.close}>
                Cancelar
              </Button>
              <Button type="submit" disabled={store.busy}>
                {store.busy
                  ? "Salvando..."
                  : store.modal === "edit"
                    ? "Salvar Alterações"
                    : "Salvar Registro"}
              </Button>
            </DialogFooter>
          </form>
        )}
        {store.modal === "view" && r && (
          <>
            <div className="py-4">
              <p className="text-muted-foreground mb-2">{r.description}</p>
              <p
                className={`text-3xl font-semibold ${r.type === "income" ? "text-positive" : "text-negative"}`}
              >
                {money(r.amount)}
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-5 text-sm">
              {[
                ["Tipo", r.type === "income" ? "Entrada" : "Saída"],
                ["Categoria", r.category],
                ["Data", prettyDate(r.date)],
                ["Observações", r.notes || "Sem observações"],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-muted-foreground text-xs mb-2">{label}</dt>
                  <dd className="break-words">{value}</dd>
                </div>
              ))}
            </dl>
            <DialogFooter className="mt-5">
              <Button variant="outline" onClick={store.close}>
                Fechar
              </Button>
              <Button onClick={() => store.editRecord(r)}>Editar Registro</Button>
            </DialogFooter>
          </>
        )}
        {store.modal === "delete" && r && (
          <>
            <div className="py-5">
              <p className="font-medium mb-2">{r.description}</p>
              <p className="text-negative">{money(r.amount)}</p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={store.close}>
                Cancelar
              </Button>
              <Button
                variant="destructive"
                disabled={store.busy}
                onClick={async () => {
                  await store.remove(r.id);
                }}
              >
                {store.busy ? "Excluindo..." : "Excluir"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
