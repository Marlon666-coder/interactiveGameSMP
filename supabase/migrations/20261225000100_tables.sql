-- MATHVERSE 1/6: tabel.
-- Semua perubahan data pemain dilakukan lewat fungsi RPC di berkas berikutnya.
-- RLS menyala sejak tabel dibuat; aturan bacanya diatur di 20261225000600_security.sql.

create table public.topics (
  id text primary key,
  grade smallint not null check (grade in (7, 8, 9)),
  name text not null,
  about text not null default '',
  position smallint not null default 0
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  grade smallint not null default 7 check (grade in (7, 8, 9)),
  avatar jsonb not null,
  level integer not null default 1 check (level between 1 and 100),
  xp integer not null default 0 check (xp >= 0),
  coins integer not null default 0 check (coins >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_format check (username ~ '^[A-Za-z][A-Za-z0-9_]{2,15}$')
);
create unique index profiles_username_key on public.profiles (lower(username));
create index profiles_xp_idx on public.profiles (xp desc, created_at);

create table public.player_stats (
  player_id uuid primary key references public.profiles (id) on delete cascade,
  answered integer not null default 0,
  correct integer not null default 0,
  challenges integer not null default 0,
  matches integer not null default 0,
  wins integer not null default 0,
  streak integer not null default 0,
  best_streak integer not null default 0,
  -- Jawaban benar yang dikirim dalam sepertiga batas waktu.
  fast integer not null default 0,
  chests integer not null default 0
);
create index player_stats_wins_idx on public.player_stats (wins desc);

create table public.items (
  id text primary key,
  name text not null,
  category text not null check (category in ('hair', 'face', 'clothing', 'hats', 'accessories', 'effects')),
  slot text not null check (slot in ('hair', 'eyes', 'mouth', 'top', 'bottom', 'shoes', 'hat', 'glasses', 'head', 'back', 'aura', 'particle', 'trail')),
  rarity text not null check (rarity in ('common', 'uncommon', 'rare', 'epic', 'legendary')),
  price integer not null check (price >= 0),
  level_required smallint not null default 1,
  about text not null default '',
  asset jsonb not null default '{}'::jsonb,
  position smallint not null default 0,
  active boolean not null default true
);

create table public.player_inventory (
  id bigint generated always as identity primary key,
  player_id uuid not null references public.profiles (id) on delete cascade,
  item_id text not null references public.items (id) on delete cascade,
  source text not null default 'purchase' check (source in ('purchase', 'level')),
  price_paid integer not null default 0,
  purchased_at timestamptz not null default now(),
  unique (player_id, item_id)
);

create table public.math_questions (
  id text primary key,
  grade smallint not null check (grade in (7, 8, 9)),
  topic text not null references public.topics (id) on delete cascade,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  type text not null check (type in ('mc', 'tf', 'fill', 'numeric', 'story', 'match', 'speed')),
  -- Cara menjawab: choice, boolean, number, text, atau match.
  kind text not null check (kind in ('choice', 'boolean', 'number', 'text', 'match')),
  -- Bentuk soal. Satu sesi menghindari dua soal dengan bentuk yang sama.
  template text not null,
  question text not null,
  options jsonb,
  figure jsonb,
  unit text,
  hint text,
  time_limit smallint not null check (time_limit between 5 and 600),
  correct_answer jsonb not null,
  explanation jsonb not null,
  active boolean not null default true
);
create index math_questions_pick_idx on public.math_questions (topic, difficulty) where active;
create index math_questions_grade_idx on public.math_questions (grade, difficulty, type) where active;

create table public.treasure_spots (
  id smallint primary key,
  x smallint not null,
  y smallint not null,
  clue_x text not null,
  clue_y text not null,
  unique (x, y)
);

create table public.challenge_sessions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles (id) on delete cascade,
  mode text not null check (mode in ('practice', 'speed', 'treasure')),
  grade smallint not null check (grade in (7, 8, 9)),
  topic text references public.topics (id) on delete cascade,
  adaptive boolean not null default false,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  total smallint not null check (total between 1 and 20),
  extra smallint not null default 0,
  position smallint not null default 0,
  correct smallint not null default 0,
  streak smallint not null default 0,
  question_id text references public.math_questions (id) on delete cascade,
  issued_at timestamptz,
  spot_id smallint references public.treasure_spots (id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'finished')),
  result jsonb,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index challenge_sessions_player_idx on public.challenge_sessions (player_id, created_at desc);

create table public.player_progress (
  id bigint generated always as identity primary key,
  player_id uuid not null references public.profiles (id) on delete cascade,
  session_id uuid references public.challenge_sessions (id) on delete cascade,
  question_id text not null references public.math_questions (id) on delete cascade,
  is_correct boolean not null,
  is_fast boolean not null default false,
  score integer not null default 0,
  elapsed_ms integer,
  completed_at timestamptz not null default now(),
  unique (session_id, question_id)
);
create index player_progress_history_idx on public.player_progress (player_id, question_id, completed_at desc);

create table public.player_topic_stats (
  player_id uuid not null references public.profiles (id) on delete cascade,
  topic text not null references public.topics (id) on delete cascade,
  answered integer not null default 0,
  correct integer not null default 0,
  -- 0-100, menentukan kesulitan awal mode adaptif.
  skill smallint not null default 30 check (skill between 0 and 100),
  primary key (player_id, topic)
);

create table public.achievements (
  id text primary key,
  name text not null,
  description text not null,
  reward integer not null default 0 check (reward >= 0),
  position smallint not null default 0
);

create table public.player_achievements (
  id bigint generated always as identity primary key,
  player_id uuid not null references public.profiles (id) on delete cascade,
  achievement_id text not null references public.achievements (id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  unique (player_id, achievement_id)
);

create table public.daily_progress (
  player_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  answered integer not null default 0,
  correct integer not null default 0,
  wins integer not null default 0,
  topics text[] not null default '{}',
  claimed text[] not null default '{}',
  primary key (player_id, day)
);

create table public.treasure_claims (
  player_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  spot_id smallint not null references public.treasure_spots (id) on delete cascade,
  claimed_at timestamptz not null default now(),
  primary key (player_id, day, spot_id)
);

-- Buku besar hadiah. Kunci unik (player_id, source, ref) membuat hadiah yang sama tidak bisa cair dua kali.
create table public.reward_ledger (
  id bigint generated always as identity primary key,
  player_id uuid not null references public.profiles (id) on delete cascade,
  source text not null check (source in ('challenge', 'treasure', 'daily', 'achievement', 'level', 'match')),
  ref text not null,
  xp integer not null default 0 check (xp >= 0),
  coins integer not null default 0 check (coins >= 0),
  created_at timestamptz not null default now(),
  unique (player_id, source, ref)
);

create table public.match_rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique check (room_code ~ '^[A-Z2-9]{6}$'),
  host_id uuid references public.profiles (id) on delete set null,
  status text not null default 'lobby' check (status in ('lobby', 'playing', 'finished', 'closed')),
  phase text not null default 'lobby' check (phase in ('lobby', 'countdown', 'question', 'reveal', 'finished')),
  -- null berarti soal campuran kelas 7-9.
  grade smallint check (grade in (7, 8, 9)),
  max_players smallint not null default 8 check (max_players between 2 and 8),
  -- Pertandingan ke berapa di room ini (naik setiap tanding ulang).
  round smallint not null default 0,
  question_index smallint not null default -1,
  phase_started_at timestamptz,
  phase_ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.match_players (
  room_id uuid not null references public.match_rooms (id) on delete cascade,
  player_id uuid not null references public.profiles (id) on delete cascade,
  ready boolean not null default false,
  score integer not null default 0,
  correct smallint not null default 0,
  -- Indeks soal terakhir yang sudah dijawab, untuk hitungan "sudah menjawab".
  answered_index smallint not null default -1,
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  primary key (room_id, player_id)
);
create index match_players_active_idx on public.match_players (player_id) where left_at is null;

create table public.match_questions (
  room_id uuid not null references public.match_rooms (id) on delete cascade,
  round smallint not null,
  idx smallint not null,
  question_id text not null references public.math_questions (id) on delete cascade,
  primary key (room_id, round, idx)
);

create table public.match_answers (
  room_id uuid not null references public.match_rooms (id) on delete cascade,
  round smallint not null,
  idx smallint not null,
  player_id uuid not null references public.profiles (id) on delete cascade,
  answer jsonb,
  is_correct boolean not null,
  points integer not null default 0,
  elapsed_ms integer not null,
  answered_at timestamptz not null default now(),
  primary key (room_id, round, idx, player_id)
);

create table public.match_results (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.match_rooms (id) on delete cascade,
  round smallint not null,
  player_id uuid not null references public.profiles (id) on delete cascade,
  score integer not null,
  correct_answers smallint not null,
  rank smallint not null,
  xp integer not null default 0,
  coins integer not null default 0,
  created_at timestamptz not null default now(),
  unique (room_id, round, player_id)
);
create index match_results_player_idx on public.match_results (player_id, created_at desc);

-- Tanpa aturan (policy), RLS menutup tabel sepenuhnya. Jadi tidak ada yang sempat terbuka sebelum berkas 6/6 dijalankan.
alter table public.topics enable row level security;
alter table public.profiles enable row level security;
alter table public.player_stats enable row level security;
alter table public.items enable row level security;
alter table public.player_inventory enable row level security;
alter table public.math_questions enable row level security;
alter table public.treasure_spots enable row level security;
alter table public.challenge_sessions enable row level security;
alter table public.player_progress enable row level security;
alter table public.player_topic_stats enable row level security;
alter table public.achievements enable row level security;
alter table public.player_achievements enable row level security;
alter table public.daily_progress enable row level security;
alter table public.treasure_claims enable row level security;
alter table public.reward_ledger enable row level security;
alter table public.match_rooms enable row level security;
alter table public.match_players enable row level security;
alter table public.match_questions enable row level security;
alter table public.match_answers enable row level security;
alter table public.match_results enable row level security;
