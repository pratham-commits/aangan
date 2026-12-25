alter table families enable row level security;
alter table family_members enable row level security;
alter table people enable row level security;
alter table relationships enable row level security;
alter table sessions enable row level security;
alter table turns enable row level security;
alter table stories enable row level security;
alter table story_people enable row level security;
alter table segments enable row level security;
alter table followup_requests enable row level security;
alter table note_threads enable row level security;
alter table notes enable row level security;
alter table weekly_questions enable row level security;
alter table weekly_answers enable row level security;
alter table letters enable row level security;
alter table notifications enable row level security;
alter table elder_devices enable row level security;
alter table sarvam_calls enable row level security;
alter table events enable row level security;

create function is_member(fam uuid) returns boolean language sql stable security definer as $$
  select exists (select 1 from family_members where family_id = fam and user_id = auth.uid());
$$;

create function is_admin(fam uuid) returns boolean language sql stable security definer as $$
  select exists (select 1 from family_members where family_id = fam and user_id = auth.uid() and role = 'admin');
$$;

create function my_person(fam uuid) returns uuid language sql stable security definer as $$
  select person_id from family_members where family_id = fam and user_id = auth.uid();
$$;

create policy fam_read on families for select using (is_member(id));
create policy fam_update on families for update using (is_admin(id));
create policy fm_read on family_members for select using (is_member(family_id));
create policy people_rw on people for all using (is_member(family_id)) with check (is_member(family_id));
create policy rel_rw on relationships for all using (is_member(family_id)) with check (is_member(family_id));
create policy sessions_read on sessions for select using (is_member(family_id));
create policy turns_read on turns for select using (exists (select 1 from sessions s where s.id = session_id and is_member(s.family_id)));
create policy stories_read on stories for select using (
  is_member(family_id) and (not is_private or teller_id = my_person(family_id) or is_admin(family_id))
);
create policy stories_update on stories for update using (is_admin(family_id) or teller_id = my_person(family_id));
create policy story_people_read on story_people for select using (exists (select 1 from stories s where s.id = story_id and is_member(s.family_id)));
create policy segments_read on segments for select using (is_member(family_id));
create policy fr_rw on followup_requests for all using (is_member(family_id)) with check (is_member(family_id));
create policy threads_read on note_threads for select using (is_member(family_id) and my_person(family_id) in (person_a, person_b));
create policy notes_read on notes for select using (exists (select 1 from note_threads t where t.id = thread_id and is_member(t.family_id) and my_person(t.family_id) in (t.person_a, t.person_b)));
create policy wq_read on weekly_questions for select using (is_member(family_id));
create policy wa_read on weekly_answers for select using (exists (select 1 from weekly_questions q where q.id = question_id and is_member(q.family_id)));
create policy letters_rw on letters for all using (is_member(family_id)) with check (is_member(family_id));
create policy notif_rw on notifications for all using (person_id = my_person(family_id));
