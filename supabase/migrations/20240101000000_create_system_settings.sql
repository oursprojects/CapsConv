-- Create system_settings table
create table if not exists public.system_settings (
    id int primary key generated always as identity,
    signup_enabled boolean default true,
    maintenance_mode boolean default false,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_by uuid references auth.users(id)
);

-- Insert default row if not exists
insert into public.system_settings (signup_enabled, maintenance_mode)
select true, false
where not exists (select 1 from public.system_settings);

-- Enable RLS
alter table public.system_settings enable row level security;

-- Policy: everyone can read settings (needed for middleware/signup checks)
create policy "Everyone can read system settings"
    on public.system_settings
    for select
    using (true);

-- Policy: only admins can update settings
-- Note: This assumes you have a way to check for admin role in policies. 
-- Since we are using a separate profiles table for roles, we might need a function or simple check.
-- For now, we'll assume the user calling update has the right permissions via app logic or a more complex policy if needed.
-- A simple policy relying on the app to enforce admin rights before calling update might be sufficient IF the user is authenticated.
-- OR a more robust policy:
create policy "Admins can update system settings"
    on public.system_settings
    for update
    using (
        exists (
            select 1 from public.profiles
            where profiles.id = auth.uid()
            and profiles.global_role = 'global_admin'
        )
    );
