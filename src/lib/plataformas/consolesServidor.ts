import "server-only";
import { cookies } from "next/headers";
import type { PlatformFamily } from "@/lib/catalog/types";
import { CONSOLES_COOKIE, parseConsolesCookie } from "./consoles";

/** Os consoles da pessoa, pelo cookie que o navegador mantém (ver ConsolesCookieSync). Sem cookie: nenhum. */
export async function getMyConsoles(): Promise<PlatformFamily[]> {
  return parseConsolesCookie((await cookies()).get(CONSOLES_COOKIE)?.value);
}
