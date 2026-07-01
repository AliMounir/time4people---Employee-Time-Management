create type public.app_role as enum ('employee', 'manager', 'admin');
create type public.timesheet_status as enum ('draft', 'submitted', 'approved', 'rejected');
create type public.leave_status as enum ('pending', 'approved', 'rejected', 'cancelled');
create type public.leave_duration as enum ('full', 'half');
create type public.period_type as enum ('week', 'month');

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  country text not null default 'Germany',
  timezone text not null default 'Europe/Berlin',
  work_week text[] not null default array['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  default_annual_leave numeric(5, 2) not null default 28,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  avatar_initials text,
  created_at timestamptz not null default now()
);

create table public.departments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique(company_id, name)
);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  department_id uuid not null references public.departments(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique(company_id, name)
);

create table public.employees (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  department_id uuid references public.departments(id) on delete set null,
  team_id uuid references public.teams(id) on delete set null,
  role public.app_role not null default 'employee',
  title text not null,
  location text,
  start_date date not null,
  weekly_hours numeric(5, 2) not null default 40,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(company_id, profile_id)
);

create table public.employee_manager_links (
  employee_id uuid primary key references public.employees(id) on delete cascade,
  manager_id uuid references public.employees(id) on delete set null,
  created_at timestamptz not null default now(),
  check (employee_id <> manager_id)
);

create table public.time_entries (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  employee_id uuid not null references public.employees(id) on delete cascade,
  work_date date not null,
  start_time time not null,
  end_time time not null,
  break_minutes integer not null default 0 check (break_minutes >= 0),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(employee_id, work_date)
);

create table public.timesheet_periods (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  employee_id uuid not null references public.employees(id) on delete cascade,
  period_type public.period_type not null,
  start_date date not null,
  end_date date not null,
  status public.timesheet_status not null default 'draft',
  submitted_at timestamptz,
  approved_at timestamptz,
  approver_id uuid references public.employees(id) on delete set null,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(employee_id, period_type, start_date, end_date),
  check (start_date <= end_date)
);

create table public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  employee_id uuid not null references public.employees(id) on delete cascade,
  manager_id uuid references public.employees(id) on delete set null,
  leave_type text not null default 'Vacation',
  start_date date not null,
  end_date date not null,
  duration public.leave_duration not null default 'full',
  days numeric(5, 2) not null check (days > 0),
  status public.leave_status not null default 'pending',
  note text not null default '',
  requested_at timestamptz not null default now(),
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (start_date <= end_date)
);

create table public.leave_balances (
  employee_id uuid not null references public.employees(id) on delete cascade,
  year integer not null,
  annual_allowance numeric(5, 2) not null,
  approved_days numeric(5, 2) not null default 0,
  pending_days numeric(5, 2) not null default 0,
  updated_at timestamptz not null default now(),
  primary key (employee_id, year)
);

create table public.approval_policies (
  company_id uuid primary key references public.companies(id) on delete cascade,
  leave_requests boolean not null default true,
  weekly_timesheets boolean not null default true,
  monthly_timesheets boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.approval_events (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  actor_employee_id uuid not null references public.employees(id) on delete cascade,
  target_kind text not null check (target_kind in ('leave_request', 'timesheet_period')),
  target_id uuid not null,
  from_status text,
  to_status text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create table public.company_holidays (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  holiday_date date not null,
  created_at timestamptz not null default now(),
  unique(company_id, holiday_date, name)
);

create index employees_company_role_idx on public.employees(company_id, role);
create index employees_company_department_idx on public.employees(company_id, department_id);
create index time_entries_employee_date_idx on public.time_entries(employee_id, work_date);
create index timesheet_periods_company_status_idx on public.timesheet_periods(company_id, status);
create index leave_requests_company_status_idx on public.leave_requests(company_id, status);
create index leave_requests_employee_dates_idx on public.leave_requests(employee_id, start_date, end_date);
create index company_holidays_company_date_idx on public.company_holidays(company_id, holiday_date);
