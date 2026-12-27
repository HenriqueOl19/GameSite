import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ getAuth: vi.fn(), getSessionUser: vi.fn(), getTaste: vi.fn(), setTaste: vi.fn() }));
vi.mock("@/lib/conta/auth", () => ({ getAuth: () => m.getAuth(), getSessionUser: (r: Request) => m.getSessionUser(r) }));
vi.mock("@/lib/conta/db", () => ({ getPool: () => ({ query: vi.fn() }) }));
vi.mock("@/lib/perfil/dados", () => ({ getTaste: (...a: unknown[]) => m.getTaste(...a), setTaste: (...a: unknown[]) => m.setTaste(...a) }));

import { GET, PUT } from "../route";

const ORIGIN = "http://localhost:3000";
const req = (method: string, body?: unknown) =>
  new Request(`${ORIGIN}/api/conta/gosto`, { method, headers: { "content-type": "application/json", origin: ORIGIN }, body: body === undefined ? undefined : JSON.stringify(body) });

beforeEach(() => {
  for (const f of Object.values(m)) f.mockReset();
  m.getAuth.mockReturnValue({});
  m.getSessionUser.mockResolvedValue({ id: "u1", name: "Ana", email: "a@x.com", image: null });
});

describe("/api/conta/gosto", () => {
  it("GET devolve o gosto da conta (ou null)", async () => {
    m.getTaste.mockResolvedValue(null);
    expect(await (await GET(req("GET"))).json()).toEqual({ gosto: null });
  });

  it("PUT guarda só o que é válido; formato errado 400; sem sessão 401", async () => {
    const res = await PUT(req("PUT", { gosto: { gosta: ["rpg", "x"], evita: [], amados: [], feitoEm: 9, puladoEm: null } }));
    const expected = { gosta: ["rpg"], evita: [], amados: [], feitoEm: 9, puladoEm: null, naoCurti: [], rejeicoes: {}, mantidos: [] };
    expect(await res.json()).toEqual({ gosto: expected });
    expect(m.setTaste.mock.calls[0].slice(1)).toEqual(["u1", expected]);
    expect((await PUT(req("PUT", { gosto: "rpg" }))).status).toBe(400);
    m.getSessionUser.mockResolvedValue(null);
    expect((await PUT(req("PUT", { gosto: expected }))).status).toBe(401);
  });
});
