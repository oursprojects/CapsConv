-- CapsConv Database Schema
-- Run this in Supabase SQL Editor

-- Enable required extensions
create extension if not exists "uuid-ossp";

-- Create custom types (enums)
create type global_role as enum ('global_admin', 'privileged_user', 'basic_member');
create type task_status as enum ('todo', 'in_progress', 'done');
create type task_priority as enum ('low', 'medium', 'high');
create type budget_status as enum ('pending', 'approved', 'rejected');

-- Profiles table (extends Supabase auth.users)
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  username text unique not null,
  avatar_url text,
  global_role global_role default 'basic_member' not null,
  last_active_at timestamptz default now() not null,
  created_at timestamptz default now() not null
);

-- Groups table
create table groups (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  description text,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz default now() not null
);

-- Group members junction table
create table group_members (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  group_id uuid references groups(id) on delete cascade not null,
  custom_assignment text,
  joined_at timestamptz default now() not null,
  unique(user_id, group_id)
);

-- Messages table (for group chat)
create table messages (
  id uuid default uuid_generate_v4() primary key,
  group_id uuid references groups(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  content text not null,
  is_pinned boolean default false not null,
  created_at timestamptz default now() not null
);

-- Tasks table (Kanban board)
create table tasks (
  id uuid default uuid_generate_v4() primary key,
  group_id uuid references groups(id) on delete cascade not null,
  title text not null,
  description text,
  assigned_to uuid references profiles(id) on delete set null,
  status task_status default 'todo' not null,
  priority task_priority default 'medium' not null,
  due_date timestamptz,
  created_by uuid references profiles(id) on delete set null not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Budgets table
create table budgets (
  id uuid default uuid_generate_v4() primary key,
  group_id uuid references groups(id) on delete cascade not null,
  item_name text not null,
  description text,
  price numeric(10, 2) not null,
  status budget_status default 'pending' not null,
  external_link text, -- For "External Uploads" pattern (Google Drive links)
  created_by uuid references profiles(id) on delete set null not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Code snippets table
create table code_snippets (
  id uuid default uuid_generate_v4() primary key,
  group_id uuid references groups(id) on delete cascade not null,
  title text not null,
  language text not null,
  code_content text not null,
  created_by uuid references profiles(id) on delete set null not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Notifications table
create table notifications (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  content text not null,
  link text,
  is_read boolean default false not null,
  created_at timestamptz default now() not null
);

-- Indexes for performance
create index idx_messages_group_id on messages(group_id);
create index idx_messages_created_at on messages(created_at desc);
create index idx_tasks_group_id on tasks(group_id);
create index idx_tasks_status on tasks(status);
create index idx_tasks_assigned_to on tasks(assigned_to);
create index idx_budgets_group_id on budgets(group_id);
create index idx_code_snippets_group_id on code_snippets(group_id);
create index idx_notifications_user_id on notifications(user_id);
create index idx_notifications_is_read on notifications(is_read);
create index idx_profiles_last_active on profiles(last_active_at);

-- Enable Row Level Security
alter table profiles enable row level security;
alter table groups enable row level security;
alter table group_members enable row level security;
alter table messages enable row level security;
alter table tasks enable row level security;
alter table budgets enable row level security;
alter table code_snippets enable row level security;
alter table notifications enable row level security;

-- RLS Policies

-- Profiles: Users can read all profiles, update only their own
create policy "Public profiles are viewable by everyone"
  on profiles for select
  using (true);

create policy "Users can update own profile"
  on profiles for update
  using (auth.uid() = id);

-- Groups: Members can view their groups
create policy "Group members can view their groups"
  on groups for select
  using (
    exists (
      select 1 from group_members
      where group_members.group_id = groups.id
      and group_members.user_id = auth.uid()
    )
  );

create policy "Privileged users and admins can create groups"
  on groups for insert
  with check (
    exists (
      select 1 from profiles
      where profiles.id = auth.uid()
      and profiles.global_role in ('global_admin', 'privileged_user')
    )
  );

-- Group members: Users can see their own memberships
create policy "Users can view own memberships"
  on group_members for select
  using (user_id = auth.uid());

-- Group members: Privileged users and admins can view all memberships in groups they belong to
create policy "Privileged can view all group members"
  on group_members for select
  using (
    exists (
      select 1 from profiles
      where profiles.id = auth.uid()
      and profiles.global_role in ('global_admin', 'privileged_user')
    )
  );

-- Group members: Privileged users and admins can add members
create policy "Privileged users can add group members"
  on group_members for insert
  with check (
    exists (
      select 1 from profiles
      where profiles.id = auth.uid()
      and profiles.global_role in ('global_admin', 'privileged_user')
    )
  );

-- Group members: Privileged users and admins can remove members
create policy "Privileged users can delete group members"
  on group_members for delete
  using (
    exists (
      select 1 from profiles
      where profiles.id = auth.uid()
      and profiles.global_role in ('global_admin', 'privileged_user')
    )
  );

-- Messages: Group members can view/insert messages
create policy "Group members can view messages"
  on messages for select
  using (
    exists (
      select 1 from group_members
      where group_members.group_id = messages.group_id
      and group_members.user_id = auth.uid()
    )
  );

create policy "Group members can insert messages"
  on messages for insert
  with check (
    exists (
      select 1 from group_members
      where group_members.group_id = messages.group_id
      and group_members.user_id = auth.uid()
    )
    and auth.uid() = user_id
  );

-- Admins can pin/unpin messages
create policy "Admins can update messages"
  on messages for update
  using (
    exists (
      select 1 from profiles
      where profiles.id = auth.uid()
      and profiles.global_role = 'global_admin'
    )
  );

-- Tasks: Group members can view tasks
create policy "Group members can view tasks"
  on tasks for select
  using (
    exists (
      select 1 from group_members
      where group_members.group_id = tasks.group_id
      and group_members.user_id = auth.uid()
    )
  );

create policy "Privileged users and admins can manage tasks"
  on tasks for all
  using (
    exists (
      select 1 from profiles
      where profiles.id = auth.uid()
      and profiles.global_role in ('global_admin', 'privileged_user')
    )
  );

-- Budgets: Group members can view, privileged can manage
create policy "Group members can view budgets"
  on budgets for select
  using (
    exists (
      select 1 from group_members
      where group_members.group_id = budgets.group_id
      and group_members.user_id = auth.uid()
    )
  );

create policy "Privileged users and admins can manage budgets"
  on budgets for all
  using (
    exists (
      select 1 from profiles
      where profiles.id = auth.uid()
      and profiles.global_role in ('global_admin', 'privileged_user')
    )
  );

-- Code snippets: Group members can view, privileged can manage
create policy "Group members can view code snippets"
  on code_snippets for select
  using (
    exists (
      select 1 from group_members
      where group_members.group_id = code_snippets.group_id
      and group_members.user_id = auth.uid()
    )
  );

create policy "Privileged users and admins can manage code snippets"
  on code_snippets for all
  using (
    exists (
      select 1 from profiles
      where profiles.id = auth.uid()
      and profiles.global_role in ('global_admin', 'privileged_user')
    )
  );

-- Notifications: Users can only see their own
create policy "Users can view own notifications"
  on notifications for select
  using (auth.uid() = user_id);

create policy "Users can update own notifications"
  on notifications for update
  using (auth.uid() = user_id);

-- Function to create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username)
  values (new.id, new.raw_user_meta_data->>'username');
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to call function on new user signup
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Function to update last_active_at
create or replace function public.update_last_active()
returns trigger as $$
begin
  update profiles
  set last_active_at = now()
  where id = auth.uid();
  return new;
end;
$$ language plpgsql security definer;

-- Enable Realtime for specific tables (Chat, Tasks, Notifications)
alter publication supabase_realtime add table messages;
alter publication supabase_realtime add table tasks;
alter publication supabase_realtime add table notifications;
