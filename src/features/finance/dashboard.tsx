import { useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Layers,
  Wallet,
  TrendingUp,
  Sparkles,
  Lightbulb,
  ChartNoAxesCombined,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  Cell,
} from "recharts";
import { categories, filterTransactions, money, summarize, type Period } from "./model";
import { useFinance } from "./store";
export function FilterSelect({
  period,
  setPeriod,
  category,
  setCategory,
}: {
  period: Period;
  setPeriod: (p: Period) => void;
  category: string;
  setCategory: (c: string) => void;
}) {
  return (
    <div className="flex gap-3 flex-wrap">
      <div className="filter-wrap">
        <CalendarDays size={14} />
        <select
          aria-label="Período"
          className="select-control"
          value={period}
          onChange={(e) => setPeriod(e.target.value as Period)}
        >
          <option value="7">Últimos 7 dias</option>
          <option value="30">Últimos 30 dias</option>
          <option value="all">Todo o período</option>
        </select>
      </div>
      <div className="filter-wrap">
        <Layers size={14} />
        <select
          aria-label="Categoria"
          className="select-control"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="all">Todas as categorias</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
export function Dashboard() {
  const { transactions, ready } = useFinance();
  const [period, setPeriod] = useState<Period>("30");
  const [category, setCategory] = useState("all");
  const rows = filterTransactions(transactions, period, category);
  const s = summarize(rows, period);
  const previousNow = new Date();
  previousNow.setDate(previousNow.getDate() - s.days);
  const previous = summarize(
    filterTransactions(transactions, period === "all" ? "30" : period, category, previousNow),
    period === "all" ? "30" : period,
    previousNow,
  );
  const change =
    period !== "all" && previous.expense > 0
      ? ((s.expense - previous.expense) / previous.expense) * 100
      : null;
  const kpis = [
    {
      label: "Total de Entradas",
      value: money(s.income),
      icon: ArrowDownLeft,
      tone: "positive",
      note: "Receitas no período",
      text: "text-positive",
    },
    {
      label: "Total de Saídas",
      value: money(s.expense),
      icon: ArrowUpRight,
      tone: "negative",
      note: "Despesas no período",
      text: "text-negative",
    },
    {
      label: "Gasto Médio Diário",
      value: money(s.average),
      icon: Wallet,
      tone: "purple",
      note: `Média em ${s.days} dias`,
      text: "text-foreground",
    },
    {
      label: "Maior Categoria de Gasto",
      value: s.top?.name ?? "—",
      icon: Layers,
      tone: "purple",
      note: s.top
        ? `${money(s.top.value)} · ${s.percentage.toFixed(1).replace(".", ",")}% das despesas`
        : "Sem despesas no período",
      text: "text-foreground",
    },
  ];
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Dashboard</h1>
          <p>Acompanhe sua vida financeira em um só lugar.</p>
        </div>
        <FilterSelect {...{ period, setPeriod, category, setCategory }} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {kpis.map((k) => (
          <article key={k.label} className="panel kpi">
            <div className="kpi-header">
              <span>{k.label}</span>
              <div className={`icon-tile ${k.tone}`}>
                <k.icon />
              </div>
            </div>
            <p className={`kpi-value ${k.text}`}>{ready ? k.value : "—"}</p>
            <p className="kpi-note">
              {k.tone === "positive" ? (
                <ArrowDownLeft className="text-positive" />
              ) : k.tone === "negative" ? (
                <ArrowUpRight className="text-negative" />
              ) : null}
              {k.note}
            </p>
          </article>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-5 mb-8">
        <section className="panel chart-panel">
          <div className="flex justify-between gap-2 items-start">
            <div>
              <h2 className="section-title">Gastos por Dia</h2>
              <p className="section-subtitle">A evolução das suas despesas no período</p>
            </div>
            <span className="chart-legend mt-1">
              <i className="legend-dot" />
              Despesas
            </span>
          </div>
          <div className="chart-area">
            {rows.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={s.daily} margin={{ top: 10, right: 8, bottom: 0, left: -12 }}>
                  <CartesianGrid strokeDasharray="3 5" vertical={false} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    minTickGap={32}
                    tickMargin={14}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tickMargin={10}
                    tickFormatter={(v) => `R$ ${v}`}
                  />
                  <Tooltip
                    content={({ active, payload, label }) =>
                      active && payload?.length ? (
                        <div className="chart-tooltip">
                          <p className="text-muted-foreground mb-1">{label}</p>
                          <p className="text-primary-soft">
                            {money(Number(payload[0]?.value ?? 0))}
                          </p>
                        </div>
                      ) : null
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="var(--primary)"
                    strokeWidth={2.5}
                    fill="var(--chart-fill)"
                    activeDot={{
                      r: 5,
                      fill: "var(--primary-soft)",
                      stroke: "var(--card)",
                      strokeWidth: 3,
                    }}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state">Nenhuma movimentação neste período.</div>
            )}
          </div>
        </section>
        <section className="panel chart-panel">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="section-title">Despesas por Categoria</h2>
              <p className="section-subtitle">Onde seu dinheiro está sendo investido</p>
            </div>
            <Layers size={17} className="text-muted-foreground" />
          </div>
          <div className="chart-area">
            {s.expense > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={s.categoryTotals}
                  layout="vertical"
                  margin={{ top: 0, right: 24, left: 0, bottom: 0 }}
                  barSize={13}
                >
                  <CartesianGrid strokeDasharray="3 5" horizontal={false} />
                  <XAxis
                    type="number"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `R$ ${v}`}
                    tickMargin={12}
                    tickCount={4}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={87}
                    axisLine={false}
                    tickLine={false}
                    tickMargin={10}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--accent)" }}
                    content={({ active, payload }) =>
                      active && payload?.length ? (
                        <div className="chart-tooltip">
                          <p className="text-muted-foreground mb-1">
                            {String(payload[0]?.payload?.name)}
                          </p>
                          <p>{money(Number(payload[0]?.value ?? 0))}</p>
                        </div>
                      ) : null
                    }
                  />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]} isAnimationActive={false}>
                    {s.categoryTotals.map((c, i) => (
                      <Cell
                        key={c.name}
                        fill={i === 0 ? "var(--primary)" : "var(--primary-soft)"}
                        fillOpacity={i === 0 ? 1 : 0.75 - i * 0.06}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state">Nenhuma despesa neste período.</div>
            )}
          </div>
        </section>
      </div>
      <section>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="section-title">
              <Sparkles className="text-primary-soft" size={18} />
              Insights Financeiros
            </h2>
            <p className="section-subtitle">
              Informações importantes sobre seus hábitos financeiros.
            </p>
          </div>
          <span className="text-[10px] text-muted-foreground hidden sm:block">
            Atualizados com seus registros
          </span>
        </div>
        {s.expense === 0 ? (
          <div className="panel empty-state">
            Adicione despesas para conhecer melhor seus hábitos financeiros.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <article className="panel insight">
              <div className="icon-tile purple shrink-0">
                <Lightbulb />
              </div>
              <div>
                <h3>Sua principal categoria</h3>
                <p>
                  <strong>{s.top?.name}</strong> representa{" "}
                  <strong>{s.percentage.toFixed(1).replace(".", ",")}%</strong> das suas despesas
                  neste período.
                </p>
              </div>
            </article>
            <article className="panel insight">
              <div className="icon-tile purple shrink-0">
                <ChartNoAxesCombined />
              </div>
              <div>
                <h3>Um olhar sobre seus gastos</h3>
                <p>
                  {change === null ? (
                    "Ainda não há dados suficientes no período anterior para comparar suas despesas."
                  ) : (
                    <>
                      Suas despesas{" "}
                      <strong>
                        {change >= 0 ? "aumentaram" : "diminuíram"}{" "}
                        {Math.abs(change).toFixed(1).replace(".", ",")}%
                      </strong>{" "}
                      em relação ao período anterior.
                    </>
                  )}
                </p>
              </div>
            </article>
            <article className="panel insight">
              <div className="icon-tile purple shrink-0">
                <TrendingUp />
              </div>
              <div>
                <h3>Cada dia conta</h3>
                <p>
                  Seu gasto médio diário está em <strong>{money(s.average)}</strong> nos últimos{" "}
                  {s.days} dias.
                </p>
              </div>
            </article>
          </div>
        )}
      </section>
    </>
  );
}
