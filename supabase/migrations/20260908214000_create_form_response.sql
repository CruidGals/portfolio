create table if not exists public."form-response" (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 254),
  message text not null check (char_length(message) between 10 and 5000),
  timestamp timestamptz not null default now()
);

alter table public."form-response" enable row level security;

revoke all on table public."form-response" from anon, authenticated;

create index if not exists form_response_timestamp_idx
  on public."form-response" (timestamp desc);
