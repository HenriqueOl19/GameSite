"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useGosto } from "@/lib/browser/gosto";
import { isBot, shouldOnboard } from "@/lib/perfil/gosto";

/** Na primeira visita (ou sem configuração), leva a pessoa para /comecar e depois de volta para cá. */
export function ComecarRedirect() {
  const router = useRouter();
  const pathname = usePathname();
  const gosto = useGosto();
  useEffect(() => {
    if (gosto === null || !shouldOnboard(gosto, Date.now()) || isBot(navigator.userAgent)) return;
    router.replace(`/comecar?voltar=${encodeURIComponent(pathname)}`);
  }, [gosto, pathname, router]);
  return null;
}
