-- SehatLink 0003: a doctor opens a visit record through one function that logs it.
-- Run once in the Supabase SQL Editor, after 0002 and after it has been tested.
-- Never edit after it has been applied.

begin;

-- The only way for a doctor to read a patient's symptom check and intake answers.
-- A missing, cancelled or another doctor's appointment all answer NOT_FOUND.
create function public.open_visit_record(p_appointment_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_record jsonb;
begin
  if not public.doctor_owns_appointment(p_appointment_id) then
    raise exception 'NOT_FOUND';
  end if;

  select jsonb_build_object(
      'appointment', jsonb_build_object(
        'id', a.id,
        'status', a.status,
        'startsAt', s.starts_at,
        'endsAt', s.ends_at
      ),
      'patient', jsonb_build_object('fullName', p.full_name),
      'symptomCheck', (
        select jsonb_build_object(
          'inputText', c.input_text,
          'language', c.language,
          'ageYears', c.age_years,
          'kind', c.kind,
          'matchedRules', c.matched_rules,
          'urgency', c.urgency,
          'results', c.results,
          'createdAt', c.created_at
        )
        from public.symptom_checks c
        -- The second condition keeps out a check that is not this patient's.
        where c.id = a.symptom_check_id and c.patient_id = a.patient_id
      ),
      'intake', (
        select jsonb_build_object('answers', i.answers, 'submittedAt', i.submitted_at)
        from public.intake_responses i
        where i.appointment_id = a.id
      ),
      'visitNote', (
        select jsonb_build_object('note', n.note, 'followUpDate', n.follow_up_date)
        from public.visit_notes n
        where n.appointment_id = a.id
      )
    )
    into v_record
  from public.appointments a
  join public.slots s on s.id = a.slot_id
  join public.profiles p on p.id = a.patient_id
  where a.id = p_appointment_id;

  -- Ids only: never names, text, answers or notes in this table.
  insert into public.audit_log (actor_id, action, entity, entity_id)
  values (auth.uid(), 'record_viewed', 'appointment', p_appointment_id);

  return v_record;
end;
$$;

revoke all on function public.open_visit_record(uuid) from public, anon, authenticated;
grant execute on function public.open_visit_record(uuid) to authenticated;

-- Without these two, a doctor could read the same rows directly and leave no log.
drop policy symptom_checks_doctor_read_attached on public.symptom_checks;
drop policy intake_doctor_read on public.intake_responses;

-- visit_notes_doctor_read stays: saving a note as an insert-or-update has to see the
-- existing row, and the note is the doctor's own writing.

commit;
