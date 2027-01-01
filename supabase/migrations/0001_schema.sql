-- SehatLink 0001: tables, constraints and indexes.
-- Run once in the Supabase SQL Editor, before 0002. Never edit after it has been applied.
-- Row Level Security is switched on here, so no table is open before 0002 adds the policies.

begin;

create extension if not exists btree_gist with schema extensions;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'patient' check (role in ('patient', 'doctor', 'admin')),
  full_name text not null
    check (char_length(btrim(full_name)) >= 1 and char_length(full_name) <= 100),
  preferred_language text not null default 'en' check (preferred_language in ('ur', 'en')),
  created_at timestamptz not null default now()
);

create table public.specialties (
  id text primary key check (id ~ '^[a-z]+(-[a-z]+)*$'),
  name_en text not null,
  name_ur text not null,
  created_at timestamptz not null default now()
);

create table public.clinics (
  id uuid primary key default gen_random_uuid(),
  name_en text not null,
  name_ur text not null,
  city text not null,
  area text not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  created_at timestamptz not null default now()
);

create table public.doctors (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles (id) on delete set null,
  clinic_id uuid not null references public.clinics (id),
  specialty_id text not null references public.specialties (id),
  name_en text not null,
  name_ur text not null,
  qualifications text not null,
  experience_years integer not null check (experience_years between 0 and 60),
  fee_pkr integer not null check (fee_pkr >= 0),
  rating_avg numeric(2, 1) check (rating_avg between 0 and 5),
  rating_count integer not null default 0 check (rating_count >= 0),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  gender text not null check (gender in ('female', 'male')),
  licence_no text check (char_length(licence_no) <= 50),
  -- Both are set by a trigger when the status changes.
  approved_by uuid references public.profiles (id) on delete set null,
  approved_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index doctors_specialty_status_idx on public.doctors (specialty_id, status);
create index doctors_clinic_idx on public.doctors (clinic_id);

create table public.slots (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctors (id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  unique (doctor_id, starts_at),
  -- Lets appointments prove that its slot and doctor agree.
  unique (id, doctor_id),
  constraint slots_no_overlap
    exclude using gist (doctor_id with =, tstzrange(starts_at, ends_at) with &&)
);

-- Self-harm (crisis) checks are never stored, so 'crisis' is not an allowed kind.
create table public.symptom_checks (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  input_text text not null
    check (char_length(btrim(input_text)) >= 3 and char_length(input_text) <= 1000),
  language text not null check (language in ('ur', 'roman', 'en')),
  age_years integer check (age_years between 0 and 120),
  kind text not null check (kind in ('emergency', 'suggestion', 'unclear', 'unsupported')),
  matched_rules text[] not null default '{}',
  consented_at timestamptz not null,
  urgency text check (urgency in ('emergency', 'soon', 'routine')),
  results jsonb not null default '[]'::jsonb
    check (jsonb_typeof(results) = 'array' and pg_column_size(results) <= 20000),
  model_version text check (char_length(model_version) <= 100),
  created_at timestamptz not null default now()
);

create index symptom_checks_patient_idx on public.symptom_checks (patient_id, created_at desc);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  slot_id uuid not null,
  patient_id uuid not null references public.profiles (id),
  doctor_id uuid not null references public.doctors (id),
  symptom_check_id uuid references public.symptom_checks (id) on delete set null,
  status text not null default 'booked'
    check (status in ('booked', 'cancelled', 'completed', 'missed')),
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  check ((status = 'cancelled') = (cancelled_at is not null)),
  foreign key (slot_id, doctor_id) references public.slots (id, doctor_id),
  -- Lets visit_notes prove that its appointment and doctor agree.
  unique (id, doctor_id)
);

-- No double booking: a slot holds at most one appointment that is not cancelled.
create unique index appointments_one_active_per_slot
  on public.appointments (slot_id)
  where status <> 'cancelled';

create index appointments_patient_idx on public.appointments (patient_id, status);
create index appointments_doctor_idx on public.appointments (doctor_id);
create index appointments_symptom_check_idx on public.appointments (symptom_check_id);

create table public.intake_responses (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null unique references public.appointments (id) on delete cascade,
  answers jsonb not null default '{}'::jsonb
    check (jsonb_typeof(answers) = 'object' and pg_column_size(answers) <= 20000),
  submitted_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.visit_notes (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null unique,
  doctor_id uuid not null references public.doctors (id),
  note text not null check (char_length(btrim(note)) >= 1 and char_length(note) <= 4000),
  follow_up_date date,
  created_at timestamptz not null default now(),
  foreign key (appointment_id, doctor_id)
    references public.appointments (id, doctor_id) on delete cascade
);

-- Never put names, symptom text, answers or notes in this table.
create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id uuid,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.specialties enable row level security;
alter table public.clinics enable row level security;
alter table public.doctors enable row level security;
alter table public.slots enable row level security;
alter table public.symptom_checks enable row level security;
alter table public.appointments enable row level security;
alter table public.intake_responses enable row level security;
alter table public.visit_notes enable row level security;
alter table public.audit_log enable row level security;

commit;
