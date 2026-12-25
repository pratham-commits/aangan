create table sessions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families on delete cascade,
  elder_id uuid not null references people on delete cascade,
  lang text not null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  status text not null default 'live' check (status in ('live','processing','ready','failed')),
  consent_turn_id uuid,
  topic_plan jsonb not null default '[]',
  topic_idx int not null default 0,
  full_audio_path text,
  chunk_count int not null default 0,
  batch_job_id text,
  batch_status text,
  error text,
  duration_ms int
);
create index on sessions (elder_id, started_at desc);

create table turns (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions on delete cascade,
  idx int not null,
  role text not null check (role in ('interviewer','elder')),
  text_native text,
  text_en text,
  audio_path text,
  client_start_ms int,
  client_end_ms int,
  start_ms int,
  end_ms int,
  prism jsonb,
  latency jsonb,
  created_at timestamptz not null default now(),
  unique (session_id, idx)
);

create table stories (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families on delete cascade,
  teller_id uuid not null references people on delete cascade,
  session_id uuid references sessions on delete set null,
  source text not null check (source in ('interview','weekly','note','letter','upload')),
  lang text not null,
  title_en text not null,
  title_native text,
  summary_en text,
  transcript_native text,
  transcript_en text,
  translit_lines jsonb,
  lines jsonb not null default '[]',
  audio_path text not null,
  clip_start_ms int not null default 0,
  clip_end_ms int,
  timing_quality text not null default 'exact' check (timing_quality in ('exact','approx')),
  theme text,
  theme_p real,
  tone text,
  tone_p real,
  decade text,
  decade_p real,
  places text[] not null default '{}',
  is_private boolean not null default false,
  private_reason text,
  status text not null default 'ready' check (status in ('draft','ready','hidden')),
  recorded_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index on stories (family_id, recorded_at desc);
create index on stories (teller_id);

create table story_people (
  story_id uuid references stories on delete cascade,
  person_id uuid references people on delete cascade,
  mention text,
  primary key (story_id, person_id)
);

create table segments (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references stories on delete cascade,
  family_id uuid not null references families on delete cascade,
  idx int not null,
  start_ms int not null,
  end_ms int not null,
  text_native text,
  text_en text not null,
  embedding vector(768) not null
);
create index segments_embedding_hnsw on segments using hnsw (embedding vector_ip_ops);
create index on segments (family_id);

create table followup_requests (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families on delete cascade,
  elder_id uuid not null references people on delete cascade,
  requested_by uuid references people,
  question_en text not null,
  question_native text,
  source_story_id uuid references stories on delete set null,
  status text not null default 'open' check (status in ('open','asked','answered','dismissed')),
  asked_in_session uuid references sessions,
  answered_story_id uuid references stories,
  created_at timestamptz not null default now()
);
