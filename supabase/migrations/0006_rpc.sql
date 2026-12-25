create function match_segments(fam uuid, q vector(768), k int default 8, teller uuid default null)
returns table (segment_id uuid, story_id uuid, score real, start_ms int, end_ms int, text_en text, text_native text)
language sql stable as $$
  select s.id, s.story_id, (-(s.embedding <#> q))::real as score, s.start_ms, s.end_ms, s.text_en, s.text_native
  from segments s join stories st on st.id = s.story_id
  where s.family_id = fam and st.is_private = false and st.status = 'ready'
    and (teller is null or st.teller_id = teller)
  order by s.embedding <#> q
  limit k;
$$;

create function theme_gaps(elder uuid)
returns table (theme text, n int) language sql stable as $$
  with t(theme) as (values ('childhood'),('school'),('marriage'),('migration'),('work'),('parenthood'),('food'),('festivals'),('faith'),('hardship'),('friendship'),('advice'),('places'),('family_history'))
  select t.theme, coalesce(count(s.id),0)::int from t left join stories s on s.theme = t.theme and s.teller_id = elder
  group by t.theme order by 2 asc, random();
$$;

create function person_tree(fam uuid)
returns jsonb language sql stable as $$
  select jsonb_build_object(
    'people', (select jsonb_agg(to_jsonb(p) - 'bio_en') from people p where p.family_id = fam),
    'edges', (select jsonb_agg(jsonb_build_object('from', r.from_person, 'to', r.to_person, 'kind', r.kind)) from relationships r where r.family_id = fam),
    'story_counts', (select jsonb_object_agg(teller_id, n) from (select teller_id, count(*) n from stories where family_id = fam and status='ready' group by 1) x)
  );
$$;
