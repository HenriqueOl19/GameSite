import { describe, expect, it } from "vitest";
import { authBaseURL, authConfigured, enabledProviders, providerNames } from "../config";

const FULL = {
  DATABASE_URL: "postgres://x",
  BETTER_AUTH_SECRET: "s".repeat(32),
  GOOGLE_CLIENT_ID: "g",
  GOOGLE_CLIENT_SECRET: "gs",
  DISCORD_CLIENT_ID: "d",
  DISCORD_CLIENT_SECRET: "ds",
};

describe("configuração da conta", () => {
  it("liga só com banco, segredo e pelo menos um provedor completo", () => {
    expect(authConfigured(FULL)).toBe(true);
    expect(authConfigured({ ...FULL, DATABASE_URL: "" })).toBe(false);
    expect(authConfigured({ ...FULL, BETTER_AUTH_SECRET: undefined })).toBe(false);
    expect(authConfigured({ ...FULL, GOOGLE_CLIENT_SECRET: "", DISCORD_CLIENT_ID: "" })).toBe(false);
    expect(authConfigured({})).toBe(false);
  });

  it("provedores com id e segredo", () => {
    expect(enabledProviders(FULL)).toEqual(["google", "discord"]);
    expect(enabledProviders({ ...FULL, GOOGLE_CLIENT_SECRET: "" })).toEqual(["discord"]);
  });

  it("endereço base: BETTER_AUTH_URL, senão o site na Vercel, senão localhost", () => {
    expect(authBaseURL({ BETTER_AUTH_URL: "http://localhost:3001" }, "https://site.app")).toBe("http://localhost:3001");
    expect(authBaseURL({ VERCEL: "1" }, "https://site.app")).toBe("https://site.app");
    expect(authBaseURL({}, "https://site.app")).toBe("http://localhost:3000");
    // Na Vercel, um BETTER_AUTH_URL copiado do computador (localhost) quebraria o login: usa o endereço do site.
    expect(authBaseURL({ VERCEL: "1", BETTER_AUTH_URL: "http://localhost:3000" }, "https://site.app")).toBe("https://site.app");
    expect(authBaseURL({ VERCEL: "1", BETTER_AUTH_URL: "https://outro.app/" }, "https://site.app")).toBe("https://outro.app");
  });
});

describe("providerNames", () => {
  it("nomeia só os provedores ligados", () => {
    expect(providerNames(["google"])).toBe("o Google");
    expect(providerNames(["google", "discord"])).toBe("o Google ou o Discord");
    expect(providerNames([])).toBe("o Google");
  });
});
