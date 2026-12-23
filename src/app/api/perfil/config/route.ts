import { json, readJson, withUser } from "@/lib/conta/rota";
import { profileHandle } from "@/lib/comunidade/handle";
import { getShowList, setShowList } from "@/lib/comunidade/perfil";
import { isRecord } from "@/lib/isRecord";

/** Opções do seu perfil público: { showList, handle }. */
export async function GET(request: Request) {
  return withUser(request, async (user, db) => json({ showList: await getShowList(db, user.id), handle: profileHandle(user.name, user.id) }));
}

/** Liga/desliga "Mostrar minha lista no perfil público". */
export async function PUT(request: Request) {
  return withUser(request, async (user, db) => {
    const v = await readJson(request);
    if (!isRecord(v) || typeof v.showList !== "boolean") return json({ error: "inválido" }, 400);
    await setShowList(db, user.id, v.showList);
    return json({ showList: v.showList, handle: profileHandle(user.name, user.id) });
  });
}
