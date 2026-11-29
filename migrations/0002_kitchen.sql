create table if not exists boards (
  id text primary key,
  code text not null unique,
  name text not null,
  city text not null,
  lat double precision,
  lon double precision,
  tz text not null default 'Europe/Berlin',
  ics_url text not null default '',
  prefs_json text not null,
  created_at text not null
);

create table if not exists shop_items (
  id text primary key,
  board_id text not null references boards (id) on delete cascade,
  label text not null,
  aisle text not null default '',
  done boolean not null default false,
  created_at text not null
);
create index if not exists shop_items_board_idx on shop_items (board_id);

create table if not exists notes (
  id text primary key,
  board_id text not null references boards (id) on delete cascade,
  body text not null,
  tone text not null default 'note',
  created_at text not null
);
create index if not exists notes_board_idx on notes (board_id);

create table if not exists posts (
  id text primary key,
  board_id text not null references boards (id) on delete cascade,
  subject text not null,
  from_label text not null default '',
  created_at text not null
);
create index if not exists posts_board_idx on posts (board_id);

create table if not exists timers (
  id text primary key,
  board_id text not null references boards (id) on delete cascade,
  label text not null,
  ends_at text,
  remaining_sec integer,
  duration_sec integer not null,
  created_at text not null
);
create index if not exists timers_board_idx on timers (board_id);

create table if not exists events (
  id text primary key,
  board_id text not null references boards (id) on delete cascade,
  title text not null,
  starts_at text not null,
  ends_at text,
  place text not null default '',
  created_at text not null
);
create index if not exists events_board_idx on events (board_id);

create table if not exists meals (
  id text primary key,
  board_id text not null references boards (id) on delete cascade,
  weekday integer not null,
  title text not null,
  unique (board_id, weekday)
);
create index if not exists meals_board_idx on meals (board_id);

create table if not exists chores (
  id text primary key,
  board_id text not null references boards (id) on delete cascade,
  label text not null,
  done boolean not null default false,
  created_at text not null
);
create index if not exists chores_board_idx on chores (board_id);
