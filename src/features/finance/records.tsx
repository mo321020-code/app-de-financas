import { useState } from "react";
import {
  Plus,
  Search,
  RotateCcw,
  Eye,
  Pencil,
  Trash2,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterSelect } from "./dashboard";
import { filterTransactions, money, prettyDate, type Period } from "./model";
import { useFinance } from "./store";
export function Records() {
  const store = useFinance();
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [category, setCategory] = useState("all");
  const [period, setPeriod] = useState<Period>("all");
  const [page, setPage] = useState(1);
  const filtered = filterTransactions(store.transactions, period, category)
    .filter(
      (r) =>
        (type === "all" || r.type === type) &&
        r.description.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR")),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  const pages = Math.max(1, Math.ceil(filtered.length / 8));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * 8, current * 8);
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Meus Registros</h1>
          <p>Gerencie suas receitas e despesas.</p>
        </div>
        <Button onClick={store.newRecord} className="h-10">
          <Plus />
          Novo Registro
        </Button>
      </div>
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="field flex-1 min-w-48 relative">
          <Search size={16} className="absolute left-3 top-3 text-muted-foreground" />
          <input
            aria-label="Buscar por descrição"
            placeholder="Buscar por descrição..."
            className="pl-10!"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <select
          aria-label="Tipo"
          className="select-control"
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">Todos os tipos</option>
          <option value="income">Entradas</option>
          <option value="expense">Saídas</option>
        </select>
        <FilterSelect
          period={period}
          setPeriod={(p) => {
            setPeriod(p);
            setPage(1);
          }}
          category={category}
          setCategory={(c) => {
            setCategory(c);
            setPage(1);
          }}
        />
        <Button
          size="icon"
          variant="outline"
          className="h-10 w-10"
          title="Limpar filtros"
          aria-label="Limpar filtros"
          onClick={() => {
            setSearch("");
            setType("all");
            setCategory("all");
            setPeriod("all");
            setPage(1);
          }}
        >
          <RotateCcw />
        </Button>
      </div>
      <section className="panel overflow-hidden">
        <div className="px-5 py-5 flex justify-between items-center">
          <h2 className="section-title">Suas movimentações</h2>
          <span className="text-xs text-muted-foreground">{filtered.length} registros</span>
        </div>
        {rows.length ? (
          <div className="table-wrap">
            <table className="records-table">
              <thead>
                <tr>
                  {["Data", "Descrição", "Categoria", "Tipo", "Valor", "Ações"].map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="text-muted-foreground">{prettyDate(r.date)}</td>
                    <td className="max-w-64 break-words">{r.description}</td>
                    <td>
                      <span className="category-tag">{r.category}</span>
                    </td>
                    <td>
                      <span
                        className={`inline-flex items-center gap-1.5 ${r.type === "income" ? "text-positive" : "text-negative"}`}
                      >
                        {r.type === "income" ? (
                          <ArrowDownLeft size={14} />
                        ) : (
                          <ArrowUpRight size={14} />
                        )}{" "}
                        {r.type === "income" ? "Entrada" : "Saída"}
                      </span>
                    </td>
                    <td className={r.type === "income" ? "text-positive" : "text-negative"}>
                      {r.type === "income" ? "+" : "−"} {money(r.amount)}
                    </td>
                    <td>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Visualizar"
                          aria-label={`Visualizar ${r.description}`}
                          onClick={() => store.viewRecord(r)}
                        >
                          <Eye />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Editar"
                          aria-label={`Editar ${r.description}`}
                          onClick={() => store.editRecord(r)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Excluir"
                          aria-label={`Excluir ${r.description}`}
                          onClick={() => store.deleteRecord(r)}
                        >
                          <Trash2 className="text-muted-foreground" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <Search size={28} className="mx-auto mb-4" />
            <p className="text-foreground mb-2">Nenhum registro encontrado</p>
            <p className="text-xs">Altere os filtros ou adicione uma movimentação.</p>
          </div>
        )}
        <div className="p-5 border-t border-border flex justify-between items-center gap-3">
          <p className="text-[11px] text-muted-foreground">
            {filtered.length
              ? `${(current - 1) * 8 + 1}–${Math.min(current * 8, filtered.length)} de ${filtered.length}`
              : "0 registros"}
          </p>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              aria-label="Página anterior"
              disabled={current === 1}
              onClick={() => setPage(current - 1)}
            >
              <ChevronLeft />
            </Button>
            <span className="text-xs text-muted-foreground">
              {current} de {pages}
            </span>
            <Button
              variant="outline"
              size="icon"
              aria-label="Próxima página"
              disabled={current === pages}
              onClick={() => setPage(current + 1)}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
