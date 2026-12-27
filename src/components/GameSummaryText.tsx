import { traduzirResumo } from "@/lib/translate/deepl";

/** Resumo do jogo em português (pelo DeepL), ou o original em inglês com um aviso. */
export async function GameSummaryText({ text }: { text: string }) {
  const result = await traduzirResumo(text);
  return (
    <div className="max-w-[65ch]">
      <p className="text-lg leading-relaxed text-zinc-200">{result.text}</p>
      <p className="mt-2 text-xs text-zinc-500">
        {result.translated ? "Traduzido automaticamente pelo DeepL" : "Resumo original em inglês"}
      </p>
    </div>
  );
}

export function SummarySkeleton() {
  return (
    <div role="status" aria-label="Carregando resumo" className="max-w-[65ch] space-y-2">
      {["w-full", "w-11/12", "w-2/3"].map((width) => (
        <div key={width} className={`h-4 ${width} animate-pulse rounded bg-zinc-800/70 motion-reduce:animate-none`} />
      ))}
    </div>
  );
}
