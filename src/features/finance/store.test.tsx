import { act, fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FinanceProvider, useFinance, friendlyError } from "./store";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  from: vi.fn(),
  signOut: vi.fn(),
  success: vi.fn(),
  navigate: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { getUser: mocks.getUser, signOut: mocks.signOut }, from: mocks.from },
}));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mocks.navigate }));
vi.mock("sonner", () => ({ toast: { success: mocks.success, error: vi.fn() } }));

const row = {
  id: "saved-id",
  description: "Salário",
  amount: 100,
  type: "income" as const,
  category: "Outros",
  date: "2026-12-08",
  notes: "",
};
let finishInsert: (value: unknown) => void;
let inserted: unknown;
let storedRows: (typeof row)[] = [];
function Probe() {
  const store = useFinance();
  return (
    <>
      <p>{store.ready ? `Pronto: ${store.transactions.length}` : "Carregando"}</p>
      <button onClick={() => void store.save(row)}>Salvar</button>
      <button onClick={() => void store.signOut()}>Sair</button>
    </>
  );
}
function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <FinanceProvider>
        <Probe />
      </FinanceProvider>
    </QueryClientProvider>,
  );
  return client;
}
beforeEach(() => {
  vi.clearAllMocks();
  inserted = undefined;
  storedRows = [];
  mocks.getUser.mockResolvedValue({
    data: { user: { id: "owner", email: "test@example.com" } },
    error: null,
  });
  mocks.signOut.mockResolvedValue({ error: null });
  mocks.from.mockImplementation((table: string) => {
    let inserting = false;
    let rangeStart = 0;
    let rangeEnd = 999;
    const builder = {
      select: vi.fn(() => builder),
      eq: vi.fn(() => builder),
      order: vi.fn(() => builder),
      abortSignal: vi.fn(() => builder),
      range: vi.fn((start: number, end: number) => {
        rangeStart = start;
        rangeEnd = end;
        return builder;
      }),
      then: (resolve: (result: { data: (typeof row)[]; error: null }) => unknown) =>
        Promise.resolve({ data: storedRows.slice(rangeStart, rangeEnd + 1), error: null }).then(
          resolve,
        ),
      insert: vi.fn((payload: unknown) => {
        inserted = payload;
        inserting = true;
        return builder;
      }),
      single: vi.fn(() =>
        inserting
          ? new Promise((resolve) => {
              finishInsert = (value) => {
                storedRows = [row];
                resolve(value);
              };
            })
          : Promise.resolve({
              data: {
                id: "owner",
                full_name: "Test",
                email: "test@example.com",
                created_at: "2026-12-08",
              },
              error: null,
            }),
      ),
    };
    if (table !== "profiles" && table !== "transactions") throw new Error("Unexpected table");
    return builder;
  });
});
afterEach(cleanup);

describe("Password error feedback", () => {
  it("explains the weak-password rejection returned by Cloud", () => {
    const error = new Error(
      "Password is known to be weak and easy to guess, please choose a different one.",
    );
    expect(friendlyError(error, "Não foi possível criar sua conta.")).toBe(
      "Senha muito fraca ou comum. Escolha uma senha mais segura.",
    );
  });
  it("recognizes the weak-password code even when the provider wording changes", () => {
    const error = Object.assign(new Error("Password rejected"), { code: "weak_password" });
    expect(friendlyError(error, "Não foi possível criar sua conta.")).toBe(
      "Senha muito fraca ou comum. Escolha uma senha mais segura.",
    );
  });
  it("does not label an unrelated failure as a weak password", () => {
    expect(friendlyError(new Error("Network unavailable"), "Não foi possível criar sua conta.")).toBe(
      "Não foi possível criar sua conta.",
    );
  });
});

describe("Cloud finance state", () => {
  it("starts an account with no mock transactions", async () => {
    setup();
    expect(await screen.findByText("Pronto: 0")).toBeInTheDocument();
  });
  it("loads every transaction even when the account exceeds one request's limit", async () => {
    storedRows = Array.from({ length: 1001 }, (_, index) => ({ ...row, id: `row-${index}` }));
    setup();
    expect(await screen.findByText("Pronto: 1001")).toBeInTheDocument();
  });
  it("assigns the authenticated owner and waits for confirmation before success", async () => {
    const client = setup();
    await screen.findByText("Pronto: 0");
    fireEvent.click(screen.getByText("Salvar"));
    await waitFor(() =>
      expect(inserted).toEqual(expect.objectContaining({ user_id: "owner", amount: 100 })),
    );
    expect(mocks.success).not.toHaveBeenCalled();
    await act(async () => finishInsert({ data: row, error: null }));
    await waitFor(() => expect(mocks.success).toHaveBeenCalledWith("Registro salvo com sucesso."));
    expect(client.getQueryData(["transactions", "owner"])).toEqual([row]);
  });
  it("does not restore private cache when an in-flight write finishes after logout", async () => {
    const client = setup();
    await screen.findByText("Pronto: 0");
    fireEvent.click(screen.getByText("Salvar"));
    await waitFor(() => expect(inserted).toBeDefined());
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    fireEvent.click(screen.getByText("Sair"));
    await waitFor(() => expect(mocks.signOut).toHaveBeenCalled());
    await act(async () => finishInsert({ data: row, error: null }));
    await waitFor(() =>
      expect(mocks.navigate).toHaveBeenCalledWith({ to: "/auth", replace: true }),
    );
    expect(client.getQueryData(["transactions", "owner"])).toBeUndefined();
    expect(mocks.success).not.toHaveBeenCalled();
  });
});
