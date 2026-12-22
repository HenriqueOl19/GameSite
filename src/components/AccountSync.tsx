"use client";

import { useEffect } from "react";
import { loadConta } from "@/lib/browser/conta";

/** Lê a conta uma vez por visita (as páginas continuam estáticas; a sessão é lida no navegador). */
export function AccountSync() {
  useEffect(() => {
    void loadConta();
  }, []);
  return null;
}
