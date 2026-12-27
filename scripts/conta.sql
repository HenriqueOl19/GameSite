-- Tabelas dos dados da conta. As do login (user, session, account, verification) são do Better Auth.
create table if not exists list_items (
  user_id text not null references "user"(id) on delete cascade,
  slug text not null,
  status text not null check (status in ('quero', 'jogando', 'pausado', 'desejo', 'zerei')),
  added_at bigint not null,
  target integer check (target is null or target > 0),
  game jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, slug)
);

-- Rodada 4: quando zerou (retrospectiva) e a ordem no "Quero jogar".
alter table list_items add column if not exists finished_at bigint;
alter table list_items add column if not exists position bigint;
alter table list_items add column if not exists steam_minutes bigint;

create table if not exists recent_views (
  user_id text not null references "user"(id) on delete cascade,
  slug text not null,
  viewed_at bigint not null,
  game jsonb not null,
  primary key (user_id, slug)
);

-- Avaliações da comunidade (só de quem zerou; moderadas antes de salvar).
create table if not exists reviews (
  id bigserial primary key,
  user_id text not null references "user"(id) on delete cascade,
  slug text not null,
  game_name text not null,
  stars smallint not null check (stars between 1 and 5),
  body text not null,
  status text not null default 'visible' check (status in ('visible', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, slug)
);
create index if not exists reviews_slug_idx on reviews (slug, status, id desc);

create table if not exists review_reports (
  review_id bigint not null references reviews(id) on delete cascade,
  user_id text not null references "user"(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (review_id, user_id)
);

-- Envios (aprovados ou não) para o limite por hora; o fórum reaproveita.
create table if not exists submission_log (
  user_id text not null references "user"(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists submission_log_idx on submission_log (user_id, created_at);

-- Fórum por jogo: tópicos e respostas (moderados antes de salvar).
create table if not exists forum_topics (
  id bigserial primary key,
  slug text not null,
  game_name text not null,
  user_id text references "user"(id) on delete set null,
  tag text not null check (tag in ('dicas', 'platina', 'bugs', 'geral')),
  title text not null,
  body text not null,
  spoiler boolean not null default false,
  status text not null default 'visible' check (status in ('visible', 'hidden')),
  deleted boolean not null default false,
  edited boolean not null default false,
  reply_count integer not null default 0,
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists forum_topics_slug_idx on forum_topics (slug, status, last_activity_at desc);

create table if not exists forum_replies (
  id bigserial primary key,
  topic_id bigint not null references forum_topics(id) on delete cascade,
  user_id text not null references "user"(id) on delete cascade,
  body text not null,
  spoiler boolean not null default false,
  status text not null default 'visible' check (status in ('visible', 'hidden')),
  edited boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists forum_replies_topic_idx on forum_replies (topic_id, id);

create table if not exists forum_reports (
  kind text not null check (kind in ('topic', 'reply')),
  target_id bigint not null,
  user_id text not null references "user"(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (kind, target_id, user_id)
);

-- Excluir a conta: respostas da pessoa somem; tópicos dela somem (sem respostas de outros) ou viram "apagado".
create or replace function forum_user_cleanup() returns trigger language plpgsql as $$
begin
  update forum_topics t set
    reply_count = (select count(*) from forum_replies r where r.topic_id = t.id and r.status = 'visible' and r.user_id <> old.id),
    last_activity_at = greatest(t.created_at, coalesce((select max(r.created_at) from forum_replies r where r.topic_id = t.id and r.status = 'visible' and r.user_id <> old.id), t.created_at))
  where t.id in (select topic_id from forum_replies where user_id = old.id);
  delete from forum_replies where user_id = old.id;
  delete from forum_topics t where t.user_id = old.id and not exists (select 1 from forum_replies r where r.topic_id = t.id);
  update forum_topics set deleted = true, title = '', body = '', spoiler = false, user_id = null where user_id = old.id;
  return old;
end;
$$;
drop trigger if exists forum_user_cleanup on "user";
create trigger forum_user_cleanup before delete on "user" for each row execute function forum_user_cleanup();

-- Comunidade: votos "Útil" (avaliações e respostas), resposta que resolveu e opções do perfil público.
create table if not exists helpful_votes (
  kind text not null check (kind in ('review', 'reply')),
  target_id bigint not null,
  user_id text not null references "user"(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (kind, target_id, user_id)
);
create index if not exists helpful_votes_target_idx on helpful_votes (kind, target_id);

alter table forum_topics add column if not exists solution_reply_id bigint references forum_replies(id) on delete set null;

create table if not exists profile_settings (
  user_id text primary key references "user"(id) on delete cascade,
  show_list boolean not null default false
);
alter table profile_settings add column if not exists show_goal boolean not null default false;

-- Metas do ano: quantos jogos zerar.
create table if not exists user_goals (
  user_id text not null references "user"(id) on delete cascade,
  year int not null,
  target int not null check (target between 1 and 365),
  primary key (user_id, year)
);

-- Histórico de preços: jogos acompanhados e um preço por loja por dia (fuso de Brasília).
create table if not exists price_watch (
  slug text primary key,
  name text not null,
  store_ids jsonb not null,
  last_seen_at timestamptz not null default now(),
  last_checked_day date
);
create index if not exists price_watch_checked_idx on price_watch (last_checked_day nulls first);

create table if not exists price_history (
  slug text not null,
  store text not null,
  day date not null,
  final integer not null,
  initial integer not null,
  primary key (slug, store, day)
);
create index if not exists price_history_slug_day_idx on price_history (slug, day);

-- Avisos do sininho (chave de não repetir por pessoa) e jogos seguidos.
create table if not exists notifications (
  id bigserial primary key,
  user_id text not null references "user"(id) on delete cascade,
  kind text not null,
  dedupe_key text not null,
  text text not null,
  href text not null,
  image text,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique (user_id, dedupe_key)
);
create index if not exists notifications_user_idx on notifications (user_id, id desc);

create table if not exists game_follows (
  user_id text not null references "user"(id) on delete cascade,
  slug text not null,
  name text not null,
  cover_url text,
  created_at timestamptz not null default now(),
  primary key (user_id, slug)
);
create index if not exists game_follows_slug_idx on game_follows (slug);

-- Preço-alvo já avisado: existe enquanto o preço segue no alvo; some quando passa dele.
create table if not exists price_alert_state (
  user_id text not null references "user"(id) on delete cascade,
  slug text not null,
  primary key (user_id, slug)
);

-- Listas da comunidade: listas temáticas públicas (ou só da pessoa), curtidas e denúncias.
create table if not exists community_lists (
  id bigserial primary key,
  user_id text not null references "user"(id) on delete cascade,
  title text not null,
  description text not null default '',
  numbered boolean not null default false,
  is_public boolean not null default true,
  status text not null default 'visible' check (status in ('visible', 'hidden')),
  game_count integer not null default 0,
  likes integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists community_lists_user_idx on community_lists (user_id, updated_at desc);
create index if not exists community_lists_public_idx on community_lists (is_public, status, created_at desc);

create table if not exists community_list_items (
  list_id bigint not null references community_lists(id) on delete cascade,
  position integer not null,
  slug text not null,
  game jsonb not null,
  note text not null default '',
  primary key (list_id, slug)
);
create index if not exists community_list_items_slug_idx on community_list_items (slug);

create table if not exists list_likes (
  list_id bigint not null references community_lists(id) on delete cascade,
  user_id text not null references "user"(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (list_id, user_id)
);
create index if not exists list_likes_recent_idx on list_likes (created_at);

create table if not exists list_reports (
  list_id bigint not null references community_lists(id) on delete cascade,
  user_id text not null references "user"(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (list_id, user_id)
);

-- Clube do jogo do mês. month = 'AAAA-MM' no fuso de Brasília.
alter table forum_topics drop constraint if exists forum_topics_tag_check;
alter table forum_topics add constraint forum_topics_tag_check check (tag in ('dicas', 'platina', 'bugs', 'geral', 'clube'));
create table if not exists club_months (
  month text primary key,
  slug text not null,
  game jsonb not null,
  created_at timestamptz not null default now()
);
-- Candidatos que disputam o mês `month` (votação do dia 20 ao fim do mês anterior).
create table if not exists club_candidates (
  month text not null,
  slug text not null,
  game jsonb not null,
  position int not null,
  primary key (month, slug)
);
create table if not exists club_votes (
  month text not null,
  user_id text not null references "user"(id) on delete cascade,
  slug text not null,
  updated_at timestamptz not null default now(),
  primary key (month, user_id)
);
create table if not exists club_members (
  month text not null,
  user_id text not null references "user"(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (month, user_id)
);
create table if not exists club_topics (
  month text not null,
  week int not null,
  topic_id bigint not null references forum_topics(id) on delete cascade,
  primary key (month, week)
);

-- Seguir pessoas: quem segue quem (a atividade aparece em /seguindo).
create table if not exists user_follows (
  follower_id text not null references "user"(id) on delete cascade,
  followee_id text not null references "user"(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index if not exists user_follows_followee_idx on user_follows (followee_id);

-- Desafio diário "Que jogo é esse?": só contagens anônimas por dia (tentativas 1–6; 0 = não acertou).
create table if not exists daily_results (
  day text not null,
  attempts smallint not null check (attempts between 0 and 6),
  players integer not null default 0,
  primary key (day, attempts)
);

-- Meus consoles: as plataformas que a pessoa tem (pc, playstation, xbox, nintendo, mobile).
alter table profile_settings add column if not exists platforms text[] not null default '{}';

-- Gosto do jogador (configuração de /comecar): estilos que curte/dispensa, jogos amados e quando terminou/pulou.
alter table profile_settings add column if not exists taste jsonb;

-- Situação "pausado" na lista (o check acima só vale para tabelas novas).
alter table list_items drop constraint if exists list_items_status_check;
alter table list_items add constraint list_items_status_check check (status in ('quero', 'jogando', 'pausado', 'desejo', 'zerei'));
