import { createClient } from "@supabase/supabase-js";

/*
 * ─── SUPABASE SETUP ───────────────────────────────────────────────────────────
 * 1. Go to https://supabase.com and create a free project.
 * 2. Copy your Project URL and anon public key into .env:
 *      VITE_SUPABASE_URL=https://xxxx.supabase.co
 *      VITE_SUPABASE_ANON_KEY=your-anon-key
 * 3. Run the SQL below in Supabase → SQL Editor → New Query.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * -- PROFILES
 * create table public.profiles (
 *   id uuid references auth.users(id) on delete cascade primary key,
 *   email text,
 *   name text,
 *   role text not null default 'student',   -- 'student' | 'professor'
 *   college text,
 *   created_at timestamptz default now()
 * );
 * alter table public.profiles enable row level security;
 * create policy "Users manage own profile" on public.profiles
 *   for all using (auth.uid() = id) with check (auth.uid() = id);
 * create policy "Professors read all profiles" on public.profiles
 *   for select using (
 *     exists (select 1 from public.profiles where id = auth.uid() and role = 'professor')
 *   );
 *
 * -- Auto-create profile on signup
 * create or replace function public.handle_new_user()
 * returns trigger language plpgsql security definer as $$
 * begin
 *   insert into public.profiles (id, email)
 *   values (new.id, new.email)
 *   on conflict (id) do nothing;
 *   return new;
 * end;
 * $$;
 * create trigger on_auth_user_created
 *   after insert on auth.users
 *   for each row execute procedure public.handle_new_user();
 *
 * -- ROADMAP PROGRESS
 * create table public.roadmap_progress (
 *   id uuid primary key default gen_random_uuid(),
 *   user_id uuid references auth.users(id) on delete cascade not null,
 *   roadmap_id text not null,
 *   completed_phases integer[] default '{}',
 *   streak integer default 0,
 *   last_active_date text,
 *   updated_at timestamptz default now(),
 *   unique(user_id, roadmap_id)
 * );
 * alter table public.roadmap_progress enable row level security;
 * create policy "Users manage own progress" on public.roadmap_progress
 *   for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
 * create policy "Professors read all progress" on public.roadmap_progress
 *   for select using (
 *     exists (select 1 from public.profiles where id = auth.uid() and role = 'professor')
 *   );
 *
 * -- ANALYTICS EVENTS
 * create table public.analytics_events (
 *   id uuid primary key default gen_random_uuid(),
 *   user_id uuid references auth.users(id) on delete cascade not null,
 *   event_type text not null,
 *   roadmap_id text,
 *   skill_id text,
 *   skill_name text,
 *   phase_index integer,
 *   phase_title text,
 *   metadata jsonb,
 *   created_at timestamptz default now()
 * );
 * alter table public.analytics_events enable row level security;
 * create policy "Users insert own events" on public.analytics_events
 *   for insert with check (auth.uid() = user_id);
 * create policy "Users read own events" on public.analytics_events
 *   for select using (auth.uid() = user_id);
 * create policy "Professors read all events" on public.analytics_events
 *   for select using (
 *     exists (select 1 from public.profiles where id = auth.uid() and role = 'professor')
 *   );
 */

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase =
  supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

export const isSupabaseReady = () => !!supabase;

export async function getCurrentUserId() {
  if (!supabase) return null;
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.user?.id ?? null;
  } catch {
    return null;
  }
}
