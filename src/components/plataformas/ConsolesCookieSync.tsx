"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useMyPlatforms } from "@/lib/browser/plataformas";
import { CONSOLES_COOKIE, consolesCookieValue } from "@/lib/plataformas/consoles";

const ONE_YEAR = 60 * 60 * 24 * 365;

function readCookie(): string {
  return document.cookie.split("; ").find((c) => c.startsWith(`${CONSOLES_COOKIE}=`))?.slice(CONSOLES_COOKIE.length + 1) ?? "";
}

/**
 * Copia "Meus consoles" (guardados no navegador) para um cookie, que o servidor lê para montar as listas
 * só com jogos desses consoles. Quando muda, recarrega os dados da página já com o filtro novo.
 */
export function ConsolesCookieSync() {
  const mine = useMyPlatforms();
  const router = useRouter();
  useEffect(() => {
    if (mine === null) return;
    const value = consolesCookieValue(mine);
    if (value === readCookie()) return;
    document.cookie = value
      ? `${CONSOLES_COOKIE}=${value}; path=/; max-age=${ONE_YEAR}; samesite=lax`
      : `${CONSOLES_COOKIE}=; path=/; max-age=0; samesite=lax`;
    router.refresh();
  }, [mine, router]);
  return null;
}
