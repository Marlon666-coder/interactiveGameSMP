-- MATHVERSE 5/6: room dan Math Battle.
--
-- Pertandingan berjalan sebagai mesin status yang seluruhnya dihitung di server:
--   lobby -> countdown -> question <-> reveal -> finished
-- Tidak ada proses latar belakang. Setiap kali anggota room memanggil room_state atau menjawab,
-- private.tick_room memajukan status yang sudah jatuh tempo. Karena itu pertandingan tetap jalan
-- walaupun host keluar atau ada pemain yang terputus.

create function private.match_config() returns table (questions integer, answer_seconds integer, reveal_seconds integer, countdown_seconds integer, online_seconds integer)
language sql immutable set search_path = '' as $$ select 10, 60, 7, 4, 15 $$;

-- Memberi tahu anggota room lewat Realtime bahwa ada perubahan. Isinya kosong: aplikasi mengambil
-- keadaan terbaru lewat room_state. Kalau Realtime bermasalah, aplikasi tetap menyusul lewat polling.
create function private.poke(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
    execute 'select realtime.send($1, $2, $3, $4)' using '{}'::jsonb, 'sync', 'room:' || p_room, true;
  end if;
exception when others then null;
end $$;

create function private.is_room_member(p_room uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.match_players mp where mp.room_id = p_room and mp.player_id = auth.uid() and mp.left_at is null)
$$;

-- Dipanggil dengan baris room terkunci: menutup room kosong dan memindahkan host yang hilang.
create function private.fix_room(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.match_rooms; v_host uuid; v_online interval := (select online_seconds from private.match_config()) * interval '1 second';
begin
  select * into r from public.match_rooms where id = p_room;
  if r.status = 'closed' then return; end if;
  -- Di lobby, pemain yang hilang lebih dari 60 detik dikeluarkan supaya tidak menahan pertandingan.
  if r.status = 'lobby' then
    delete from public.match_players mp using private.match_heartbeats h
    where mp.room_id = p_room and h.room_id = p_room and h.player_id = mp.player_id and h.seen_at < clock_timestamp() - interval '60 seconds';
  end if;
  if not exists (select 1 from public.match_players where room_id = p_room and left_at is null) then
    update public.match_rooms set status = 'closed', updated_at = now() where id = p_room;
    return;
  end if;
  if exists (
    select 1 from public.match_players mp join private.match_heartbeats h on h.room_id = mp.room_id and h.player_id = mp.player_id
    where mp.room_id = p_room and mp.player_id = r.host_id and mp.left_at is null and h.seen_at > clock_timestamp() - 2 * v_online
  ) then return; end if;
  select mp.player_id into v_host
  from public.match_players mp left join private.match_heartbeats h on h.room_id = mp.room_id and h.player_id = mp.player_id
  where mp.room_id = p_room and mp.left_at is null
  order by (h.seen_at > clock_timestamp() - v_online) desc nulls last, mp.joined_at limit 1;
  if v_host is distinct from r.host_id then
    update public.match_rooms set host_id = v_host, updated_at = now() where id = p_room;
    perform private.poke(p_room);
  end if;
end $$;

create function private.leave_room(p_room uuid, p_player uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.match_rooms;
begin
  select * into r from public.match_rooms where id = p_room for update;
  if not found then return; end if;
  if r.status = 'playing' then
    update public.match_players set left_at = now(), ready = false where room_id = p_room and player_id = p_player and left_at is null;
  else
    delete from public.match_players where room_id = p_room and player_id = p_player;
  end if;
  delete from private.match_heartbeats where room_id = p_room and player_id = p_player;
  perform private.fix_room(p_room);
  perform private.poke(p_room);
end $$;

create function private.leave_other_rooms(p_player uuid, p_except uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  for v in select mp.room_id from public.match_players mp join public.match_rooms r on r.id = mp.room_id
    where mp.player_id = p_player and mp.left_at is null and r.status <> 'closed' and mp.room_id is distinct from p_except
  loop perform private.leave_room(v, p_player); end loop;
end $$;

create function private.touch(p_room uuid, p_player uuid) returns void
language sql security definer set search_path = '' as $$
  insert into private.match_heartbeats (room_id, player_id, seen_at) values (p_room, p_player, clock_timestamp())
  on conflict (room_id, player_id) do update set seen_at = excluded.seen_at
$$;

create function private.enter_phase(p_room uuid, p_phase text, p_index integer, p_seconds integer) returns public.match_rooms
language sql security definer set search_path = '' as $$
  update public.match_rooms set phase = p_phase, question_index = p_index, phase_started_at = clock_timestamp(),
    phase_ends_at = clock_timestamp() + p_seconds * interval '1 second', updated_at = now()
  where id = p_room returning *
$$;

-- Menghitung peringkat dan mencairkan hadiah tepat satu kali untuk setiap pemain.
create function private.finalize_match(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.match_rooms; v_count integer; p record; v_xp integer; v_coins integer; v_today integer; v_win boolean;
begin
  select * into r from public.match_rooms where id = p_room for update;
  if r.status <> 'playing' then return; end if;
  update public.match_rooms set status = 'finished', phase = 'finished', phase_ends_at = null, updated_at = now() where id = p_room;
  select count(distinct a.player_id) into v_count from public.match_answers a where a.room_id = p_room and a.round = r.round;

  for p in
    select x.* from (
      select mp.player_id, mp.score, mp.correct, mp.left_at, rank() over (order by (mp.left_at is null) desc, mp.score desc, mp.correct desc) as rk
      from public.match_players mp
      where mp.room_id = p_room
        and (mp.left_at is null or exists (select 1 from public.match_answers a where a.room_id = p_room and a.round = r.round and a.player_id = mp.player_id))
    ) x order by x.player_id
  loop
    v_win := p.rk = 1 and p.score > 0 and p.left_at is null and v_count >= 2;
    v_xp := 0;
    v_coins := 0;
    select count(*) into v_today from public.reward_ledger l
    where l.player_id = p.player_id and l.source = 'match' and (l.created_at at time zone 'Asia/Jakarta')::date = private.today();
    -- Hadiah hanya untuk pertandingan sungguhan: minimal dua pemain menjawab, tidak keluar, dan punya jawaban benar.
    if v_count >= 2 and p.left_at is null and p.correct > 0 and v_today < 20 then
      v_xp := (case p.rk when 1 then 60 when 2 then 40 when 3 then 30 else 20 end) + 4 * p.correct;
      v_coins := case p.rk when 1 then 50 when 2 then 30 when 3 then 20 else 10 end;
    end if;
    insert into public.match_results (room_id, round, player_id, score, correct_answers, rank, xp, coins)
    values (p_room, r.round, p.player_id, p.score, p.correct, p.rk, v_xp, v_coins) on conflict (room_id, round, player_id) do nothing;
    if found and p.left_at is null and v_count >= 2 then
      update public.player_stats set matches = matches + 1, wins = wins + v_win::integer where player_id = p.player_id;
      if v_win then
        insert into public.daily_progress as d (player_id, day, wins) values (p.player_id, private.today(), 1)
        on conflict (player_id, day) do update set wins = d.wins + 1;
      end if;
      if v_xp + v_coins > 0 then perform private.award(p.player_id, 'match', p_room || ':' || r.round, v_xp, v_coins); end if;
      perform private.check_achievements(p.player_id);
    end if;
  end loop;
end $$;

create function private.tick_room(p_room uuid) returns public.match_rooms
language plpgsql security definer set search_path = '' as $$
declare r public.match_rooms; cfg record; v_now timestamptz; v_waiting integer; v_changed boolean := false;
begin
  select * into r from public.match_rooms where id = p_room for update;
  if not found then raise exception 'ROOM_UNKNOWN'; end if;
  select * into cfg from private.match_config();
  perform private.fix_room(p_room);
  select * into r from public.match_rooms where id = p_room;
  v_now := clock_timestamp();
  while r.status = 'playing' loop
    if r.phase = 'countdown' then
      exit when v_now < r.phase_ends_at;
      r := private.enter_phase(p_room, 'question', 0, cfg.answer_seconds);
    elsif r.phase = 'question' then
      select count(*) into v_waiting
      from public.match_players mp join private.match_heartbeats h on h.room_id = mp.room_id and h.player_id = mp.player_id
      where mp.room_id = p_room and mp.left_at is null and mp.answered_index < r.question_index
        and h.seen_at > v_now - cfg.online_seconds * interval '1 second';
      -- Lanjut kalau waktu habis (plus toleransi 1 detik) atau semua pemain yang online sudah menjawab.
      exit when v_waiting > 0 and v_now < r.phase_ends_at + interval '1 second';
      r := private.enter_phase(p_room, 'reveal', r.question_index, cfg.reveal_seconds);
    else
      exit when v_now < r.phase_ends_at;
      if r.question_index + 1 >= cfg.questions then
        perform private.finalize_match(p_room);
        select * into r from public.match_rooms where id = p_room;
      else
        r := private.enter_phase(p_room, 'question', r.question_index + 1, cfg.answer_seconds);
      end if;
    end if;
    v_changed := true;
  end loop;
  if v_changed then perform private.poke(p_room); end if;
  return r;
end $$;

create function public.create_room(p_grade integer default null, p_max integer default 8) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.uid(); v_code text; v_id uuid; v_abc constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  if not exists (select 1 from public.profiles where id = v_uid) then raise exception 'PROFILE_MISSING'; end if;
  if p_grade is not null and p_grade not in (7, 8, 9) then raise exception 'GRADE_INVALID'; end if;
  if p_max is null or p_max not between 2 and 8 then raise exception 'MAX_INVALID'; end if;
  perform private.leave_other_rooms(v_uid);
  -- Room yang ditinggalkan begitu saja ditutup supaya kodenya tidak bisa dipakai lagi.
  update public.match_rooms set status = 'closed' where status <> 'closed' and updated_at < now() - interval '3 hours';
  loop
    select string_agg(substr(v_abc, 1 + floor(random() * length(v_abc))::integer, 1), '') into v_code from generate_series(1, 6);
    insert into public.match_rooms (room_code, host_id, grade, max_players) values (v_code, v_uid, p_grade, p_max)
    on conflict (room_code) do nothing returning id into v_id;
    exit when v_id is not null;
  end loop;
  insert into public.match_players (room_id, player_id, ready) values (v_id, v_uid, true);
  perform private.touch(v_id, v_uid);
  return jsonb_build_object('id', v_id, 'code', v_code);
end $$;

create function public.join_room(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.uid(); r public.match_rooms;
begin
  if not exists (select 1 from public.profiles where id = v_uid) then raise exception 'PROFILE_MISSING'; end if;
  -- Kunci baris room: dua pemain yang masuk bersamaan ke satu tempat tersisa diproses bergantian.
  select * into r from public.match_rooms where room_code = upper(btrim(coalesce(p_code, ''))) for update;
  if not found or r.status = 'closed' then raise exception 'ROOM_UNKNOWN'; end if;
  perform private.fix_room(r.id);
  select * into r from public.match_rooms where id = r.id;
  if r.status = 'closed' then raise exception 'ROOM_UNKNOWN'; end if;

  if exists (select 1 from public.match_players where room_id = r.id and player_id = v_uid) then
    -- Masuk kembali setelah terputus atau keluar.
    if r.status = 'playing' and exists (select 1 from public.match_players where room_id = r.id and player_id = v_uid and left_at is not null) then
      raise exception 'MATCH_LEFT';
    end if;
  else
    if r.status <> 'lobby' then raise exception 'MATCH_STARTED'; end if;
    if (select count(*) from public.match_players where room_id = r.id) >= r.max_players then raise exception 'ROOM_FULL'; end if;
    insert into public.match_players (room_id, player_id) values (r.id, v_uid);
  end if;
  perform private.leave_other_rooms(v_uid, r.id);
  perform private.touch(r.id, v_uid);
  perform private.poke(r.id);
  return jsonb_build_object('id', r.id, 'code', r.room_code);
end $$;

create function public.leave_room(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.leave_room(p_room, private.uid());
end $$;

create function public.set_ready(p_room uuid, p_ready boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.uid();
begin
  if not exists (select 1 from public.match_rooms where id = p_room and status = 'lobby') then raise exception 'ROOM_NOT_IN_LOBBY'; end if;
  update public.match_players set ready = coalesce(p_ready, false) where room_id = p_room and player_id = v_uid;
  if not found then raise exception 'NOT_A_MEMBER'; end if;
  perform private.poke(p_room);
end $$;

create function public.kick_player(p_room uuid, p_player uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.uid();
begin
  if not exists (select 1 from public.match_rooms where id = p_room and host_id = v_uid and status = 'lobby') then raise exception 'NOT_HOST'; end if;
  if p_player = v_uid then raise exception 'NOT_A_MEMBER'; end if;
  perform private.leave_room(p_room, p_player);
end $$;

create function public.start_match(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.uid(); r public.match_rooms; cfg record; v_round smallint;
begin
  select * into r from public.match_rooms where id = p_room for update;
  if not found then raise exception 'ROOM_UNKNOWN'; end if;
  perform private.touch(p_room, v_uid);
  perform private.fix_room(p_room);
  select * into r from public.match_rooms where id = p_room;
  if r.host_id <> v_uid then raise exception 'NOT_HOST'; end if;
  if r.status <> 'lobby' then raise exception 'ROOM_NOT_IN_LOBBY'; end if;
  if (select count(*) from public.match_players where room_id = p_room) < 2 then raise exception 'NEED_MORE_PLAYERS'; end if;
  if exists (select 1 from public.match_players where room_id = p_room and not ready and player_id <> v_uid) then raise exception 'NOT_ALL_READY'; end if;
  select * into cfg from private.match_config();
  v_round := r.round + 1;

  -- 4 mudah, 4 sedang, 2 sulit. Semuanya bentuk yang wajar dijawab dalam 60 detik.
  insert into public.match_questions (room_id, round, idx, question_id)
  select p_room, v_round, row_number() over (order by x.lvl, random()) - 1, x.id
  from (
    select q.id, l.lvl, row_number() over (partition by l.lvl order by random()) as rn, l.take
    from (
      select distinct on (m.topic, m.template) m.id, m.difficulty from public.math_questions m
      where m.active and (r.grade is null or m.grade = r.grade) and m.type not in ('speed', 'match')
        and (m.difficulty <> 'hard' or m.kind = 'choice')
      order by m.topic, m.template, random()
    ) q join (values ('easy', 1, 4), ('medium', 2, 4), ('hard', 3, 2)) as l (d, lvl, take) on l.d = q.difficulty
  ) x where x.rn <= x.take;
  if (select count(*) from public.match_questions where room_id = p_room and round = v_round) < cfg.questions then raise exception 'NO_QUESTIONS'; end if;

  update public.match_players set score = 0, correct = 0, answered_index = -1 where room_id = p_room;
  update public.match_rooms set status = 'playing', round = v_round where id = p_room;
  perform private.enter_phase(p_room, 'countdown', -1, cfg.countdown_seconds);
  perform private.poke(p_room);
end $$;

create function public.submit_match_answer(p_room uuid, p_index integer, p_answer jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.uid(); r public.match_rooms; q public.math_questions; cfg record; v_elapsed numeric; v_ok boolean; v_points integer := 0;
begin
  select * into r from public.match_rooms where id = p_room for update;
  if not found then raise exception 'ROOM_UNKNOWN'; end if;
  select * into cfg from private.match_config();
  if r.status <> 'playing' or r.phase <> 'question' or r.question_index <> p_index or clock_timestamp() > r.phase_ends_at + interval '1.5 seconds' then
    raise exception 'QUESTION_CLOSED';
  end if;
  if not exists (select 1 from public.match_players where room_id = p_room and player_id = v_uid and left_at is null) then raise exception 'NOT_A_MEMBER'; end if;
  select m.* into q from public.match_questions mq join public.math_questions m on m.id = mq.question_id
  where mq.room_id = p_room and mq.round = r.round and mq.idx = p_index;

  v_elapsed := greatest(0, extract(epoch from clock_timestamp() - r.phase_started_at));
  v_ok := private.check_answer(q.kind, q.correct_answer, p_answer);
  -- 100 poin untuk jawaban benar, ditambah bonus kecepatan paling banyak 50.
  if v_ok then v_points := 100 + floor(50 * greatest(0, 1 - v_elapsed / cfg.answer_seconds))::integer; end if;

  insert into public.match_answers (room_id, round, idx, player_id, answer, is_correct, points, elapsed_ms)
  values (p_room, r.round, p_index, v_uid, p_answer, v_ok, v_points, (v_elapsed * 1000)::integer)
  on conflict do nothing;
  if not found then raise exception 'ALREADY_ANSWERED'; end if;
  update public.match_players set score = score + v_points, correct = correct + v_ok::integer, answered_index = p_index where room_id = p_room and player_id = v_uid;

  insert into public.player_progress (player_id, question_id, is_correct, score, elapsed_ms) values (v_uid, q.id, v_ok, v_points, (v_elapsed * 1000)::integer);
  update public.player_stats set answered = answered + 1, correct = correct + v_ok::integer where player_id = v_uid;
  insert into public.daily_progress as d (player_id, day, answered, correct) values (v_uid, private.today(), 1, v_ok::integer)
  on conflict (player_id, day) do update set answered = d.answered + 1, correct = d.correct + v_ok::integer;

  perform private.touch(p_room, v_uid);
  perform private.poke(p_room);
  perform private.tick_room(p_room);
end $$;

create function public.room_state(p_room uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.uid(); r public.match_rooms; cfg record; v_qid text; v_q jsonb; v_reveal jsonb; v_results jsonb; v_mine jsonb;
begin
  if not exists (select 1 from public.match_players where room_id = p_room and player_id = v_uid and left_at is null) then raise exception 'NOT_A_MEMBER'; end if;
  perform private.touch(p_room, v_uid);
  r := private.tick_room(p_room);
  select * into cfg from private.match_config();

  if r.status = 'playing' and r.phase in ('question', 'reveal') then
    select question_id into v_qid from public.match_questions where room_id = p_room and round = r.round and idx = r.question_index;
    v_q := private.question_public(v_qid) || jsonb_build_object('timeLimit', cfg.answer_seconds);
    select a.answer into v_mine from public.match_answers a where a.room_id = p_room and a.round = r.round and a.idx = r.question_index and a.player_id = v_uid;
    -- Kunci, pembahasan, dan hasil pemain lain baru dibuka setelah semua selesai menjawab.
    if r.phase = 'reveal' then
      select jsonb_build_object('answer', m.correct_answer, 'explanation', m.explanation,
        'answers', (select coalesce(jsonb_object_agg(a.player_id, jsonb_build_object('correct', a.is_correct, 'points', a.points)), '{}'::jsonb) from public.match_answers a where a.room_id = p_room and a.round = r.round and a.idx = r.question_index))
        into v_reveal from public.math_questions m where m.id = v_qid;
    end if;
  end if;
  if r.status = 'finished' then
    select jsonb_agg(jsonb_build_object('playerId', mr.player_id, 'username', p.username, 'level', p.level, 'avatar', p.avatar, 'score', mr.score, 'correct', mr.correct_answers, 'rank', mr.rank, 'xp', mr.xp, 'coins', mr.coins) order by mr.rank, p.username)
      into v_results from public.match_results mr join public.profiles p on p.id = mr.player_id where mr.room_id = p_room and mr.round = r.round;
  end if;

  return jsonb_build_object(
    'serverNow', (extract(epoch from clock_timestamp()) * 1000)::bigint,
    'room', jsonb_build_object('id', r.id, 'code', r.room_code, 'status', r.status, 'phase', r.phase, 'grade', r.grade, 'maxPlayers', r.max_players, 'round', r.round,
      'hostId', r.host_id, 'index', r.question_index, 'total', cfg.questions,
      'startedAt', (extract(epoch from r.phase_started_at) * 1000)::bigint, 'endsAt', (extract(epoch from r.phase_ends_at) * 1000)::bigint),
    'players', (select coalesce(jsonb_agg(jsonb_build_object('id', mp.player_id, 'username', p.username, 'level', p.level, 'avatar', p.avatar,
        'ready', mp.ready or mp.player_id = r.host_id, 'score', mp.score, 'correct', mp.correct,
        'answered', r.question_index >= 0 and mp.answered_index >= r.question_index, 'left', mp.left_at is not null,
        'online', mp.left_at is null and coalesce(h.seen_at > clock_timestamp() - cfg.online_seconds * interval '1 second', false)) order by mp.joined_at), '[]'::jsonb)
      from public.match_players mp join public.profiles p on p.id = mp.player_id
      left join private.match_heartbeats h on h.room_id = mp.room_id and h.player_id = mp.player_id where mp.room_id = p_room),
    'question', v_q, 'myAnswer', v_mine, 'reveal', v_reveal, 'results', v_results);
end $$;

-- Room aktif pemain ini, untuk menyambung kembali setelah halaman dimuat ulang.
create function public.my_room() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', r.id, 'code', r.room_code, 'status', r.status)
  from public.match_players mp join public.match_rooms r on r.id = mp.room_id
  where mp.player_id = private.uid() and mp.left_at is null and r.status in ('lobby', 'playing') and r.updated_at > now() - interval '3 hours'
  order by mp.joined_at desc limit 1
$$;

create function public.rematch(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.uid(); r public.match_rooms;
begin
  select * into r from public.match_rooms where id = p_room for update;
  if not found then raise exception 'ROOM_UNKNOWN'; end if;
  if r.host_id <> v_uid then raise exception 'NOT_HOST'; end if;
  if r.status <> 'finished' then raise exception 'MATCH_NOT_FINISHED'; end if;
  delete from public.match_players where room_id = p_room and left_at is not null;
  update public.match_players set ready = false, score = 0, correct = 0, answered_index = -1 where room_id = p_room;
  update public.match_rooms set status = 'lobby', phase = 'lobby', question_index = -1, phase_started_at = null, phase_ends_at = null, updated_at = now() where id = p_room;
  perform private.touch(p_room, v_uid);
  perform private.poke(p_room);
end $$;
