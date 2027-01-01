-- SehatLink 0002: sign-up trigger, functions, grants and access rules.
-- Run once in the Supabase SQL Editor, after 0001. Never edit after it has been applied.

begin;

-- ---------------------------------------------------------------------------
-- Sign-up: everyone starts as a patient, whatever the browser sends.
-- ---------------------------------------------------------------------------

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_language text;
begin
  -- A missing or long name must never block sign-up. The email is not used.
  v_name := btrim(left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 100));
  if v_name = '' then
    v_name := 'Patient';
  end if;

  v_language := new.raw_user_meta_data ->> 'preferred_language';
  if v_language is null or v_language not in ('ur', 'en') then
    v_language := 'en';
  end if;

  insert into public.profiles (id, role, full_name, preferred_language)
  values (new.id, 'patient', v_name, v_language);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Helpers for the access rules. They read past RLS, so policies cannot recurse.
-- ---------------------------------------------------------------------------

create function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.role from public.profiles p where p.id = auth.uid();
$$;

create function public.current_doctor_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select d.id
  from public.doctors d
  join public.profiles p on p.id = d.profile_id
  where d.profile_id = auth.uid() and p.role = 'doctor';
$$;

create function public.patient_owns_appointment(p_appointment_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.appointments a
    where a.id = p_appointment_id and a.patient_id = auth.uid()
  );
$$;

-- A cancelled appointment gives the doctor no access.
create function public.doctor_owns_appointment(p_appointment_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.appointments a
    where a.id = p_appointment_id
      and a.doctor_id = public.current_doctor_id()
      and a.status <> 'cancelled'
  );
$$;

-- ---------------------------------------------------------------------------
-- Booking, cancelling and completing
-- ---------------------------------------------------------------------------

create function public.book_slot(p_slot_id uuid, p_symptom_check_id uuid default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_role text;
  v_doctor_id uuid;
  v_doctor_status text;
  v_starts_at timestamptz;
  v_ends_at timestamptz;
  v_appointment_id uuid;
begin
  -- The lock makes one patient's parallel bookings run one after another,
  -- so the overlap check below cannot be passed twice.
  select p.role into v_role from public.profiles p where p.id = v_user for update;
  if v_role is distinct from 'patient' then
    raise exception 'NOT_A_PATIENT';
  end if;

  select s.doctor_id, d.status, s.starts_at, s.ends_at
    into v_doctor_id, v_doctor_status, v_starts_at, v_ends_at
  from public.slots s
  join public.doctors d on d.id = s.doctor_id
  where s.id = p_slot_id;

  if v_doctor_id is null or v_doctor_status <> 'approved' then
    raise exception 'NOT_FOUND';
  end if;

  if v_starts_at <= now() then
    raise exception 'SLOT_IN_PAST';
  end if;

  if p_symptom_check_id is not null and not exists (
    select 1 from public.symptom_checks c
    where c.id = p_symptom_check_id and c.patient_id = v_user
  ) then
    raise exception 'NOT_FOUND';
  end if;

  if exists (
    select 1
    from public.appointments a
    join public.slots s on s.id = a.slot_id
    where a.patient_id = v_user
      and a.status = 'booked'
      and s.starts_at < v_ends_at
      and s.ends_at > v_starts_at
  ) then
    raise exception 'TIME_OVERLAP';
  end if;

  begin
    insert into public.appointments (slot_id, patient_id, doctor_id, symptom_check_id)
    values (p_slot_id, v_user, v_doctor_id, p_symptom_check_id)
    returning id into v_appointment_id;
  exception
    when unique_violation then
      raise exception 'SLOT_TAKEN';
  end;

  insert into public.audit_log (actor_id, action, entity, entity_id)
  values (v_user, 'appointment_booked', 'appointment', v_appointment_id);

  return v_appointment_id;
end;
$$;

create function public.cancel_appointment(p_appointment_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_patient_id uuid;
  v_status text;
  v_starts_at timestamptz;
begin
  select a.patient_id, a.status, s.starts_at
    into v_patient_id, v_status, v_starts_at
  from public.appointments a
  join public.slots s on s.id = a.slot_id
  where a.id = p_appointment_id
  for update of a;

  -- Someone else's appointment looks the same as a missing one.
  if v_patient_id is null or v_patient_id is distinct from auth.uid() then
    raise exception 'NOT_FOUND';
  end if;

  if v_status <> 'booked' or v_starts_at <= now() then
    raise exception 'NOT_CANCELLABLE';
  end if;

  update public.appointments
  set status = 'cancelled', cancelled_at = now()
  where id = p_appointment_id;

  insert into public.audit_log (actor_id, action, entity, entity_id)
  values (auth.uid(), 'appointment_cancelled', 'appointment', p_appointment_id);
end;
$$;

create function public.complete_appointment(p_appointment_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_doctor_id uuid;
  v_status text;
  v_starts_at timestamptz;
begin
  select a.doctor_id, a.status, s.starts_at
    into v_doctor_id, v_status, v_starts_at
  from public.appointments a
  join public.slots s on s.id = a.slot_id
  where a.id = p_appointment_id
  for update of a;

  if v_doctor_id is null or v_doctor_id is distinct from public.current_doctor_id() then
    raise exception 'NOT_FOUND';
  end if;

  if v_status <> 'booked' then
    raise exception 'NOT_COMPLETABLE';
  end if;

  -- Allowed from the calendar day of the visit in Pakistan.
  if (v_starts_at at time zone 'Asia/Karachi')::date
     > (now() at time zone 'Asia/Karachi')::date then
    raise exception 'TOO_EARLY';
  end if;

  update public.appointments set status = 'completed' where id = p_appointment_id;

  insert into public.audit_log (actor_id, action, entity, entity_id)
  values (auth.uid(), 'appointment_completed', 'appointment', p_appointment_id);
end;
$$;

-- ---------------------------------------------------------------------------
-- Free slots: public reads that never show who booked anything.
-- ---------------------------------------------------------------------------

-- Returns at most 31 days, counted from the later of p_from and now.
create function public.get_open_slots(p_doctor_id uuid, p_from timestamptz, p_to timestamptz)
returns table (slot_id uuid, starts_at timestamptz, ends_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.starts_at, s.ends_at
  from public.slots s
  join public.doctors d on d.id = s.doctor_id
  where s.doctor_id = p_doctor_id
    and d.status = 'approved'
    and s.starts_at > now()
    and s.starts_at >= p_from
    and s.starts_at < least(p_to, greatest(p_from, now()) + interval '31 days')
    and not exists (
      select 1 from public.appointments a
      where a.slot_id = s.id and a.status <> 'cancelled'
    )
  order by s.starts_at;
$$;

-- One row per approved doctor. The slot columns are null when nothing is free.
create function public.get_next_open_slots()
returns table (doctor_id uuid, slot_id uuid, starts_at timestamptz, ends_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select d.id, n.id, n.starts_at, n.ends_at
  from public.doctors d
  left join lateral (
    select s.id, s.starts_at, s.ends_at
    from public.slots s
    where s.doctor_id = d.id
      and s.starts_at > now()
      and not exists (
        select 1 from public.appointments a
        where a.slot_id = s.id and a.status <> 'cancelled'
      )
    order by s.starts_at
    limit 1
  ) n on true
  where d.status = 'approved';
$$;

-- ---------------------------------------------------------------------------
-- Audit of doctor approval
-- ---------------------------------------------------------------------------

create function public.audit_doctor_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.audit_log (actor_id, action, entity, entity_id)
  values (auth.uid(), 'doctor_' || new.status, 'doctor', new.id);
  return new;
end;
$$;

create trigger on_doctor_status_change
  after update of status on public.doctors
  for each row
  when (old.status is distinct from new.status)
  execute function public.audit_doctor_status();

-- Records who approved a doctor. Any other status clears the record.
create function public.set_doctor_approval()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'approved' then
    new.approved_by := auth.uid();
    new.approved_at := now();
  else
    new.approved_by := null;
    new.approved_at := null;
  end if;
  return new;
end;
$$;

create trigger before_doctor_status_change
  before update of status on public.doctors
  for each row
  when (old.status is distinct from new.status)
  execute function public.set_doctor_approval();

-- ---------------------------------------------------------------------------
-- Function rights. Supabase grants execute widely by default, so revoke first.
-- ---------------------------------------------------------------------------

revoke all on function
  public.handle_new_user(),
  public.audit_doctor_status(),
  public.set_doctor_approval(),
  public.current_user_role(),
  public.current_doctor_id(),
  public.patient_owns_appointment(uuid),
  public.doctor_owns_appointment(uuid),
  public.book_slot(uuid, uuid),
  public.cancel_appointment(uuid),
  public.complete_appointment(uuid),
  public.get_open_slots(uuid, timestamptz, timestamptz),
  public.get_next_open_slots()
from public, anon, authenticated;

grant execute on function
  public.current_user_role(),
  public.current_doctor_id(),
  public.patient_owns_appointment(uuid),
  public.doctor_owns_appointment(uuid),
  public.book_slot(uuid, uuid),
  public.cancel_appointment(uuid),
  public.complete_appointment(uuid)
to authenticated;

grant execute on function
  public.get_open_slots(uuid, timestamptz, timestamptz),
  public.get_next_open_slots()
to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Table rights: start from nothing, then grant only what a rule needs.
-- ---------------------------------------------------------------------------

revoke all on table
  public.profiles, public.specialties, public.clinics, public.doctors, public.slots,
  public.symptom_checks, public.appointments, public.intake_responses,
  public.visit_notes, public.audit_log
from anon, authenticated;

-- The service role is used by the seed script and test setup only.
grant all on table
  public.profiles, public.specialties, public.clinics, public.doctors, public.slots,
  public.symptom_checks, public.appointments, public.intake_responses,
  public.visit_notes, public.audit_log
to service_role;

grant select on table public.specialties, public.clinics to anon, authenticated;

-- Left out: profile_id (links a doctor to an account), licence_no, approved_by, approved_at.
grant select (
  id, clinic_id, specialty_id, name_en, name_ur, qualifications, experience_years,
  fee_pkr, rating_avg, rating_count, status, gender, is_demo, created_at
) on public.doctors to anon, authenticated;

grant update (status) on public.doctors to authenticated;
grant insert, update on table public.clinics to authenticated;

grant select on table
  public.profiles, public.slots, public.symptom_checks, public.appointments,
  public.intake_responses, public.visit_notes
to authenticated;

grant update (full_name, preferred_language) on public.profiles to authenticated;

-- No insert: only the server saves a check, so a patient cannot forge a result.
grant delete on table public.symptom_checks to authenticated;

grant insert (appointment_id, answers, submitted_at),
      update (appointment_id, answers, submitted_at)
  on public.intake_responses to authenticated;

grant insert (appointment_id, doctor_id, note, follow_up_date),
      update (appointment_id, doctor_id, note, follow_up_date)
  on public.visit_notes to authenticated;

-- ---------------------------------------------------------------------------
-- Access rules. The admin has none on appointments, symptom text, intake or
-- notes. audit_log has none at all: only the functions above write to it.
-- ---------------------------------------------------------------------------

-- profiles
create policy profiles_read_own on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy profiles_doctor_reads_patients on public.profiles
  for select to authenticated
  using (exists (
    select 1 from public.appointments a
    where a.patient_id = profiles.id
      and a.doctor_id = (select public.current_doctor_id())
      and a.status <> 'cancelled'
  ));

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- specialties
create policy specialties_public_read on public.specialties
  for select to anon, authenticated
  using (true);

-- clinics
create policy clinics_public_read on public.clinics
  for select to anon, authenticated
  using (true);

create policy clinics_admin_insert on public.clinics
  for insert to authenticated
  with check ((select public.current_user_role()) = 'admin');

create policy clinics_admin_update on public.clinics
  for update to authenticated
  using ((select public.current_user_role()) = 'admin')
  with check ((select public.current_user_role()) = 'admin');

-- doctors
create policy doctors_public_read_approved on public.doctors
  for select to anon, authenticated
  using (status = 'approved');

create policy doctors_read_own on public.doctors
  for select to authenticated
  using (id = (select public.current_doctor_id()));

create policy doctors_patient_reads_booked on public.doctors
  for select to authenticated
  using (exists (
    select 1 from public.appointments a
    where a.doctor_id = doctors.id and a.patient_id = (select auth.uid())
  ));

create policy doctors_admin_read on public.doctors
  for select to authenticated
  using ((select public.current_user_role()) = 'admin');

create policy doctors_admin_update on public.doctors
  for update to authenticated
  using ((select public.current_user_role()) = 'admin')
  with check ((select public.current_user_role()) = 'admin');

-- slots
create policy slots_doctor_reads_own on public.slots
  for select to authenticated
  using (doctor_id = (select public.current_doctor_id()));

create policy slots_patient_reads_booked on public.slots
  for select to authenticated
  using (exists (
    select 1 from public.appointments a
    where a.slot_id = slots.id and a.patient_id = (select auth.uid())
  ));

-- symptom_checks
create policy symptom_checks_patient_read on public.symptom_checks
  for select to authenticated
  using (patient_id = (select auth.uid()));

-- A check attached to a live or past visit stays. Cancelled visits do not hold it.
create policy symptom_checks_patient_delete on public.symptom_checks
  for delete to authenticated
  using (
    patient_id = (select auth.uid())
    and not exists (
      select 1 from public.appointments a
      where a.symptom_check_id = symptom_checks.id
        and a.status <> 'cancelled'
    )
  );

create policy symptom_checks_doctor_read_attached on public.symptom_checks
  for select to authenticated
  using (exists (
    select 1 from public.appointments a
    where a.symptom_check_id = symptom_checks.id
      and a.doctor_id = (select public.current_doctor_id())
      and a.status <> 'cancelled'
  ));

-- appointments: read only. Writes go through the functions above.
create policy appointments_patient_read on public.appointments
  for select to authenticated
  using (patient_id = (select auth.uid()));

create policy appointments_doctor_read on public.appointments
  for select to authenticated
  using (doctor_id = (select public.current_doctor_id()));

-- intake_responses: the patient writes until the visit starts.
create policy intake_patient_read on public.intake_responses
  for select to authenticated
  using (public.patient_owns_appointment(appointment_id));

create policy intake_patient_insert on public.intake_responses
  for insert to authenticated
  with check (exists (
    select 1
    from public.appointments a
    join public.slots s on s.id = a.slot_id
    where a.id = intake_responses.appointment_id
      and a.patient_id = (select auth.uid())
      and a.status = 'booked'
      and s.starts_at > now()
  ));

create policy intake_patient_update on public.intake_responses
  for update to authenticated
  using (public.patient_owns_appointment(appointment_id))
  with check (exists (
    select 1
    from public.appointments a
    join public.slots s on s.id = a.slot_id
    where a.id = intake_responses.appointment_id
      and a.patient_id = (select auth.uid())
      and a.status = 'booked'
      and s.starts_at > now()
  ));

create policy intake_doctor_read on public.intake_responses
  for select to authenticated
  using (public.doctor_owns_appointment(appointment_id));

-- visit_notes: only the doctor writes. The patient reads after completion.
create policy visit_notes_doctor_read on public.visit_notes
  for select to authenticated
  using (public.doctor_owns_appointment(appointment_id));

create policy visit_notes_doctor_insert on public.visit_notes
  for insert to authenticated
  with check (
    doctor_id = (select public.current_doctor_id())
    and public.doctor_owns_appointment(appointment_id)
  );

create policy visit_notes_doctor_update on public.visit_notes
  for update to authenticated
  using (public.doctor_owns_appointment(appointment_id))
  with check (
    doctor_id = (select public.current_doctor_id())
    and public.doctor_owns_appointment(appointment_id)
  );

create policy visit_notes_patient_read_completed on public.visit_notes
  for select to authenticated
  using (exists (
    select 1 from public.appointments a
    where a.id = visit_notes.appointment_id
      and a.patient_id = (select auth.uid())
      and a.status = 'completed'
  ));

commit;
