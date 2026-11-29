alter table boards add column if not exists owner_id text not null default '';

create index if not exists boards_owner_idx on boards (owner_id);

update boards set name = 'Herd' where name = 'Küche';
