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
