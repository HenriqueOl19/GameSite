import type { Metadata } from "next";
import { MyList } from "@/components/MyList";

export const metadata: Metadata = { title: "Minha lista — SavePoint" };

export default function MinhaListaPage() {
  return (
    <div className="pt-8">
      <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">Minha lista</h1>
      <MyList />
    </div>
  );
}
