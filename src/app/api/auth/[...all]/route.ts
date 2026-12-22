import { getAuth } from "@/lib/conta/auth";

const notConfigured = () => Response.json({ error: "conta desligada" }, { status: 404 });

/** Rotas do Better Auth (entrar, sair, sessão, excluir conta). Sem conta configurada: 404. */
async function handle(request: Request): Promise<Response> {
  const auth = getAuth();
  return auth ? auth.handler(request) : notConfigured();
}

export const GET = handle;
export const POST = handle;
