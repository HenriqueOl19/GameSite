import { describe, expect, it, vi } from "vitest";

const getAuth = vi.fn();
vi.mock("@/lib/conta/auth", () => ({ getAuth: () => getAuth() }));

import { GET, POST } from "../[...all]/route";

describe("/api/auth", () => {
  it("sem conta configurada responde 404", async () => {
    getAuth.mockReturnValue(null);
    expect((await GET(new Request("http://localhost/api/auth/get-session"))).status).toBe(404);
    expect((await POST(new Request("http://localhost/api/auth/sign-in/social", { method: "POST" }))).status).toBe(404);
  });

  it("com conta, repassa ao Better Auth", async () => {
    const handler = vi.fn(async () => new Response("ok"));
    getAuth.mockReturnValue({ handler });
    const res = await GET(new Request("http://localhost/api/auth/get-session"));
    expect(await res.text()).toBe("ok");
    expect(handler).toHaveBeenCalled();
  });
});
