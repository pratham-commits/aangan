create table note_threads (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families on delete cascade,
  person_a uuid not null references people on delete cascade,
  person_b uuid not null references people on delete cascade,
  last_note_at timestamptz,
  unique (family_id, person_a, person_b),
  check (person_a < person_b)
);

create table notes (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references note_threads on delete cascade,
  sender_id uuid not null references people on delete cascade,
  recipient_id uuid not null references people on delete cascade,
  original_audio_path text not null,
  original_lang text,
  duration_ms int,
  transcript text,
  translated_text text,
  translated_lang text,
  translated_audio_path text,
  status text not null default 'processing' check (status in ('processing','ready','failed')),
  is_memory_p real,
  promoted_story_id uuid references stories,
  heard_at timestamptz,
  created_at timestamptz not null default now()
);
create index on notes (thread_id, created_at);

create table weekly_questions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families on delete cascade,
  week_start date not null,
  question_en text not null,
  why text,
  i18n jsonb not null default '{}',
  unique (family_id, week_start)
);

create table weekly_answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references weekly_questions on delete cascade,
  person_id uuid not null references people on delete cascade,
  story_id uuid references stories on delete set null,
  translations jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique (question_id, person_id)
);

create table letters (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families on delete cascade,
  uploaded_by uuid references people,
  author_id uuid references people,
  recipient_id uuid references people,
  lang text not null,
  image_paths text[] not null,
  page_count int not null,
  parse_job_id text,
  extract_job_id text,
  status text not null default 'processing' check (status in ('processing','ready','partial','failed')),
  parsed_markdown text,
  blocks jsonb,
  text_en text,
  meta jsonb,
  letter_date text,
  created_at timestamptz not null default now()
);
