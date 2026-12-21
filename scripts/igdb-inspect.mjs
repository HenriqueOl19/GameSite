// Confere IDs do IGDB usados pelo site.
// Uso: node scripts/igdb-inspect.mjs [slug-de-palavra-chave ...]
// Lê IGDB_CLIENT_ID e IGDB_CLIENT_SECRET de .env.local.

process.loadEnvFile(".env.local");
const { IGDB_CLIENT_ID: clientId, IGDB_CLIENT_SECRET: clientSecret } = process.env;
if (!clientId || !clientSecret) {
  console.error("Preencha IGDB_CLIENT_ID e IGDB_CLIENT_SECRET em .env.local");
  process.exit(1);
}

const tokenUrl = new URL("https://id.twitch.tv/oauth2/token");
tokenUrl.searchParams.set("client_id", clientId);
tokenUrl.searchParams.set("client_secret", clientSecret);
tokenUrl.searchParams.set("grant_type", "client_credentials");
const tokenRes = await fetch(tokenUrl, { method: "POST" });
if (!tokenRes.ok) {
  console.error("Falha ao obter token:", tokenRes.status, await tokenRes.text());
  process.exit(1);
}
const { access_token: token } = await tokenRes.json();

async function query(endpoint, body) {
  const res = await fetch(`https://api.igdb.com/v4/${endpoint}`, {
    method: "POST",
    headers: { "Client-ID": clientId, Authorization: `Bearer ${token}`, Accept: "application/json" },
    body,
  });
  if (!res.ok) return `ERRO ${res.status}: ${await res.text()}`;
  return res.json();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const show = (title, data) => console.log(`\n== ${title} ==\n` + JSON.stringify(data, null, 1));

show("popularity_types", await query("popularity_types", "fields id,name,popularity_source; limit 50;"));
await sleep(300);
show("genres", await query("genres", "fields id,name,slug; limit 100; sort id asc;"));
await sleep(300);
show("themes", await query("themes", "fields id,name,slug; limit 100; sort id asc;"));
await sleep(300);
show("game_types", await query("game_types", "fields id,type; limit 50; sort id asc;"));

for (const slug of process.argv.slice(2)) {
  await sleep(300);
  show(`keyword "${slug}"`, await query("keywords", `fields id,name,slug; where slug = "${slug}";`));
}
