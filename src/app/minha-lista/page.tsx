import type { Metadata } from "next";
import { MyList } from "@/components/MyList";

export const metadata: Metadata = { title: "Minha lista — SavePoint" };

export default function MinhaListaPage() {
  return (
    <div className="pt-8">
      <p className="font-pixel text-sm text-cyan-300">Arquivos salvos</p>
      <h1 className="mt-1 font-menu text-3xl font-semibold text-white sm:text-4xl">Minha lista</h1>
      <MyList />
    </div>
  );
}
