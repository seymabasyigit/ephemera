-- Ephemera: run once in the Supabase SQL editor (safe to run again).

create table if not exists public.invites (
  id          text primary key check (id ~ '^[0-9A-Za-z]{22}$'),
  edit_hash   text not null check (length(edit_hash) = 64),   -- sha256 of the creator's private token
  ticket      jsonb not null check (pg_column_size(ticket) < 8192),
  audio_path  text,
  reply       text check (reply in ('love', 'in', 'another')),
  replied_at  timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Row level security is on and there are deliberately no policies: the public (anon) and
-- signed-in roles can read and write nothing. Only the app server, using the service role
-- key, can reach this table, and it only ever looks up one unguessable id at a time.
alter table public.invites enable row level security;
revoke all on public.invites from anon, authenticated;
grant select, insert, update, delete on public.invites to service_role;

-- Private bucket for voice messages. Files are served through one-hour signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('voices', 'voices', false, 4194304, array['audio/mp4', 'audio/wav'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
