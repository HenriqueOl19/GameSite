import type { Metadata } from "next";
import Link from "next/link";
import { enabledProviders, providerNames } from "@/lib/conta/config";

export const metadata: Metadata = {
  title: "Privacidade — SavePoint",
  description: "O que o SavePoint guarda sobre você, onde fica e como apagar.",
  alternates: { canonical: "/privacidade" },
};

const P = "mt-3 text-zinc-300";
const H2 = "mt-8 font-display text-xl font-bold text-white";

/** O que o site guarda e como apagar (texto simples, LGPD). */
export default function PrivacidadePage() {
  return (
    <article className="max-w-3xl pt-8">
      <h1 className="font-menu text-3xl font-semibold text-white sm:text-4xl">Privacidade</h1>
      <p className={P}>O SavePoint é um projeto sem fins lucrativos. Não tem anúncios e não vende nem compartilha dados.</p>

      <h2 className={H2}>Sem conta</h2>
      <p className={P}>
        A Minha lista, os preços-alvo, os vistos recentemente e a comparação ficam só no seu navegador. Nada disso é enviado para o
        servidor.
      </p>

      <h2 className={H2}>Com conta</h2>
      <p className={P}>
        Ao entrar com {providerNames(enabledProviders())}, guardamos seu nome, e-mail e foto (vindos de lá) e os jogos da sua lista, com a situação,
        o preço-alvo e os vistos recentemente. Isso serve só para sua lista aparecer em qualquer aparelho. Não recebemos sua senha.
      </p>
      <p className={P}>Um cookie de sessão mantém você conectado. Ao sair, a cópia da lista neste navegador é apagada.</p>

      <h2 className={H2}>Avaliações</h2>
      <p className={P}>
        Quem zerou um jogo pode avaliá-lo. A nota, o texto, seu primeiro nome com a inicial do sobrenome e sua foto ficam públicos na
        página do jogo; o e-mail nunca aparece. Antes de publicar, o texto é enviado à OpenAI só para verificar se tem conteúdo ofensivo
        ou perigoso. Você pode editar ou apagar sua avaliação quando quiser.
      </p>

      <h2 className={H2}>Fórum</h2>
      <p className={P}>
        Tópicos e respostas do fórum ficam públicos, com seu primeiro nome, a inicial do sobrenome e sua foto. Antes de publicar, o
        texto é enviado à OpenAI só para verificar se tem conteúdo ofensivo ou perigoso. Você pode editar ou apagar o que escreveu, e ao
        excluir a conta suas respostas são apagadas e seus tópicos deixam de mostrar o que você escreveu.
      </p>

      <h2 className={H2}>Perfil público</h2>
      <p className={P}>
        Quem tem conta ganha uma página de perfil com o primeiro nome, a inicial do sobrenome, a foto, o mês em que entrou, as avaliações
        e os tópicos do fórum, ou seja, só o que já é público. Sua lista de jogos só aparece no perfil se você ligar “Mostrar minha
        lista no perfil público” em <Link href="/conta" className="underline hover:text-white">Minha conta</Link>; vem desligado. Os votos
        “Útil” aparecem só como número, sem dizer quem votou. Perfis não são enviados para buscadores.
      </p>

      <h2 className={H2}>Avisos e jogos seguidos</h2>
      <p className={P}>
        Os avisos do sininho (preço-alvo, respostas no fórum, lançamentos e tópicos novos) e os jogos que você segue ficam guardados na
        sua conta, visíveis só para você. Os avisos são apagados depois de 90 dias. Nada é enviado por e-mail. Para parar de seguir um
        jogo, use “Deixar de seguir” em <Link href="/conta" className="underline hover:text-white">Minha conta</Link> ou na página do jogo.
      </p>

      <h2 className={H2}>Busca com IA</h2>
      <p className={P}>
        Na busca com IA, só o texto do seu pedido é enviado à IA do Google (Gemini), para virar filtros de busca. Nada da sua conta,
        da sua lista ou do seu aparelho vai junto. Como o Google pode usar esses textos para melhorar os serviços dele, não escreva
        dados pessoais no pedido.
      </p>

      <h2 className={H2}>Apagar seus dados</h2>
      <p className={P}>
        Em <Link href="/conta" className="underline hover:text-white">Minha conta</Link>, o botão “Excluir minha conta” apaga a conta e
        tudo que está guardado nela, na hora.
      </p>

      <h2 className={H2}>De onde vêm os jogos e preços</h2>
      <p className={P}>
        Os dados dos jogos vêm do IGDB; os preços, das páginas públicas das lojas. Os links para as lojas não são de afiliado.
      </p>
    </article>
  );
}
