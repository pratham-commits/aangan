create table sarvam_calls (
  id bigserial primary key,
  at timestamptz not null default now(),
  product text not null,
  model text,
  endpoint text not null,
  status int not null,
  latency_ms int not null,
  request_id text,
  family_id uuid
);
create index on sarvam_calls (at desc);

create table events (
  id bigserial primary key,
  at timestamptz not null default now(),
  family_id uuid,
  person_id uuid,
  kind text not null,
  data jsonb
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families on delete cascade,
  person_id uuid not null references people on delete cascade,
  kind text not null,
  data jsonb not null default '{}',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
