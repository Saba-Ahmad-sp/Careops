-- ============================================
-- CAREOPS DATABASE SCHEMA
-- Run this in Supabase SQL Editor
-- ============================================

-- 1. WORKSPACES
create table public.workspaces (
  id uuid default gen_random_uuid() primary key,
  owner_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  slug text unique not null,
  address text,
  timezone text default 'UTC',
  contact_email text,
  is_active boolean default false,
  onboarding_step integer default 1,
  created_at timestamptz default now() not null
);

-- 2. PROFILES (extends auth.users)
create table public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  workspace_id uuid references public.workspaces(id) on delete set null,
  full_name text,
  role text default 'owner' check (role in ('owner', 'staff')),
  permissions jsonb default '{"inbox":true,"bookings":true,"forms":true,"inventory":false}'::jsonb,
  created_at timestamptz default now() not null
);

-- 3. CONTACTS
create table public.contacts (
  id uuid default gen_random_uuid() primary key,
  workspace_id uuid references public.workspaces(id) on delete cascade not null,
  name text not null,
  email text,
  phone text,
  source text default 'manual' check (source in ('contact_form', 'booking', 'manual')),
  created_at timestamptz default now() not null
);

-- 4. CONVERSATIONS
create table public.conversations (
  id uuid default gen_random_uuid() primary key,
  workspace_id uuid references public.workspaces(id) on delete cascade not null,
  contact_id uuid references public.contacts(id) on delete cascade not null,
  status text default 'open' check (status in ('open', 'closed')),
  automation_paused boolean default false,
  last_message_at timestamptz default now(),
  created_at timestamptz default now() not null
);

-- 5. MESSAGES
create table public.messages (
  id uuid default gen_random_uuid() primary key,
  conversation_id uuid references public.conversations(id) on delete cascade not null,
  sender_type text not null check (sender_type in ('contact', 'staff', 'system')),
  sender_id uuid,
  channel text default 'system' check (channel in ('email', 'sms', 'system')),
  content text not null,
  created_at timestamptz default now() not null
);

-- 6. BOOKING TYPES
create table public.booking_types (
  id uuid default gen_random_uuid() primary key,
  workspace_id uuid references public.workspaces(id) on delete cascade not null,
  name text not null,
  duration_minutes integer not null,
  location text,
  description text,
  is_active boolean default true,
  created_at timestamptz default now() not null
);

-- 7. AVAILABILITY
create table public.availability (
  id uuid default gen_random_uuid() primary key,
  workspace_id uuid references public.workspaces(id) on delete cascade not null,
  day_of_week integer not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null
);

-- 8. BOOKINGS
create table public.bookings (
  id uuid default gen_random_uuid() primary key,
  workspace_id uuid references public.workspaces(id) on delete cascade not null,
  contact_id uuid references public.contacts(id) on delete cascade not null,
  booking_type_id uuid references public.booking_types(id) on delete set null,
  date date not null,
  start_time time not null,
  end_time time not null,
  status text default 'confirmed' check (status in ('confirmed', 'completed', 'no_show', 'cancelled')),
  notes text,
  created_at timestamptz default now() not null
);

-- 9. FORM TEMPLATES
create table public.form_templates (
  id uuid default gen_random_uuid() primary key,
  workspace_id uuid references public.workspaces(id) on delete cascade not null,
  name text not null,
  type text default 'intake' check (type in ('contact', 'intake')),
  fields jsonb not null default '[]'::jsonb,
  linked_booking_type_id uuid references public.booking_types(id) on delete set null,
  created_at timestamptz default now() not null
);

-- 10. FORM SUBMISSIONS
create table public.form_submissions (
  id uuid default gen_random_uuid() primary key,
  template_id uuid references public.form_templates(id) on delete cascade not null,
  contact_id uuid references public.contacts(id) on delete cascade not null,
  booking_id uuid references public.bookings(id) on delete set null,
  token text unique default gen_random_uuid()::text,
  status text default 'pending' check (status in ('pending', 'completed', 'overdue')),
  data jsonb default '{}'::jsonb,
  due_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz default now() not null
);

-- 11. INVENTORY ITEMS
create table public.inventory_items (
  id uuid default gen_random_uuid() primary key,
  workspace_id uuid references public.workspaces(id) on delete cascade not null,
  name text not null,
  quantity integer default 0,
  low_threshold integer default 5,
  unit text default 'pcs',
  updated_at timestamptz default now() not null
);

-- 12. ALERTS
create table public.alerts (
  id uuid default gen_random_uuid() primary key,
  workspace_id uuid references public.workspaces(id) on delete cascade not null,
  type text not null check (type in ('missed_message', 'unconfirmed_booking', 'overdue_form', 'low_inventory')),
  title text not null,
  link text not null,
  is_read boolean default false,
  created_at timestamptz default now() not null,
  resolved_at timestamptz
);

-- ============================================
-- INDEXES
-- ============================================
create index idx_profiles_workspace on profiles(workspace_id);
create index idx_contacts_workspace on contacts(workspace_id);
create index idx_conversations_workspace on conversations(workspace_id);
create index idx_conversations_contact on conversations(contact_id);
create index idx_messages_conversation on messages(conversation_id);
create index idx_booking_types_workspace on booking_types(workspace_id);
create index idx_availability_workspace on availability(workspace_id);
create index idx_bookings_workspace on bookings(workspace_id);
create index idx_bookings_date on bookings(date);
create index idx_bookings_contact on bookings(contact_id);
create index idx_form_templates_workspace on form_templates(workspace_id);
create index idx_form_submissions_template on form_submissions(template_id);
create index idx_form_submissions_contact on form_submissions(contact_id);
create index idx_form_submissions_token on form_submissions(token);
create index idx_inventory_workspace on inventory_items(workspace_id);
create index idx_alerts_workspace on alerts(workspace_id);
create index idx_alerts_unread on alerts(workspace_id) where is_read = false;

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================
alter table public.workspaces enable row level security;
alter table public.profiles enable row level security;
alter table public.contacts enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.booking_types enable row level security;
alter table public.availability enable row level security;
alter table public.bookings enable row level security;
alter table public.form_templates enable row level security;
alter table public.form_submissions enable row level security;
alter table public.inventory_items enable row level security;
alter table public.alerts enable row level security;

-- Helper: get current user's workspace_id
create or replace function public.get_my_workspace_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select workspace_id from public.profiles where id = (select auth.uid())
$$;

-- WORKSPACES policies
create policy "Users can view own workspace"
  on public.workspaces for select to authenticated
  using (id = (select public.get_my_workspace_id()));

create policy "Owners can update own workspace"
  on public.workspaces for update to authenticated
  using (owner_id = (select auth.uid()));

create policy "Users can create workspace"
  on public.workspaces for insert to authenticated
  with check (owner_id = (select auth.uid()));

-- PROFILES policies
create policy "Users can view profiles in own workspace"
  on public.profiles for select to authenticated
  using (workspace_id = (select public.get_my_workspace_id()) or id = (select auth.uid()));

create policy "Users can update own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()));

create policy "Users can insert own profile"
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

-- CONTACTS policies
create policy "Users can view contacts in workspace"
  on public.contacts for select to authenticated
  using (workspace_id = (select public.get_my_workspace_id()));

create policy "Users can create contacts in workspace"
  on public.contacts for insert to authenticated
  with check (workspace_id = (select public.get_my_workspace_id()));

create policy "Users can update contacts in workspace"
  on public.contacts for update to authenticated
  using (workspace_id = (select public.get_my_workspace_id()));

-- Allow anonymous contact creation (for public forms/bookings)
create policy "Public can create contacts"
  on public.contacts for insert to anon
  with check (true);

-- CONVERSATIONS policies
create policy "Users can view conversations in workspace"
  on public.conversations for select to authenticated
  using (workspace_id = (select public.get_my_workspace_id()));

create policy "Users can create conversations"
  on public.conversations for insert to authenticated
  with check (workspace_id = (select public.get_my_workspace_id()));

create policy "Public can create conversations"
  on public.conversations for insert to anon
  with check (true);

create policy "Users can update conversations"
  on public.conversations for update to authenticated
  using (workspace_id = (select public.get_my_workspace_id()));

-- MESSAGES policies
create policy "Users can view messages in workspace conversations"
  on public.messages for select to authenticated
  using (
    conversation_id in (
      select id from public.conversations
      where workspace_id = (select public.get_my_workspace_id())
    )
  );

create policy "Users can send messages"
  on public.messages for insert to authenticated
  with check (
    conversation_id in (
      select id from public.conversations
      where workspace_id = (select public.get_my_workspace_id())
    )
  );

create policy "Public can send messages"
  on public.messages for insert to anon
  with check (true);

-- BOOKING TYPES policies
create policy "Users can view booking types"
  on public.booking_types for select to authenticated
  using (workspace_id = (select public.get_my_workspace_id()));

create policy "Public can view active booking types"
  on public.booking_types for select to anon
  using (is_active = true);

create policy "Owners can manage booking types"
  on public.booking_types for all to authenticated
  using (workspace_id = (select public.get_my_workspace_id()));

-- AVAILABILITY policies
create policy "Users can view availability"
  on public.availability for select to authenticated
  using (workspace_id = (select public.get_my_workspace_id()));

create policy "Public can view availability"
  on public.availability for select to anon
  using (true);

create policy "Owners can manage availability"
  on public.availability for all to authenticated
  using (workspace_id = (select public.get_my_workspace_id()));

-- BOOKINGS policies
create policy "Users can view bookings"
  on public.bookings for select to authenticated
  using (workspace_id = (select public.get_my_workspace_id()));

create policy "Users can manage bookings"
  on public.bookings for all to authenticated
  using (workspace_id = (select public.get_my_workspace_id()));

create policy "Public can create bookings"
  on public.bookings for insert to anon
  with check (true);

-- FORM TEMPLATES policies
create policy "Users can view form templates"
  on public.form_templates for select to authenticated
  using (workspace_id = (select public.get_my_workspace_id()));

create policy "Owners can manage form templates"
  on public.form_templates for all to authenticated
  using (workspace_id = (select public.get_my_workspace_id()));

create policy "Public can view form templates"
  on public.form_templates for select to anon
  using (true);

-- FORM SUBMISSIONS policies
create policy "Users can view form submissions"
  on public.form_submissions for select to authenticated
  using (
    template_id in (
      select id from public.form_templates
      where workspace_id = (select public.get_my_workspace_id())
    )
  );

create policy "Users can manage form submissions"
  on public.form_submissions for all to authenticated
  using (
    template_id in (
      select id from public.form_templates
      where workspace_id = (select public.get_my_workspace_id())
    )
  );

create policy "Public can submit forms"
  on public.form_submissions for update to anon
  using (true);

create policy "Public can view own submissions by token"
  on public.form_submissions for select to anon
  using (true);

-- INVENTORY policies
create policy "Users can view inventory"
  on public.inventory_items for select to authenticated
  using (workspace_id = (select public.get_my_workspace_id()));

create policy "Users can manage inventory"
  on public.inventory_items for all to authenticated
  using (workspace_id = (select public.get_my_workspace_id()));

-- ALERTS policies
create policy "Users can view alerts"
  on public.alerts for select to authenticated
  using (workspace_id = (select public.get_my_workspace_id()));

create policy "Users can manage alerts"
  on public.alerts for all to authenticated
  using (workspace_id = (select public.get_my_workspace_id()));

-- ============================================
-- TRIGGERS
-- ============================================

-- Auto-create profile on user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Auto-update updated_at for inventory
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger on_inventory_updated
  before update on public.inventory_items
  for each row execute function public.handle_updated_at();

-- ============================================
-- ENABLE REALTIME
-- ============================================
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.bookings;
alter publication supabase_realtime add table public.contacts;
alter publication supabase_realtime add table public.conversations;
alter publication supabase_realtime add table public.alerts;
alter publication supabase_realtime add table public.form_submissions;
