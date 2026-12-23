-- Tabelas dos dados da conta. As do login (user, session, account, verification) são do Better Auth.
create table if not exists list_items (
  user_id text not null references "user"(id) on delete cascade,
  slug text not null,
  status text not null check (status in ('quero', 'jogando', 'desejo', 'zerei')),
  added_at bigint not null,
  target integer check (target is null or target > 0),
  game jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, slug)
);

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
