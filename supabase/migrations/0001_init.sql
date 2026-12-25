create extension if not exists vector;
create extension if not exists pg_trgm;
create extension if not exists pgcrypto;

create table families (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  invite_code text unique not null default encode(gen_random_bytes(6), 'hex'),
  timezone text not null default 'Asia/Kolkata',
  created_by uuid references auth.users,
  created_at timestamptz not null default now()
);

create table family_members (
  family_id uuid references families on delete cascade,
  user_id uuid references auth.users on delete cascade,
  person_id uuid,
  role text not null default 'member' check (role in ('admin','member')),
  joined_at timestamptz not null default now(),
  primary key (family_id, user_id)
);

create table people (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families on delete cascade,
  display_name text not null,
  full_name text,
  native_name text,
  relation_label text,
  gender text check (gender in ('f','m','x')),
  primary_lang text not null default 'en-IN',
  other_langs text[] not null default '{}',
  reads_script boolean not null default true,
  birth_year int check (birth_year between 1880 and 2030),
  death_year int check (death_year between 1880 and 2030),
  is_elder boolean not null default false,
  is_ancestor boolean generated always as (death_year is not null) stored,
  portrait_path text,
  bio_en text,
  created_at timestamptz not null default now()
);
create index on people (family_id);
create index people_name_trgm on people using gin (display_name gin_trgm_ops);
alter table family_members add constraint fm_person_fk foreign key (person_id) references people on delete set null;

create table relationships (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families on delete cascade,
  from_person uuid not null references people on delete cascade,
  to_person uuid not null references people on delete cascade,
  kind text not null check (kind in ('parent_of','spouse_of')),
  unique (from_person, to_person, kind),
  check (from_person <> to_person)
);

create table elder_devices (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references people on delete cascade,
  token_hash text unique not null,
  label text,
  last_seen_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
