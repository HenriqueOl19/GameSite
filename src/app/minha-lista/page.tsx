import type { Metadata } from "next";
import { MyList } from "@/components/MyList";

export const metadata: Metadata = { title: "Minha lista — SavePoint", robots: { index: false } };

export default function MinhaListaPage() {
  return (
    <div className="pt-8">
      <h1 className="font-menu text-4xl font-semibold text-white sm:text-5xl">Minha lista</h1>
      <MyList />
    </div>
  );
}
