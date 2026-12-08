export const categories = [
  "Alimentação",
  "Moradia",
  "Transporte",
  "Saúde",
  "Lazer",
  "Compras",
  "Educação",
  "Outros",
] as const;
export type Transaction = {
  id: string;
  description: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  date: string;
  notes: string;
};
export type Period = "7" | "30" | "all";
export const money = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
export function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function daysAgo(days: number, now = new Date()) {
  const date = new Date(now);
  date.setDate(date.getDate() - days);
  return dateKey(date);
}
export const prettyDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR");
const examples: [string, number, string][] = [
  ["Supermercado", 280, "Alimentação"],
  ["Combustível", 180, "Transporte"],
  ["Aluguel", 950, "Moradia"],
  ["Academia", 89.9, "Saúde"],
  ["Restaurante", 75, "Alimentação"],
  ["Internet", 99.9, "Moradia"],
  ["Cinema", 60, "Lazer"],
  ["Farmácia", 45, "Saúde"],
  ["Tênis novo", 120, "Compras"],
  ["Curso online", 89, "Educação"],
  ["Café da manhã", 24.5, "Alimentação"],
  ["Uber", 32.9, "Transporte"],
  ["Delivery", 56, "Alimentação"],
  ["Livraria", 48, "Educação"],
  ["Conta de energia", 145, "Moradia"],
  ["Passeio no parque", 28, "Lazer"],
  ["Feira de domingo", 86.5, "Alimentação"],
  ["Estacionamento", 18, "Transporte"],
  ["Streaming", 29.9, "Lazer"],
  ["Consulta médica", 150, "Saúde"],
  ["Padaria", 21, "Alimentação"],
  ["Produtos para casa", 67.9, "Compras"],
  ["Conta de água", 72, "Moradia"],
  ["Ônibus", 10, "Transporte"],
  ["Lanche", 35, "Alimentação"],
  ["Presente", 95, "Compras"],
  ["Sorvete", 18, "Alimentação"],
  ["Manutenção da bicicleta", 65, "Transporte"],
  ["Jantar com amigos", 112, "Alimentação"],
  ["Pet shop", 54, "Outros"],
  ["Mercado", 145, "Alimentação"],
  ["Teatro", 70, "Lazer"],
  ["Material de estudo", 39, "Educação"],
  ["Farmácia", 32, "Saúde"],
  ["Almoço", 42, "Alimentação"],
  ["Café", 16, "Alimentação"],
];
export function createMockTransactions(now = new Date()): Transaction[] {
  const expenses = examples.map(([description, amount, category], i) => ({
    id: `demo-${i}`,
    description,
    amount,
    category,
    type: "expense" as const,
    date: daysAgo((i * 7 + 2) % 30, now),
    notes: "",
  }));
  const incomes = [
    ["Salário", 3500, 27],
    ["Freelance", 450, 17],
    ["Rendimento", 35, 7],
    ["Venda", 180, 3],
  ] as const;
  return [
    ...expenses,
    ...incomes.map(([description, amount, days], i) => ({
      id: `income-${i}`,
      description,
      amount,
      type: "income" as const,
      category: "Outros",
      date: daysAgo(days, now),
      notes: "",
    })),
  ];
}
export function filterTransactions(
  rows: Transaction[],
  period: Period,
  category = "all",
  now = new Date(),
) {
  const end = dateKey(now),
    start = period === "all" ? "" : daysAgo(Number(period) - 1, now);
  return rows.filter(
    (row) =>
      (period === "all" || (row.date >= start && row.date <= end)) &&
      (category === "all" || row.category === category),
  );
}
export function summarize(rows: Transaction[], period: Period, now = new Date()) {
  const income = rows.filter((r) => r.type === "income").reduce((sum, r) => sum + r.amount, 0);
  const expenses = rows.filter((r) => r.type === "expense");
  const expense = expenses.reduce((sum, r) => sum + r.amount, 0);
  const first = rows.reduce((min, r) => (r.date < min ? r.date : min), dateKey(now));
  const days =
    period === "all"
      ? Math.max(
          1,
          Math.round(
            (new Date(`${dateKey(now)}T12:00:00`).getTime() -
              new Date(`${first}T12:00:00`).getTime()) /
              86400000,
          ) + 1,
        )
      : Number(period);
  const grouped = new Map<string, number>();
  expenses.forEach((r) => grouped.set(r.category, (grouped.get(r.category) ?? 0) + r.amount));
  const categoryTotals = [...grouped]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
  const top = categoryTotals[0];
  const daily = Array.from({ length: days }, (_, i) => {
    const date = daysAgo(days - i - 1, now);
    return {
      date,
      label: date.slice(8) + "/" + date.slice(5, 7),
      value: expenses.filter((r) => r.date === date).reduce((sum, r) => sum + r.amount, 0),
    };
  });
  return {
    income,
    expense,
    average: expense / days,
    days,
    categoryTotals,
    daily,
    top,
    percentage: top && expense ? (top.value / expense) * 100 : 0,
  };
}
export function expenseChange(period: Period, expense: number, previousExpense: number) {
  return period !== "all" && previousExpense > 0
    ? ((expense - previousExpense) / previousExpense) * 100
    : null;
}
export function validTransaction(
  row: Pick<Transaction, "description" | "amount" | "category" | "date">,
) {
  return (
    row.description.trim().length > 0 &&
    Number.isFinite(row.amount) &&
    row.amount > 0 &&
    categories.some((c) => c === row.category) &&
    /^\d{4}-\d{2}-\d{2}$/.test(row.date) &&
    !Number.isNaN(new Date(`${row.date}T12:00:00`).getTime())
  );
}
