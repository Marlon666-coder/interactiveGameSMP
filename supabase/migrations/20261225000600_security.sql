-- MATHVERSE 6/6: hak akses, Row Level Security, dan izin channel Realtime.
--
-- Prinsipnya: pemain boleh MEMBACA datanya sendiri, dan tidak boleh MENULIS langsung ke tabel mana pun.
-- Saldo, level, inventori, dan hasil pertandingan hanya berubah lewat fungsi RPC di atas.

-- Tabel --------------------------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['topics', 'profiles', 'player_stats', 'items', 'player_inventory', 'math_questions', 'treasure_spots', 'challenge_sessions',
    'player_progress', 'player_topic_stats', 'achievements', 'player_achievements', 'daily_progress', 'treasure_claims', 'reward_ledger',
    'match_rooms', 'match_players', 'match_questions', 'match_answers', 'match_results']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
  end loop;
end $$;
alter table private.match_heartbeats enable row level security;
alter table private.blocked_words enable row level security;

-- Katalog yang boleh dibaca semua pengunjung.
grant select on public.topics, public.items, public.achievements to anon, authenticated;
create policy "katalog materi terbuka" on public.topics for select to anon, authenticated using (true);
create policy "katalog item terbuka" on public.items for select to anon, authenticated using (active);
create policy "daftar pencapaian terbuka" on public.achievements for select to anon, authenticated using (true);

-- Data milik sendiri: hanya baca.
grant select on public.profiles, public.player_stats, public.player_inventory, public.player_progress, public.player_topic_stats,
  public.player_achievements, public.daily_progress, public.treasure_claims, public.reward_ledger, public.match_results, public.match_rooms, public.match_players to authenticated;
create policy "profil sendiri" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "statistik sendiri" on public.player_stats for select to authenticated using (player_id = (select auth.uid()));
create policy "inventori sendiri" on public.player_inventory for select to authenticated using (player_id = (select auth.uid()));
create policy "riwayat jawaban sendiri" on public.player_progress for select to authenticated using (player_id = (select auth.uid()));
create policy "kemampuan materi sendiri" on public.player_topic_stats for select to authenticated using (player_id = (select auth.uid()));
create policy "pencapaian sendiri" on public.player_achievements for select to authenticated using (player_id = (select auth.uid()));
create policy "misi harian sendiri" on public.daily_progress for select to authenticated using (player_id = (select auth.uid()));
create policy "harta sendiri" on public.treasure_claims for select to authenticated using (player_id = (select auth.uid()));
create policy "buku hadiah sendiri" on public.reward_ledger for select to authenticated using (player_id = (select auth.uid()));
create policy "hasil tanding sendiri" on public.match_results for select to authenticated using (player_id = (select auth.uid()));
create policy "room yang diikuti" on public.match_rooms for select to authenticated using (private.is_room_member(id));
create policy "anggota room yang diikuti" on public.match_players for select to authenticated using (private.is_room_member(room_id));
-- math_questions, treasure_spots, challenge_sessions, match_questions, dan match_answers sengaja tanpa policy:
-- isinya kunci jawaban atau petunjuk yang belum boleh dilihat pemain.

-- Fungsi -------------------------------------------------------------------------------------------
revoke all on schema private from public;
grant usage on schema private to authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_room_member(uuid) to authenticated;

do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('get_player', 'create_profile', 'update_profile', 'save_avatar', 'purchase_item', 'get_leaderboard', 'delete_account',
      'start_challenge', 'next_question', 'submit_answer', 'complete_challenge', 'claim_daily', 'get_treasures', 'dig_treasure',
      'create_room', 'join_room', 'leave_room', 'set_ready', 'kick_player', 'start_match', 'submit_match_answer', 'room_state', 'my_room', 'rematch')
  loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

-- Channel Realtime -----------------------------------------------------------------------------------
-- world:<kode> boleh diikuti semua pemain yang punya profil; room:<uuid> hanya anggota room itu.
create function private.can_use_topic(p_topic text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then return false; end if;
  if p_topic ~ '^world:[a-z0-9-]{1,24}$' then return exists (select 1 from public.profiles where id = auth.uid()); end if;
  if p_topic ~ '^room:[0-9a-f-]{36}$' then return private.is_room_member(substr(p_topic, 6)::uuid); end if;
  return false;
end $$;
revoke execute on function private.can_use_topic(text) from public, anon;
grant execute on function private.can_use_topic(text) to authenticated;

create policy "mathverse baca channel" on realtime.messages for select to authenticated
  using (extension in ('broadcast', 'presence') and private.can_use_topic((select realtime.topic())));
create policy "mathverse kirim channel" on realtime.messages for insert to authenticated
  with check (extension in ('broadcast', 'presence') and private.can_use_topic((select realtime.topic())));
