-- MATHVERSE 2/6: fungsi pembantu di schema private (tidak terbuka lewat API).

create schema if not exists private;

-- Detak pemain di room. Dipisah dari match_players supaya tidak memicu sinkronisasi terus-menerus.
create table private.match_heartbeats (
  room_id uuid not null references public.match_rooms (id) on delete cascade,
  player_id uuid not null references public.profiles (id) on delete cascade,
  seen_at timestamptz not null default now(),
  primary key (room_id, player_id)
);
alter table private.match_heartbeats enable row level security;

-- Kata yang tidak boleh ada di nama pemain. whole = true hanya ditolak kalau menjadi seluruh nama,
-- supaya nama asli seperti Basuki atau Nazira tidak ikut tertolak.
create table private.blocked_words (word text primary key, whole boolean not null default false);
alter table private.blocked_words enable row level security;
insert into private.blocked_words (word, whole) values
  ('anjing', false), ('babi', false), ('bangsat', false), ('bajingan', false), ('kontol', false), ('memek', false), ('ngentot', false),
  ('entot', false), ('jancok', false), ('jancuk', false), ('goblok', false), ('tolol', false), ('pepek', false), ('pelacur', false),
  ('lonte', false), ('bokep', false), ('porno', false), ('kampret', false), ('fuck', false), ('bitch', false), ('pussy', false),
  ('nigger', false), ('nigga', false), ('whore', false), ('slut', false), ('hitler', false), ('admin', false), ('moderator', false),
  ('mathverse', false), ('asu', true), ('setan', true), ('perek', true), ('titit', true), ('dick', true), ('shit', true), ('nazi', true), ('porn', true)
on conflict do nothing;

create function private.uid() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v uuid := auth.uid();
begin
  if v is null then raise exception 'NOT_AUTHENTICATED'; end if;
  return v;
end $$;

-- Hari berjalan menurut waktu Jakarta.
create function private.today() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'Asia/Jakarta')::date $$;

create function private.xp_for_level(p_level integer) returns integer
language sql immutable set search_path = '' as $$ select 25 * (p_level - 1) * (p_level + 2) $$;

create function private.level_for_xp(p_xp integer) returns integer
language plpgsql immutable set search_path = '' as $$
declare v integer := floor((sqrt(9 + 4.0 * greatest(p_xp, 0) / 25) - 1) / 2);
begin
  while v < 100 and private.xp_for_level(v + 1) <= p_xp loop v := v + 1; end loop;
  while v > 1 and private.xp_for_level(v) > p_xp loop v := v - 1; end loop;
  return least(100, greatest(1, v));
end $$;

create function private.level_up_coins(p_level integer) returns integer
language sql immutable set search_path = '' as $$ select least(150, 20 + p_level * 5) $$;

create function private.clean_username(p_username text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare v text := btrim(coalesce(p_username, ''));
  -- Angka yang sering dipakai sebagai pengganti huruf dinormalkan sebelum diperiksa.
  v_plain text := translate(lower(v), '013457_', 'oieast');
begin
  if v !~ '^[A-Za-z][A-Za-z0-9_]{2,15}$' then raise exception 'USERNAME_INVALID'; end if;
  if exists (
    select 1 from private.blocked_words w
    where case when w.whole then regexp_replace(v_plain, '[^a-z]', '', 'g') = w.word else position(w.word in v_plain) > 0 end
  ) then raise exception 'USERNAME_BLOCKED'; end if;
  return v;
end $$;

-- Membaca angka seperti yang diketik siswa: 1.500, 2,5, -3/4, 1 1/2, Rp5.000, 25 cm.
-- Aturannya sama dengan parseNumber di src/math/check.ts. Ubah keduanya bersamaan.
create function private.plain_number(p text) returns numeric
language plpgsql immutable set search_path = '' as $$
declare s text := p;
begin
  if position(',' in s) > 0 then
    s := regexp_replace(replace(s, '.', ''), ',', '.');
  elsif s ~ '^-?[1-9]\d{0,2}(\.\d{3})+$' then
    s := replace(s, '.', '');
  end if;
  if s !~ '^-?(\d+(\.\d*)?|\.\d+)$' or length(s) > 40 then return null; end if;
  return s::numeric;
end $$;

create function private.parse_number(p_input text) returns numeric
language plpgsql immutable set search_path = '' as $$
declare s text; m text[]; a numeric; b numeric;
begin
  s := replace(replace(lower(btrim(coalesce(p_input, ''))), '−', '-'), '–', '-');
  s := regexp_replace(regexp_replace(s, '^rp\.?\s*', ''), '[a-z°%²³\s]+$', '');
  m := regexp_match(s, '^(-?)(\d{1,9})\s+(\d{1,9})/(\d{1,9})$');
  if m is not null then
    if m[4]::numeric = 0 then return null; end if;
    return (case when m[1] = '-' then -1 else 1 end) * (m[2]::numeric + m[3]::numeric / m[4]::numeric);
  end if;
  s := regexp_replace(s, '\s+', '', 'g');
  case cardinality(string_to_array(s, '/'))
    when 1 then return private.plain_number(s);
    when 2 then
      a := private.plain_number(split_part(s, '/', 1));
      b := private.plain_number(split_part(s, '/', 2));
      if a is null or b is null or b = 0 then return null; end if;
      return a / b;
    else return null;
  end case;
end $$;

create function private.normalize_text(p text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(regexp_replace(replace(replace(lower(btrim(coalesce(p, ''))), '−', '-'), '–', '-'), '\s+', '', 'g'), '\.$', '')
$$;

create function private.check_answer(p_kind text, p_key jsonb, p_given jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare v numeric; n numeric; tol numeric;
begin
  if p_given is null or jsonb_typeof(p_given) = 'null' then return false; end if;
  case p_kind
    when 'choice', 'boolean', 'match' then return p_given = p_key;
    when 'text' then
      return jsonb_typeof(p_given) = 'string'
        and exists (select 1 from jsonb_array_elements_text(p_key) k where private.normalize_text(k) = private.normalize_text(p_given #>> '{}'));
    when 'number' then
      if jsonb_typeof(p_given) not in ('string', 'number') then return false; end if;
      n := case when jsonb_typeof(p_given) = 'number' then (p_given #>> '{}')::numeric else private.parse_number(p_given #>> '{}') end;
      v := (p_key ->> 'v')::numeric;
      tol := coalesce((p_key ->> 'tol')::numeric, 0.000001 * greatest(1, abs(v)));
      return n is not null and abs(n - v) <= tol;
    else return false;
  end case;
end $$;

-- Soal tanpa kunci jawaban dan pembahasan.
create function private.question_public(p_id text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', q.id, 'grade', q.grade, 'topic', q.topic, 'difficulty', q.difficulty, 'type', q.type, 'kind', q.kind,
    'prompt', q.question, 'figure', q.figure, 'unit', q.unit, 'hint', q.hint, 'timeLimit', q.time_limit,
    'choices', case when q.kind = 'choice' then q.options end,
    'pairs', case when q.kind = 'match' then q.options end)
  from public.math_questions q where q.id = p_id
$$;

create function private.harder(p text) returns text language sql immutable set search_path = ''
as $$ select case p when 'easy' then 'medium' else 'hard' end $$;
create function private.easier(p text) returns text language sql immutable set search_path = ''
as $$ select case p when 'hard' then 'medium' else 'easy' end $$;
create function private.difficulty_for_skill(p integer) returns text language sql immutable set search_path = ''
as $$ select case when p < 40 then 'easy' when p < 70 then 'medium' else 'hard' end $$;
create function private.next_skill(p_skill integer, p_difficulty text, p_correct boolean) returns integer
language sql immutable set search_path = '' as $$
  select case
    when p_correct then
      case p_difficulty
        when 'easy' then case when p_skill >= 45 then p_skill else least(45, p_skill + 4) end
        when 'medium' then case when p_skill >= 80 then p_skill else least(80, p_skill + 6) end
        else least(100, p_skill + 8) end
    else greatest(0, p_skill - case p_difficulty when 'easy' then 8 when 'medium' then 5 else 3 end)
  end
$$;
create function private.base_xp(p text) returns integer language sql immutable set search_path = ''
as $$ select case p when 'easy' then 8 when 'medium' then 14 else 22 end $$;
create function private.base_coins(p text) returns integer language sql immutable set search_path = ''
as $$ select case p when 'easy' then 10 when 'medium' then 20 else 35 end $$;

-- Satu-satunya jalan untuk menambah XP dan koin. Aman dipanggil berulang untuk hadiah yang sama.
create function private.award(p_player uuid, p_source text, p_ref text, p_xp integer, p_coins integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_old integer; v_new integer; v_xp integer; v_level_coins integer := 0; v_items jsonb; l integer;
begin
  select level, xp into v_old, v_xp from public.profiles where id = p_player for update;
  if not found then raise exception 'PROFILE_MISSING'; end if;

  insert into public.reward_ledger (player_id, source, ref, xp, coins) values (p_player, p_source, p_ref, p_xp, p_coins)
  on conflict (player_id, source, ref) do nothing;
  if not found then
    return jsonb_build_object('granted', false, 'xp', 0, 'coins', 0, 'levelBefore', v_old, 'levelAfter', v_old, 'levelCoins', 0, 'items', '[]'::jsonb);
  end if;

  v_new := greatest(v_old, private.level_for_xp(v_xp + p_xp));
  for l in v_old + 1 .. v_new loop
    insert into public.reward_ledger (player_id, source, ref, coins) values (p_player, 'level', l::text, private.level_up_coins(l))
    on conflict (player_id, source, ref) do nothing;
    if found then v_level_coins := v_level_coins + private.level_up_coins(l); end if;
  end loop;

  update public.profiles set xp = xp + p_xp, level = v_new, coins = coins + p_coins + v_level_coins, updated_at = now() where id = p_player;

  -- Item hadiah level.
  with given as (
    insert into public.player_inventory (player_id, item_id, source)
    select p_player, i.id, 'level' from public.items i
    where i.active and i.price = 0 and i.level_required > 1 and i.level_required <= v_new
    on conflict (player_id, item_id) do nothing
    returning item_id
  )
  select coalesce(jsonb_agg(item_id), '[]'::jsonb) into v_items from given;

  return jsonb_build_object('granted', true, 'xp', p_xp, 'coins', p_coins, 'levelBefore', v_old, 'levelAfter', v_new, 'levelCoins', v_level_coins, 'items', v_items);
end $$;

-- Membuka pencapaian yang syaratnya sudah terpenuhi dan mencairkan hadiahnya.
create function private.check_achievements(p_player uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s public.player_stats; v_level integer; v_items integer; v_grades integer; a record; v_new jsonb := '[]'::jsonb; v_done boolean;
begin
  select * into s from public.player_stats where player_id = p_player;
  select level into v_level from public.profiles where id = p_player;
  select count(*) into v_items from public.player_inventory where player_id = p_player;
  select count(distinct t.grade) into v_grades from public.player_topic_stats pt join public.topics t on t.id = pt.topic where pt.player_id = p_player and pt.correct > 0;

  for a in
    select ach.* from public.achievements ach
    where not exists (select 1 from public.player_achievements pa where pa.player_id = p_player and pa.achievement_id = ach.id)
    order by ach.position
  loop
    v_done := case a.id
      when 'first-step' then s.challenges >= 1
      when 'math-beginner' then s.answered >= 10
      when 'math-expert' then s.answered >= 30 and s.correct * 10 >= s.answered * 9
      when 'speed-solver' then s.fast >= 5
      when 'streak-10' then s.best_streak >= 10
      when 'social-player' then s.matches >= 1
      when 'champion' then s.wins >= 1
      when 'collector' then v_items >= 10
      when 'explorer' then s.chests >= 3
      when 'all-grades' then v_grades = 3
      when 'level-10' then v_level >= 10
      else false end;
    if v_done then
      insert into public.player_achievements (player_id, achievement_id) values (p_player, a.id) on conflict do nothing;
      if found then
        perform private.award(p_player, 'achievement', a.id, 0, a.reward);
        v_new := v_new || jsonb_build_array(a.id);
      end if;
    end if;
  end loop;
  return v_new;
end $$;

-- Potret lengkap keadaan pemain, dikirim ke aplikasi setelah setiap perubahan.
create function private.player_state(p_player uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id, 'username', p.username, 'grade', p.grade, 'avatar', p.avatar,
    'level', p.level, 'xp', p.xp, 'coins', p.coins, 'createdAt', p.created_at,
    'inventory', (select coalesce(jsonb_agg(i.item_id order by i.id), '[]'::jsonb) from public.player_inventory i where i.player_id = p.id),
    'stats', (select jsonb_build_object('answered', s.answered, 'correct', s.correct, 'challenges', s.challenges, 'matches', s.matches, 'wins', s.wins, 'streak', s.streak, 'bestStreak', s.best_streak, 'fast', s.fast, 'chests', s.chests) from public.player_stats s where s.player_id = p.id),
    'topics', (select coalesce(jsonb_object_agg(t.topic, jsonb_build_object('answered', t.answered, 'correct', t.correct, 'skill', t.skill)), '{}'::jsonb) from public.player_topic_stats t where t.player_id = p.id),
    'achievements', (select coalesce(jsonb_agg(jsonb_build_object('id', a.achievement_id, 'unlockedAt', a.unlocked_at) order by a.id), '[]'::jsonb) from public.player_achievements a where a.player_id = p.id),
    'daily', coalesce(
      (select jsonb_build_object('date', d.day, 'answered', d.answered, 'correct', d.correct, 'wins', d.wins, 'topics', to_jsonb(d.topics), 'claimed', to_jsonb(d.claimed)) from public.daily_progress d where d.player_id = p.id and d.day = private.today()),
      jsonb_build_object('date', private.today(), 'answered', 0, 'correct', 0, 'wins', 0, 'topics', '[]'::jsonb, 'claimed', '[]'::jsonb)))
  from public.profiles p where p.id = p_player
$$;
