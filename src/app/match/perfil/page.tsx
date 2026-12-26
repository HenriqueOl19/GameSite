import { permanentRedirect } from "next/navigation";

/** O cartão de perfil de jogador saiu; links antigos caem no Match. */
export default function MatchPerfilPage() {
  permanentRedirect("/match");
}
