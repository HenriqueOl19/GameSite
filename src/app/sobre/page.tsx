import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Sobre o SavePoint",
  description: "O que é o SavePoint, o que dá para fazer nele e de onde vêm as notas, os tempos para zerar e os preços.",
  alternates: { canonical: "/sobre" },
};

const P = "mt-3 text-zinc-300";
const H2 = "mt-10 font-display text-xl font-bold text-white";
const LINK = "font-semibold text-cyan-300 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300";

const FEATURES: { href: string; name: string; text: string }[] = [
  { href: "/em-alta", name: "Em alta", text: "o que está sendo jogado agora, com nota, tempo para zerar e preço." },
  { href: "/match", name: "Match de jogos", text: "arraste capas e receba jogos parecidos com os que você curte." },
  { href: "/promocoes", name: "Promoções", text: "os descontos da semana nas lojas brasileiras, em reais." },
  { href: "/minha-lista", name: "Minha lista", text: "o que você quer jogar, está jogando, pausou ou já zerou, com aviso quando um desejo entra em promoção." },
  { href: "/listas", name: "Listas da comunidade", text: "seleções feitas por outros jogadores." },
  { href: "/desafio", name: "Desafio diário", text: "adivinhe o jogo pela capa pixelada." },
];

const SOURCES: { name: string; text: string }[] = [
  { name: "IGDB", text: "fichas dos jogos, capas, notas da crítica, tempo para zerar e datas de lançamento." },
  { name: "Steam", text: "avaliações dos jogadores em português e, se você importar, as horas que já jogou." },
  { name: "Lojas", text: "preços em reais da Steam, GOG, PlayStation Store, Xbox, Nintendo eShop e App Store, atualizados a cada poucas horas." },
  { name: "Game Pass e PS Plus", text: "os catálogos públicos de cada serviço." },
  { name: "DeepL", text: "tradução dos resumos dos jogos para o português." },
  { name: "OpenAI", text: "verifica se textos enviados à comunidade têm conteúdo ofensivo, antes de publicar." },
];

/** Quem somos, o que dá para fazer e de onde vêm os dados. */
export default function SobrePage() {
  return (
    <article className="max-w-3xl pt-8">
      <h1 className="font-menu text-3xl font-semibold text-white sm:text-4xl">Sobre o SavePoint</h1>
      <p className="mt-4 text-lg text-zinc-200">
        O SavePoint ajuda você a decidir o que jogar: mostra o que está em alta, quanto tempo leva para zerar, onde está mais barato e o
        que combina com o seu gosto.
      </p>
      <p className={P}>É um projeto pessoal, sem fins lucrativos: não tem anúncios, não cobra nada e não vende dados.</p>

      <section aria-labelledby="sobre-recursos">
        <h2 id="sobre-recursos" className={H2}>
          O que dá para fazer
        </h2>
        <ul className="mt-3 space-y-2 text-zinc-300">
          {FEATURES.map((f) => (
            <li key={f.href}>
              <Link href={f.href} className={LINK}>
                {f.name}
              </Link>
              : {f.text}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="sobre-fontes">
        <h2 id="sobre-fontes" className={H2}>
          De onde vêm os dados
        </h2>
        <dl className="mt-3 space-y-3">
          {SOURCES.map((s) => (
            <div key={s.name} className="panel px-4 py-3">
              <dt className="font-semibold text-white">{s.name}</dt>
              <dd className="mt-0.5 text-sm text-zinc-300 first-letter:uppercase">{s.text}</dd>
            </div>
          ))}
        </dl>
        <p className={P}>
          Preços e catálogos mudam a qualquer momento. Confira na loja antes de comprar. Nomes, capas e marcas pertencem aos seus donos;
          o SavePoint não tem ligação com eles.
        </p>
      </section>

      <section aria-labelledby="sobre-dados">
        <h2 id="sobre-dados" className={H2}>
          Seus dados
        </h2>
        <p className={P}>
          Sem conta, sua lista fica só no seu navegador. Com conta, ela vai junto para qualquer aparelho. Os detalhes estão em{" "}
          <Link href="/privacidade" className={LINK}>
            Privacidade
          </Link>
          .
        </p>
      </section>
    </article>
  );
}
