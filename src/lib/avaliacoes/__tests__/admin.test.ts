import { describe, expect, it } from "vitest";
import { isAdmin } from "../admin";

describe("isAdmin", () => {
  it("compara sem maiúsculas e espaços", () => {
    const env = { ADMIN_EMAILS: " Dono@Site.com , outro@x.com " };
    expect(isAdmin("dono@site.com", env)).toBe(true);
    expect(isAdmin("OUTRO@x.com", env)).toBe(true);
    expect(isAdmin("ana@x.com", env)).toBe(false);
  });
  it("sem lista ou e-mail vazio: ninguém", () => {
    expect(isAdmin("dono@site.com", {})).toBe(false);
    expect(isAdmin("", { ADMIN_EMAILS: "," })).toBe(false);
  });
});
