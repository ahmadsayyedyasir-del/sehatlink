-- SehatLink 0005: a patient moves a booked visit to another free time of the same doctor.
-- Run once in the Supabase SQL Editor, after 0004. Never edit after it has been applied.

begin;

-- The visit keeps its id, so its symptom check and intake answers stay with it. The old time
-- becomes free in the same step: nobody can lose both times.
create function public.reschedule_appointment(p_appointment_id uuid, p_slot_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_doctor_id uuid;
  v_status text;
  v_old_start timestamptz;
  v_new_start timestamptz;
  v_new_end timestamptz;
begin
  -- The same lock as book_slot, so one patient's bookings and moves run one after another.
  perform 1 from public.profiles p where p.id = v_user for update;

  select a.doctor_id, a.status, s.starts_at
    into v_doctor_id, v_status, v_old_start
  from public.appointments a
  join public.slots s on s.id = a.slot_id
  where a.id = p_appointment_id and a.patient_id = v_user
  for update of a;

  if v_doctor_id is null then
    raise exception 'NOT_FOUND';
  end if;
  if v_status <> 'booked' or v_old_start <= now() then
    raise exception 'NOT_RESCHEDULABLE';
  end if;

  -- Only the same doctor, who must still take bookings.
  select s.starts_at, s.ends_at
    into v_new_start, v_new_end
  from public.slots s
  join public.doctors d on d.id = s.doctor_id
  where s.id = p_slot_id and s.doctor_id = v_doctor_id and d.status = 'approved';

  if v_new_start is null then
    raise exception 'NOT_FOUND';
  end if;
  if v_new_start <= now() then
    raise exception 'SLOT_IN_PAST';
  end if;

  -- This visit itself does not count: it is the one that moves.
  if exists (
    select 1
    from public.appointments a
    join public.slots s on s.id = a.slot_id
    where a.patient_id = v_user
      and a.id <> p_appointment_id
      and a.status = 'booked'
      and s.starts_at < v_new_end
      and s.ends_at > v_new_start
  ) then
    raise exception 'TIME_OVERLAP';
  end if;

  begin
    update public.appointments set slot_id = p_slot_id where id = p_appointment_id;
  exception
    -- Two patients taking each other's time would wait for each other. PostgreSQL then stops
    -- one of them, and that one keeps the old time.
    when unique_violation or deadlock_detected then
      raise exception 'SLOT_TAKEN';
  end;

  insert into public.audit_log (actor_id, action, entity, entity_id)
  values (v_user, 'appointment_rescheduled', 'appointment', p_appointment_id);
end;
$$;

revoke all on function public.reschedule_appointment(uuid, uuid) from public, anon, authenticated;
grant execute on function public.reschedule_appointment(uuid, uuid) to authenticated;

commit;
