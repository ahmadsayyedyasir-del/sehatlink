-- SehatLink 0004: visit ratings, and the doctor list an admin reviews.
-- Run once in the Supabase SQL Editor, after 0003. Never edit after it has been applied.

begin;

-- One rating for each completed visit. Stars only: free text would need moderation.
create table public.ratings (
  appointment_id uuid primary key,
  doctor_id uuid not null references public.doctors (id),
  stars integer not null check (stars between 1 and 5),
  created_at timestamptz not null default now(),
  foreign key (appointment_id, doctor_id)
    references public.appointments (id, doctor_id) on delete cascade
);

create index ratings_doctor_idx on public.ratings (doctor_id);

alter table public.ratings enable row level security;
revoke all on table public.ratings from anon, authenticated;
grant all on table public.ratings to service_role;
grant select on table public.ratings to authenticated;

-- A patient sees only their own. Doctors and visitors see the average on the doctor.
create policy ratings_patient_read on public.ratings
  for select to authenticated
  using (public.patient_owns_appointment(appointment_id));

-- Keeps the average right after a new, changed or removed rating.
create function public.refresh_doctor_rating()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_doctor_id uuid := case when tg_op = 'DELETE' then old.doctor_id else new.doctor_id end;
begin
  -- Two ratings at the same time wait for each other here. A plain "for update" would
  -- deadlock: each new rating already holds a shared lock on the doctor's row.
  perform 1 from public.doctors d where d.id = v_doctor_id for no key update;
  update public.doctors d
  set rating_avg = r.average, rating_count = r.total
  from (
    select round(avg(x.stars), 1) as average, count(*)::integer as total
    from public.ratings x
    where x.doctor_id = v_doctor_id
  ) r
  where d.id = v_doctor_id;
  return null;
end;
$$;

create trigger on_rating_change
  after insert or update or delete on public.ratings
  for each row
  execute function public.refresh_doctor_rating();

-- The only way to rate: the visit's own patient, and only after the visit is completed.
create function public.rate_visit(p_appointment_id uuid, p_stars integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_doctor_id uuid;
  v_status text;
begin
  if p_stars is null or p_stars < 1 or p_stars > 5 then
    raise exception 'INVALID_INPUT';
  end if;

  select a.doctor_id, a.status
    into v_doctor_id, v_status
  from public.appointments a
  where a.id = p_appointment_id and a.patient_id = auth.uid();

  if v_doctor_id is null then
    raise exception 'NOT_FOUND';
  end if;
  if v_status <> 'completed' then
    raise exception 'NOT_COMPLETED';
  end if;

  insert into public.ratings (appointment_id, doctor_id, stars)
  values (p_appointment_id, v_doctor_id, p_stars)
  on conflict (appointment_id) do update set stars = excluded.stars;
end;
$$;

-- The licence number stays private: only an admin reads it, and only here.
create function public.list_doctors_for_review()
returns table (
  doctor_id uuid,
  licence_no text,
  approved_at timestamptz,
  approved_by_name text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if public.current_user_role() is distinct from 'admin' then
    raise exception 'WRONG_ROLE';
  end if;

  return query
    select d.id, d.licence_no, d.approved_at, p.full_name
    from public.doctors d
    left join public.profiles p on p.id = d.approved_by;
end;
$$;

revoke all on function
  public.refresh_doctor_rating(),
  public.rate_visit(uuid, integer),
  public.list_doctors_for_review()
from public, anon, authenticated;

grant execute on function
  public.rate_visit(uuid, integer),
  public.list_doctors_for_review()
to authenticated;

commit;
