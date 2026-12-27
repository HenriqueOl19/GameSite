"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useConta } from "@/lib/browser/conta";
import { useGosto } from "@/lib/browser/gosto";
import { isBot, shouldOnboard } from "@/lib/perfil/gosto";

/** Quem está conectado e ainda não configurou vai para /comecar e depois volta para cá. Sem conta, nada. */
export function ComecarRedirect() {
  const router = useRouter();
  const pathname = usePathname();
  const gosto = useGosto();
  const signedIn = useConta().status === "user";
  useEffect(() => {
    if (!signedIn || gosto === null || !shouldOnboard(gosto, Date.now()) || isBot(navigator.userAgent)) return;
    router.replace(`/comecar?voltar=${encodeURIComponent(pathname)}`);
  }, [signedIn, gosto, pathname, router]);
  return null;
}
