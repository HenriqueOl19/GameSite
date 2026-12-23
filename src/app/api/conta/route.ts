import { getAuth, getSessionUser } from "@/lib/conta/auth";
import { enabledProviders } from "@/lib/conta/config";
import { getDados, type Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";
import { profileHandle } from "@/lib/comunidade/handle";
import { json } from "@/lib/conta/rota";

/** Estado da conta para o navegador: desligada, sem sessão, ou usuário com os dados dele. */
export async function GET(request: Request) {
  if (!getAuth()) return json({ enabled: false });
  const providers = enabledProviders();
  try {
    const user = await getSessionUser(request);
    if (!user) return json({ enabled: true, providers, user: null });
    const dados = await getDados(getPool() as unknown as Db, user.id);
    return json({ enabled: true, providers, user: { name: user.name, email: user.email, image: user.image, handle: profileHandle(user.name, user.id) }, dados });
  } catch {
    return json({ enabled: true, providers, user: null, error: "indisponível" }, 503);
  }
}
