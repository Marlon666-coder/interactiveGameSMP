-- MATHVERSE 4/6: tantangan matematika, hadiah, misi harian, dan ekspedisi harta.

-- Harta hari ini: tiga titik yang sama untuk semua pemain, berganti setiap hari.
create function private.treasures_today() returns setof public.treasure_spots
language sql stable security definer set search_path = '' as $$
  select * from public.treasure_spots order by md5(private.today()::text || ':' || id) limit 3
$$;

-- Memilih soal berikutnya: bentuk soal yang belum muncul di sesi ini, lalu yang paling lama tidak dilihat pemain.
create function private.pick_question(s public.challenge_sessions) returns text
language sql volatile security definer set search_path = '' as $$
  select q.id
  from public.math_questions q
  left join lateral (select max(h.completed_at) as last_at from public.player_progress h where h.player_id = s.player_id and h.question_id = q.id) seen on true
  where q.active
    and q.grade = s.grade
    and (s.topic is null or q.topic = s.topic)
    and (case s.mode when 'speed' then q.type = 'speed' when 'treasure' then q.type not in ('speed', 'match') else q.type <> 'speed' end)
    and not exists (select 1 from public.player_progress u where u.session_id = s.id and u.question_id = q.id)
  order by
    (q.difficulty = s.difficulty) desc,
    exists (select 1 from public.player_progress u join public.math_questions uq on uq.id = u.question_id where u.session_id = s.id and uq.topic = q.topic and uq.template = q.template),
    seen.last_at nulls first,
    random()
  limit 1
$$;

create function private.session_json(s public.challenge_sessions) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', s.id, 'mode', s.mode, 'grade', s.grade, 'topic', s.topic, 'adaptive', s.adaptive, 'difficulty', s.difficulty,
    'total', s.total, 'position', s.position, 'correct', s.correct, 'streak', s.streak, 'extra', s.extra)
$$;

create function public.start_challenge(p_mode text, p_grade integer, p_topic text default null, p_difficulty text default 'auto') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.uid(); v_topic public.topics; v_diff text; v_skill integer; s public.challenge_sessions;
begin
  if not exists (select 1 from public.profiles where id = v_uid) then raise exception 'PROFILE_MISSING'; end if;
  if p_mode is null or p_mode not in ('practice', 'speed') then raise exception 'MODE_INVALID'; end if;
  if p_grade is null or p_grade not in (7, 8, 9) then raise exception 'GRADE_INVALID'; end if;
  if p_difficulty is null or p_difficulty not in ('auto', 'easy', 'medium', 'hard') then raise exception 'DIFFICULTY_INVALID'; end if;
  if p_mode = 'practice' then
    select * into v_topic from public.topics where id = p_topic and grade = p_grade;
    if not found then raise exception 'TOPIC_UNKNOWN'; end if;
    select skill into v_skill from public.player_topic_stats where player_id = v_uid and topic = p_topic;
  end if;
  v_diff := case when p_mode = 'speed' then 'easy' when p_difficulty = 'auto' then private.difficulty_for_skill(coalesce(v_skill, 30)) else p_difficulty end;

  -- Sesi lama yang ditinggalkan tidak bisa dilanjutkan atau dicairkan lagi.
  delete from public.challenge_sessions where player_id = v_uid and status = 'active' and position = 0;
  update public.challenge_sessions set status = 'finished', finished_at = now() where player_id = v_uid and status = 'active';

  insert into public.challenge_sessions (player_id, mode, grade, topic, adaptive, difficulty, total)
  values (v_uid, p_mode, p_grade, case when p_mode = 'practice' then p_topic end, p_mode = 'practice' and p_difficulty = 'auto', v_diff, case p_mode when 'speed' then 10 else 5 end)
  returning * into s;
  return private.session_json(s);
end $$;

-- Mengeluarkan soal berikutnya. Kalau soal sebelumnya belum dijawab, soal dan sisa waktunya tetap sama
-- sehingga memuat ulang halaman tidak menambah waktu.
create function public.next_question(p_session uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.uid(); s public.challenge_sessions; v_id text; v_limit integer;
begin
  select * into s from public.challenge_sessions where id = p_session and player_id = v_uid for update;
  if not found then raise exception 'SESSION_UNKNOWN'; end if;
  if s.status <> 'active' or s.position >= s.total then return jsonb_build_object('session', private.session_json(s), 'question', null); end if;
  if s.question_id is null then
    v_id := private.pick_question(s);
    if v_id is null then raise exception 'NO_QUESTIONS'; end if;
    update public.challenge_sessions set question_id = v_id, issued_at = clock_timestamp() where id = s.id returning * into s;
  end if;
  select time_limit into v_limit from public.math_questions where id = s.question_id;
  return jsonb_build_object('session', private.session_json(s), 'question', private.question_public(s.question_id),
    'remaining', greatest(0, v_limit - extract(epoch from clock_timestamp() - s.issued_at)));
end $$;

create function public.submit_answer(p_session uuid, p_question text, p_answer jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.uid(); s public.challenge_sessions; q public.math_questions;
  v_elapsed numeric; v_late boolean; v_ok boolean; v_fast boolean; v_xp integer := 0; v_extra boolean := false; v_next text;
begin
  select * into s from public.challenge_sessions where id = p_session and player_id = v_uid for update;
  if not found then raise exception 'SESSION_UNKNOWN'; end if;
  if s.status <> 'active' or s.question_id is null or s.question_id <> p_question then raise exception 'QUESTION_NOT_ACTIVE'; end if;
  select * into q from public.math_questions where id = s.question_id;

  v_elapsed := extract(epoch from clock_timestamp() - s.issued_at);
  -- Toleransi 3 detik untuk jaringan lambat.
  v_late := v_elapsed > q.time_limit + 3;
  v_ok := not v_late and private.check_answer(q.kind, q.correct_answer, p_answer);
  v_fast := v_ok and v_elapsed <= q.time_limit / 3.0;
  if v_ok then v_xp := private.base_xp(q.difficulty) + case when v_fast then private.base_xp(q.difficulty) / 4 else 0 end; end if;

  insert into public.player_progress (player_id, session_id, question_id, is_correct, is_fast, score, elapsed_ms)
  values (v_uid, s.id, q.id, v_ok, v_fast, v_xp, least(2000000000, (v_elapsed * 1000)::bigint)::integer);

  update public.player_stats set
    answered = answered + 1, correct = correct + v_ok::integer, fast = fast + v_fast::integer,
    streak = case when v_ok then streak + 1 else 0 end,
    best_streak = greatest(best_streak, case when v_ok then streak + 1 else 0 end)
  where player_id = v_uid;
  insert into public.player_topic_stats as t (player_id, topic, answered, correct, skill)
  values (v_uid, q.topic, 1, v_ok::integer, private.next_skill(30, q.difficulty, v_ok))
  on conflict (player_id, topic) do update set answered = t.answered + 1, correct = t.correct + v_ok::integer, skill = private.next_skill(t.skill, q.difficulty, v_ok);
  insert into public.daily_progress as d (player_id, day, answered, correct) values (v_uid, private.today(), 1, v_ok::integer)
  on conflict (player_id, day) do update set answered = d.answered + 1, correct = d.correct + v_ok::integer;

  -- Mode adaptif: dua jawaban benar beruntun menaikkan kesulitan; satu salah menurunkannya
  -- dan menambah satu soal latihan (paling banyak dua).
  v_next := s.difficulty;
  if s.adaptive then
    if v_ok and s.streak + 1 >= 2 then v_next := private.harder(s.difficulty);
    elsif not v_ok then
      v_next := private.easier(s.difficulty);
      v_extra := s.extra < 2;
    end if;
  end if;
  update public.challenge_sessions set
    position = position + 1, correct = correct + v_ok::integer,
    streak = case when not v_ok then 0 when v_next <> difficulty then 0 else streak + 1 end,
    difficulty = v_next, total = total + v_extra::integer, extra = extra + v_extra::integer,
    question_id = null, issued_at = null
  where id = s.id returning * into s;

  return jsonb_build_object('correct', v_ok, 'late', v_late, 'fast', v_fast, 'xp', v_xp, 'answer', q.correct_answer, 'explanation', q.explanation, 'extraAdded', v_extra, 'session', private.session_json(s));
end $$;

-- Menutup sesi dan mencairkan hadiah. Boleh dipanggil ulang: hasil yang sama dikembalikan tanpa hadiah tambahan.
create function public.complete_challenge(p_session uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.uid(); s public.challenge_sessions; v_xp integer; v_coin_sum integer; v_n integer; v_coins integer; v_perfect boolean;
  v_award jsonb; v_result jsonb; v_ref text; v_source text := 'challenge';
begin
  select * into s from public.challenge_sessions where id = p_session and player_id = v_uid for update;
  if not found then raise exception 'SESSION_UNKNOWN'; end if;
  if s.status = 'finished' then
    if s.result is null then raise exception 'SESSION_CLOSED'; end if;
    return s.result || jsonb_build_object('player', private.player_state(v_uid));
  end if;
  if s.position < s.total then raise exception 'SESSION_INCOMPLETE'; end if;

  select coalesce(sum(pp.score), 0), coalesce(sum(case when pp.is_correct then private.base_coins(q.difficulty) end), 0), count(*)
    into v_xp, v_coin_sum, v_n
  from public.player_progress pp join public.math_questions q on q.id = pp.question_id where pp.session_id = s.id;
  v_perfect := s.correct = v_n and v_n >= 5;
  -- Rata-rata nilai koin per soal, dibulatkan ke terdekat.
  v_coins := (2 * v_coin_sum + v_n) / (2 * v_n) + case when v_perfect then 5 else 0 end;
  v_ref := s.id::text;

  if s.mode = 'treasure' then
    v_source := 'treasure';
    v_ref := private.today()::text || ':' || s.spot_id;
    if s.correct > 0 then
      insert into public.treasure_claims (player_id, day, spot_id) values (v_uid, private.today(), s.spot_id) on conflict do nothing;
      if found then update public.player_stats set chests = chests + 1 where player_id = v_uid; end if;
      v_xp := 25;
      v_coins := 20;
    else
      v_xp := 0;
      v_coins := 0;
    end if;
  else
    update public.player_stats set challenges = challenges + 1 where player_id = v_uid;
    if s.topic is not null and s.correct > 0 then
      insert into public.daily_progress as d (player_id, day, topics) values (v_uid, private.today(), array[s.topic])
      on conflict (player_id, day) do update set topics = case when s.topic = any (d.topics) then d.topics else d.topics || s.topic end;
    end if;
  end if;

  if v_xp + v_coins > 0 then v_award := private.award(v_uid, v_source, v_ref, v_xp, v_coins);
  else v_award := jsonb_build_object('granted', false, 'xp', 0, 'coins', 0, 'levelCoins', 0, 'items', '[]'::jsonb) || (select jsonb_build_object('levelBefore', level, 'levelAfter', level) from public.profiles where id = v_uid);
  end if;
  v_result := jsonb_build_object('mode', s.mode, 'topic', s.topic, 'correct', s.correct, 'total', v_n, 'perfect', v_perfect, 'reward', v_award, 'achievements', private.check_achievements(v_uid));
  update public.challenge_sessions set status = 'finished', finished_at = now(), result = v_result where id = s.id;
  return v_result || jsonb_build_object('player', private.player_state(v_uid));
end $$;

create function public.claim_daily(p_task text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.uid(); d public.daily_progress; v_xp integer; v_coins integer; v_done boolean; v_award jsonb;
begin
  select * into d from public.daily_progress where player_id = v_uid and day = private.today() for update;
  if not found then raise exception 'TASK_NOT_DONE'; end if;
  case p_task
    when 'soal5' then v_done := d.answered >= 5; v_xp := 20; v_coins := 15;
    when 'akurasi80' then v_done := d.answered >= 5 and d.correct * 100 >= d.answered * 80; v_xp := 25; v_coins := 20;
    when 'materi3' then v_done := cardinality(d.topics) >= 3; v_xp := 30; v_coins := 30;
    when 'menang1' then v_done := d.wins >= 1; v_xp := 40; v_coins := 40;
    else raise exception 'TASK_UNKNOWN';
  end case;
  if p_task = any (d.claimed) then raise exception 'ALREADY_CLAIMED'; end if;
  if not v_done then raise exception 'TASK_NOT_DONE'; end if;
  update public.daily_progress set claimed = claimed || p_task where player_id = v_uid and day = d.day;
  v_award := private.award(v_uid, 'daily', d.day::text || ':' || p_task, v_xp, v_coins);
  return jsonb_build_object('reward', v_award, 'achievements', private.check_achievements(v_uid), 'player', private.player_state(v_uid));
end $$;

create function public.get_treasures() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := private.uid();
begin
  return (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'clueX', t.clue_x, 'clueY', t.clue_y,
      'claimed', c.spot_id is not null,
      -- Koordinat baru dibuka setelah hartanya diambil.
      'x', case when c.spot_id is not null then t.x end, 'y', case when c.spot_id is not null then t.y end) order by t.id), '[]'::jsonb)
    from private.treasures_today() t
    left join public.treasure_claims c on c.player_id = v_uid and c.day = private.today() and c.spot_id = t.id);
end $$;

-- Menggali di koordinat (x, y). Kalau tepat, sesi satu soal dibuka; menjawab benar berarti peti terbuka.
create function public.dig_treasure(p_x integer, p_y integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.uid(); v_grade integer; v_level integer; v_spot integer; s public.challenge_sessions;
begin
  select grade, level into v_grade, v_level from public.profiles where id = v_uid;
  if not found then raise exception 'PROFILE_MISSING'; end if;
  select t.id into v_spot from private.treasures_today() t where t.x = p_x and t.y = p_y;
  if v_spot is null then return jsonb_build_object('found', false); end if;
  if exists (select 1 from public.treasure_claims where player_id = v_uid and day = private.today() and spot_id = v_spot) then
    return jsonb_build_object('found', true, 'claimed', true);
  end if;
  delete from public.challenge_sessions where player_id = v_uid and status = 'active' and position = 0;
  update public.challenge_sessions set status = 'finished', finished_at = now() where player_id = v_uid and status = 'active';
  insert into public.challenge_sessions (player_id, mode, grade, difficulty, total, spot_id)
  values (v_uid, 'treasure', v_grade, case when v_level >= 5 then 'medium' else 'easy' end, 1, v_spot) returning * into s;
  return jsonb_build_object('found', true, 'claimed', false, 'session', private.session_json(s));
end $$;
