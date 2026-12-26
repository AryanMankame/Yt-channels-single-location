-- Project 70, phase 3: UNBLOCK.
--
-- Only what this phase writes to exists here. The full target schema is in
-- docs/DATABASE_SCHEMA.md; each later phase adds its own migration.
--
-- Rules that hold for every table:
--   * a person can only ever see or change their own rows (row level security),
--     and child rows can only hang off their own parents (composite foreign keys)
--   * ids and updated_at come from the device, so work done offline keeps its
--     identity; synced_at comes from the server and drives incremental fetches
--   * an older copy never overwrites a newer one
--   * a deleted row keeps its id, so other devices learn about it, and loses its content

create table public.profiles (
  user_id     uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name        text check (char_length(name) <= 80),
  region      text check (region ~ '^[A-Z]{2}$'),
  activities  text[] not null default '{}' check (cardinality(activities) <= 20),
  about       text check (char_length(about) <= 4000),
  share_about boolean not null default false,
  updated_at  timestamptz not null,
  synced_at   timestamptz not null default clock_timestamp()
);

create table public.unblock_sessions (
  id         uuid primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  entry      text check (entry in ('overthinking','comparing','cant_start','eating','guilty','anxious','unmotivated','dont_know','think_with_me','just_help')),
  status     text check (status in ('done','left')),
  domain     text check (domain in ('movement','work','chore','people','eating','general')),
  -- Final weight of each of the ten states. Read whole, never queried by key.
  beliefs    jsonb,
  -- What the person would tell themselves next time.
  note       text check (char_length(note) <= 600),
  started_at timestamptz,
  ended_at   timestamptz,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at  timestamptz not null default clock_timestamp(),
  unique (id, user_id),
  check (deleted_at is not null or (entry is not null and status is not null and domain is not null and beliefs is not null and started_at is not null)),
  check (deleted_at is null or note is null)
);
create index unblock_sessions_sync on public.unblock_sessions (user_id, synced_at);
create index unblock_sessions_recent on public.unblock_sessions (user_id, started_at desc) where deleted_at is null;

create table public.intervention_runs (
  id         uuid primary key,
  user_id    uuid not null default auth.uid(),
  session_id uuid not null,
  position   smallint not null check (position >= 0),
  -- Key in src/library. Not a foreign key: the library ships with the app and is versioned in git.
  key        text not null check (char_length(key) between 1 and 60),
  kind       text not null check (kind in ('help','ask','coach')),
  state      text not null check (state in ('clarity','initiation','overwhelm','belief','meaning','decisions','comparison','guilt','avoidance','exhaustion')),
  outcome    text check (outcome in ('helped','a_little','no','worse','cant','other','left','passed')),
  started_at timestamptz not null,
  ended_at   timestamptz,
  unique (session_id, position),
  unique (id, user_id),
  foreign key (session_id, user_id) references public.unblock_sessions (id, user_id) on delete cascade
);
-- "How has this worked for me?" is asked for one key at a time, newest first.
create index intervention_runs_track on public.intervention_runs (user_id, key, started_at desc);

create table public.unblock_steps (
  run_id   uuid not null,
  user_id  uuid not null default auth.uid(),
  position smallint not null check (position >= 0),
  step     text not null check (char_length(step) between 1 and 60),
  answer   text not null check (char_length(answer) between 1 and 60),
  -- The person's own words, and what the coach had said just before.
  text     text check (char_length(text) <= 600),
  said     text check (char_length(said) <= 400),
  at       timestamptz not null,
  primary key (run_id, position),
  foreign key (run_id, user_id) references public.intervention_runs (id, user_id) on delete cascade
);

create table public.set_downs (
  id         uuid primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Where it was set down. Deliberately loose: the thought outlives the session.
  session_id uuid,
  text       text check (char_length(text) <= 600),
  status     text check (status in ('held','closed')),
  created_at timestamptz,
  returns_at timestamptz,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at  timestamptz not null default clock_timestamp(),
  check (deleted_at is not null or (text is not null and status is not null and created_at is not null)),
  check (deleted_at is null or text is null)
);
create index set_downs_sync on public.set_downs (user_id, synced_at);

-- One row per request to the coach. Never what was said, only how it went.
create table public.ai_calls (
  id             bigint generated always as identity primary key,
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  purpose        text not null check (char_length(purpose) <= 40),
  model          text not null check (char_length(model) <= 80),
  prompt_version text not null check (char_length(prompt_version) <= 40),
  outcome        text not null check (outcome in ('ok','refused','invalid','timeout','error')),
  latency_ms     integer not null check (latency_ms >= 0),
  input_tokens   integer,
  output_tokens  integer,
  cached_tokens  integer,
  created_at     timestamptz not null default now()
);
create index ai_calls_rate on public.ai_calls (user_id, created_at desc);

-- -------------------------------------------------------------- security

alter table public.profiles          enable row level security;
alter table public.unblock_sessions  enable row level security;
alter table public.intervention_runs enable row level security;
alter table public.unblock_steps     enable row level security;
alter table public.set_downs         enable row level security;
alter table public.ai_calls          enable row level security;

create policy own on public.profiles          for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own on public.unblock_sessions  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own on public.intervention_runs for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own on public.unblock_steps     for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own on public.set_downs         for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- The call log can be added to and read, not rewritten: it is also the rate limit.
create policy own_read on public.ai_calls for select to authenticated using (user_id = (select auth.uid()));
create policy own_add  on public.ai_calls for insert to authenticated with check (user_id = (select auth.uid()));

revoke all on public.profiles, public.unblock_sessions, public.intervention_runs, public.unblock_steps, public.set_downs, public.ai_calls from anon, authenticated;
grant select, insert, update, delete on public.profiles, public.unblock_sessions, public.intervention_runs, public.unblock_steps, public.set_downs to authenticated;
grant select, insert on public.ai_calls to authenticated;

-- ------------------------------------------------------------------ sync

create function public.stamp_synced() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.synced_at := clock_timestamp();
  -- A device with a wrong clock must not win every argument from now on.
  new.updated_at := least(new.updated_at, now() + interval '5 minutes');
  return new;
end $$;

create trigger stamp before insert or update on public.profiles         for each row execute function public.stamp_synced();
create trigger stamp before insert or update on public.unblock_sessions for each row execute function public.stamp_synced();
create trigger stamp before insert or update on public.set_downs        for each row execute function public.stamp_synced();

create function public.from_ms(ms jsonb) returns timestamptz
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(ms) = 'number' then to_timestamp((ms #>> '{}')::numeric / 1000.0) end
$$;

-- Save a batch as one transaction. Sending the same batch twice changes nothing.
create function public.save_records(batch jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  item jsonb;
  sid uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;

  for item in select value from jsonb_array_elements(coalesce(batch -> 'sessions', '[]')) loop
    sid := (item ->> 'id')::uuid;
    insert into public.unblock_sessions as t (id, entry, status, domain, beliefs, note, started_at, ended_at, updated_at, deleted_at)
    values (
      sid, item ->> 'entry', item ->> 'status', item ->> 'domain', nullif(item -> 'beliefs', 'null'), item ->> 'note',
      public.from_ms(item -> 'startedAt'), public.from_ms(item -> 'endedAt'), public.from_ms(item -> 'updatedAt'),
      case when (item ->> 'deleted')::boolean then now() end
    )
    on conflict (id) do update set
      entry = excluded.entry, status = excluded.status, domain = excluded.domain, beliefs = excluded.beliefs, note = excluded.note,
      started_at = excluded.started_at, ended_at = excluded.ended_at, updated_at = excluded.updated_at, deleted_at = excluded.deleted_at
      where t.updated_at < excluded.updated_at;
    -- Not found: what is stored is the same or newer. Leave its runs alone too.
    continue when not found;

    delete from public.intervention_runs where session_id = sid;
    insert into public.intervention_runs (id, session_id, position, key, kind, state, outcome, started_at, ended_at)
    select (r.value ->> 'id')::uuid, sid, r.n - 1, r.value ->> 'key', r.value ->> 'kind', r.value ->> 'state', r.value ->> 'outcome',
           public.from_ms(r.value -> 'startedAt'), public.from_ms(r.value -> 'endedAt')
    from jsonb_array_elements(coalesce(item -> 'runs', '[]')) with ordinality as r (value, n);

    insert into public.unblock_steps (run_id, position, step, answer, text, said, at)
    select (r.value ->> 'id')::uuid, s.n - 1, s.value ->> 'step', s.value ->> 'answer', s.value ->> 'text', s.value ->> 'said', public.from_ms(s.value -> 'at')
    from jsonb_array_elements(coalesce(item -> 'runs', '[]')) as r (value)
    cross join lateral jsonb_array_elements(coalesce(r.value -> 'steps', '[]')) with ordinality as s (value, n);
  end loop;

  insert into public.set_downs as t (id, session_id, text, status, created_at, returns_at, updated_at, deleted_at)
  select (value ->> 'id')::uuid, (value ->> 'sessionId')::uuid, value ->> 'text', value ->> 'status',
         public.from_ms(value -> 'createdAt'), public.from_ms(value -> 'returnsAt'), public.from_ms(value -> 'updatedAt'),
         case when (value ->> 'deleted')::boolean then now() end
  from jsonb_array_elements(coalesce(batch -> 'set_downs', '[]'))
  on conflict (id) do update set
    session_id = excluded.session_id, text = excluded.text, status = excluded.status, created_at = excluded.created_at,
    returns_at = excluded.returns_at, updated_at = excluded.updated_at, deleted_at = excluded.deleted_at
    where t.updated_at < excluded.updated_at;

  if jsonb_typeof(batch -> 'profile') = 'object' then
    insert into public.profiles as t (name, region, activities, about, share_about, updated_at)
    select p ->> 'name', p ->> 'region',
           coalesce((select array_agg(a) from jsonb_array_elements_text(coalesce(p -> 'activities', '[]')) as a), '{}'),
           p ->> 'about', coalesce((p ->> 'shareAbout')::boolean, false), public.from_ms(p -> 'updatedAt')
    from (select batch -> 'profile' as p) as x
    on conflict (user_id) do update set
      name = excluded.name, region = excluded.region, activities = excluded.activities, about = excluded.about,
      share_about = excluded.share_about, updated_at = excluded.updated_at
      where t.updated_at < excluded.updated_at;
  end if;
end $$;

-- Everything changed since the last fetch, with the next cursor. The cursor
-- stops ten seconds short of now, so a save that was still committing is
-- picked up next time. Receiving something twice is harmless.
create function public.changes_since(since timestamptz default null, page integer default 200) returns jsonb
language sql stable security invoker set search_path = '' as $$
  with s as materialized (
    select * from public.unblock_sessions
    where user_id = (select auth.uid()) and synced_at > coalesce(since, '-infinity') order by synced_at limit least(page, 500)
  ), d as materialized (
    select * from public.set_downs
    where user_id = (select auth.uid()) and synced_at > coalesce(since, '-infinity') order by synced_at limit least(page, 500)
  ), full_pages as (
    select max(synced_at) as upto from s having count(*) = least(page, 500)
    union all
    select max(synced_at) from d having count(*) = least(page, 500)
  )
  select jsonb_build_object(
    'more', exists (select 1 from full_pages),
    'cursor', coalesce((select min(upto) from full_pages), greatest(since, statement_timestamp() - interval '10 seconds')),
    'profile', (select to_jsonb(p) from public.profiles p where p.user_id = (select auth.uid()) and p.synced_at > coalesce(since, '-infinity')),
    'set_downs', coalesce((select jsonb_agg(to_jsonb(d) order by d.synced_at) from d), '[]'),
    'sessions', coalesce((
      select jsonb_agg(to_jsonb(s) || jsonb_build_object('runs', coalesce((
        select jsonb_agg(to_jsonb(r) || jsonb_build_object('steps', coalesce((
          select jsonb_agg(to_jsonb(u) order by u.position) from public.unblock_steps u where u.run_id = r.id
        ), '[]')) order by r.position)
        from public.intervention_runs r where r.session_id = s.id
      ), '[]')) order by s.synced_at) from s
    ), '[]')
  )
$$;

-- Everything, at once, for good. Needs more rights than the person has on the
-- call log, so it runs as owner and is pinned to the caller's own rows.
create function public.erase_my_data() returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  delete from public.unblock_sessions where user_id = me;
  delete from public.set_downs where user_id = me;
  delete from public.profiles where user_id = me;
  delete from public.ai_calls where user_id = me;
end $$;

revoke execute on function public.save_records(jsonb), public.changes_since(timestamptz, integer), public.erase_my_data(), public.from_ms(jsonb), public.stamp_synced() from public, anon;
grant execute on function public.save_records(jsonb), public.changes_since(timestamptz, integer), public.erase_my_data(), public.from_ms(jsonb) to authenticated;
