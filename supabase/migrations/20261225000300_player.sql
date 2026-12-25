-- MATHVERSE 3/6: profil, avatar, toko, peringkat, dan akun.

-- Memeriksa konfigurasi avatar: setiap item harus dikenal, ada di slot yang benar, dan dimiliki pemain.
-- Hanya kolom yang dikenal yang disimpan.
create function private.clean_avatar(p_player uuid, p_avatar jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_out jsonb := '{}'::jsonb;
  v_slot text; v_key text; v_id text;
  v_hex constant text := '^#[0-9A-Fa-f]{6}$';
begin
  if jsonb_typeof(p_avatar) is distinct from 'object' then raise exception 'AVATAR_INVALID'; end if;
  if (p_avatar ->> 'build') not in ('standar', 'ramping', 'kekar', 'tinggi', 'mungil') or p_avatar ->> 'build' is null then raise exception 'AVATAR_INVALID'; end if;
  v_out := jsonb_build_object('build', p_avatar ->> 'build');

  foreach v_key in array array['skin', 'hairColor', 'eyeColor', 'topColor', 'bottomColor', 'shoesColor', 'hatColor', 'glassesColor', 'headColor', 'backColor'] loop
    if coalesce(p_avatar ->> v_key, '') !~ v_hex then raise exception 'AVATAR_INVALID'; end if;
    v_out := v_out || jsonb_build_object(v_key, p_avatar ->> v_key);
  end loop;
  if p_avatar ->> 'body' is not null and p_avatar ->> 'body' !~ v_hex then raise exception 'AVATAR_INVALID'; end if;
  v_out := v_out || jsonb_build_object('body', p_avatar ->> 'body');

  foreach v_slot in array array['hair', 'eyes', 'mouth', 'top', 'bottom', 'shoes', 'hat', 'glasses', 'head', 'back', 'aura', 'particle', 'trail'] loop
    v_id := p_avatar ->> v_slot;
    if v_id is null then
      if v_slot in ('hair', 'eyes', 'mouth', 'top', 'bottom', 'shoes') then raise exception 'AVATAR_INVALID'; end if;
    elsif not exists (
      select 1 from public.items i
      where i.id = v_id and i.slot = v_slot
        and ((i.price = 0 and i.level_required <= 1)
          or exists (select 1 from public.player_inventory pi where pi.player_id = p_player and pi.item_id = i.id))
    ) then
      raise exception 'ITEM_NOT_OWNED' using detail = v_id;
    end if;
    v_out := v_out || jsonb_build_object(v_slot, v_id);
  end loop;
  return v_out;
end $$;

create function public.get_player() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  return private.player_state(private.uid());
end $$;

create function public.create_profile(p_username text, p_grade integer, p_avatar jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.uid(); v_name text := private.clean_username(p_username);
begin
  if exists (select 1 from public.profiles where id = v_uid) then raise exception 'PROFILE_EXISTS'; end if;
  if p_grade is null or p_grade not in (7, 8, 9) then raise exception 'GRADE_INVALID'; end if;
  begin
    insert into public.profiles (id, username, grade, avatar) values (v_uid, v_name, p_grade, private.clean_avatar(v_uid, p_avatar));
  exception when unique_violation then
    if exists (select 1 from public.profiles where id = v_uid) then raise exception 'PROFILE_EXISTS'; end if;
    raise exception 'USERNAME_TAKEN';
  end;
  insert into public.player_stats (player_id) values (v_uid);
  return private.player_state(v_uid);
end $$;

create function public.update_profile(p_username text, p_grade integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.uid(); v_name text := private.clean_username(p_username);
begin
  if p_grade is null or p_grade not in (7, 8, 9) then raise exception 'GRADE_INVALID'; end if;
  begin
    update public.profiles set username = v_name, grade = p_grade, updated_at = now() where id = v_uid;
  exception when unique_violation then raise exception 'USERNAME_TAKEN';
  end;
  if not found then raise exception 'PROFILE_MISSING'; end if;
  return private.player_state(v_uid);
end $$;

create function public.save_avatar(p_avatar jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.uid();
begin
  update public.profiles set avatar = private.clean_avatar(v_uid, p_avatar), updated_at = now() where id = v_uid;
  if not found then raise exception 'PROFILE_MISSING'; end if;
  return private.player_state(v_uid);
end $$;

create function public.purchase_item(p_item text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.uid(); v_item public.items; v_coins integer; v_level integer; v_ach jsonb;
begin
  -- Baris profil dikunci lebih dulu, jadi dua pembelian bersamaan diproses bergantian.
  select coins, level into v_coins, v_level from public.profiles where id = v_uid for update;
  if not found then raise exception 'PROFILE_MISSING'; end if;
  select * into v_item from public.items where id = p_item and active;
  if not found then raise exception 'ITEM_UNKNOWN'; end if;
  if v_item.price = 0 then raise exception 'ITEM_NOT_FOR_SALE'; end if;
  if exists (select 1 from public.player_inventory where player_id = v_uid and item_id = p_item) then raise exception 'ITEM_OWNED'; end if;
  if v_level < v_item.level_required then raise exception 'LEVEL_TOO_LOW'; end if;
  if v_coins < v_item.price then raise exception 'NOT_ENOUGH_COINS'; end if;

  update public.profiles set coins = coins - v_item.price, updated_at = now() where id = v_uid;
  insert into public.player_inventory (player_id, item_id, price_paid) values (v_uid, p_item, v_item.price);
  v_ach := private.check_achievements(v_uid);
  return jsonb_build_object('player', private.player_state(v_uid), 'achievements', v_ach);
end $$;

create function public.get_leaderboard(p_kind text default 'xp', p_limit integer default 50) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := private.uid(); v_limit integer := least(100, greatest(1, coalesce(p_limit, 50)));
begin
  if p_kind not in ('level', 'xp', 'wins') then raise exception 'KIND_INVALID'; end if;
  return (
    with ranked as (
      select p.id, p.username, p.level, p.xp, p.avatar, s.wins, s.matches,
        rank() over (order by case p_kind when 'wins' then s.wins when 'level' then p.level else p.xp end desc, case when p_kind = 'level' then p.xp else 0 end desc) as rank,
        row_number() over (order by case p_kind when 'wins' then s.wins when 'level' then p.level else p.xp end desc, p.xp desc, p.created_at) as rn
      from public.profiles p join public.player_stats s on s.player_id = p.id
    )
    select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'username', r.username, 'level', r.level, 'xp', r.xp, 'wins', r.wins, 'matches', r.matches, 'avatar', r.avatar, 'rank', r.rank) order by r.rn), '[]'::jsonb)
    from ranked r where r.rn <= v_limit or r.id = v_uid
  );
end $$;

-- Menghapus akun beserta seluruh datanya. Nama pemain harus diketik ulang sebagai konfirmasi.
create function public.delete_account(p_username text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.uid();
begin
  if not exists (select 1 from public.profiles where id = v_uid and lower(username) = lower(btrim(p_username))) then raise exception 'CONFIRMATION_MISMATCH'; end if;
  delete from auth.users where id = v_uid;
end $$;
