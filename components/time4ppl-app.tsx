"use client";

import {
  addDays,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek
} from "date-fns";
import {
  Building2,
  CalendarCheck,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileCheck2,
  LayoutDashboard,
  ListChecks,
  Network,
  Plane,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
  X
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type {
  ApprovalPolicy,
  Company,
  CompanyHoliday,
  Department,
  Employee,
  LeaveBalance,
  LeaveDuration,
  LeaveRequest,
  LeaveStatus,
  Role,
  Team,
  TimeEntry,
  TimesheetPeriod,
  TimesheetStatus
} from "@/lib/types";
import { businessDaysBetween, cn, formatDate, getEntriesTotal, getEntryHours, initials } from "@/lib/utils";

type View = "dashboard" | "timesheets" | "calendar" | "leave" | "people" | "approvals" | "settings";
type TimesheetMode = "week" | "month";

type AppData = {
  company: Company | null;
  employees: Employee[];
  departments: Department[];
  teams: Team[];
  timeEntries: TimeEntry[];
  timesheetPeriods: TimesheetPeriod[];
  leaveRequests: LeaveRequest[];
  leaveBalances: LeaveBalance[];
  companyHolidays: CompanyHoliday[];
  policy: ApprovalPolicy;
};

const storageKey = "time4ppl-local-organization-v2";
const defaultPolicy: ApprovalPolicy = {
  leaveRequests: true,
  weeklyTimesheets: true,
  monthlyTimesheets: true
};

const emptyData: AppData = {
  company: null,
  employees: [],
  departments: [],
  teams: [],
  timeEntries: [],
  timesheetPeriods: [],
  leaveRequests: [],
  leaveBalances: [],
  companyHolidays: [],
  policy: defaultPolicy
};

const navItems: Array<{ id: View; label: string; icon: React.ElementType }> = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "timesheets", label: "Timesheets", icon: Clock3 },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "leave", label: "Leave", icon: Plane },
  { id: "people", label: "People", icon: Users },
  { id: "approvals", label: "Approvals", icon: ListChecks },
  { id: "settings", label: "Settings", icon: Settings }
];

const statusStyles: Record<TimesheetStatus | LeaveStatus, string> = {
  draft: "bg-slate-100 text-slate-700 ring-slate-200",
  submitted: "bg-sky-100 text-sky-800 ring-sky-200",
  approved: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  rejected: "bg-rose-100 text-rose-800 ring-rose-200",
  pending: "bg-amber-100 text-amber-800 ring-amber-200",
  cancelled: "bg-slate-100 text-slate-600 ring-slate-200"
};

const roleStyles: Record<Role, string> = {
  employee: "bg-white text-slate-700 ring-slate-200",
  manager: "bg-skywash text-sky-800 ring-sky-200",
  admin: "bg-emerald-50 text-pine ring-emerald-200"
};

export function Time4PplApp() {
  const [hydrated, setHydrated] = useState(false);
  const [data, setData] = useState<AppData>(emptyData);
  const [activeView, setActiveView] = useState<View>("dashboard");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [timesheetMode, setTimesheetMode] = useState<TimesheetMode>("week");
  const [peopleQuery, setPeopleQuery] = useState("");
  const [leaveForm, setLeaveForm] = useState({
    type: "Vacation" as LeaveRequest["type"],
    startDate: format(addDays(new Date(), 7), "yyyy-MM-dd"),
    endDate: format(addDays(new Date(), 8), "yyyy-MM-dd"),
    duration: "full" as LeaveDuration,
    note: ""
  });

  useEffect(() => {
    const stored = window.localStorage.getItem(storageKey);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as AppData;
        setData({ ...emptyData, ...parsed, policy: { ...defaultPolicy, ...parsed.policy } });
        setSelectedEmployeeId(parsed.employees[0]?.id ?? "");
      } catch {
        setData(emptyData);
      }
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      window.localStorage.setItem(storageKey, JSON.stringify(data));
    }
  }, [data, hydrated]);

  useEffect(() => {
    if (!selectedEmployeeId || !data.employees.some((employee) => employee.id === selectedEmployeeId)) {
      setSelectedEmployeeId(data.employees[0]?.id ?? "");
    }
  }, [data.employees, selectedEmployeeId]);

  const today = format(new Date(), "yyyy-MM-dd");
  const weekStart = format(startOfWeek(parseISO(today), { weekStartsOn: 1 }), "yyyy-MM-dd");
  const weekEnd = format(endOfWeek(parseISO(today), { weekStartsOn: 1 }), "yyyy-MM-dd");
  const monthStart = format(startOfMonth(parseISO(today)), "yyyy-MM-dd");
  const monthEnd = format(endOfMonth(parseISO(today)), "yyyy-MM-dd");
  const currentEmployee = data.employees.find((employee) => employee.id === selectedEmployeeId) ?? data.employees[0];

  const weekDays = useMemo(
    () => eachDayOfInterval({ start: parseISO(weekStart), end: parseISO(weekEnd) }),
    [weekEnd, weekStart]
  );

  const employeeEntries = currentEmployee ? data.timeEntries.filter((entry) => entry.employeeId === currentEmployee.id) : [];
  const currentWeekEntries = currentEmployee
    ? weekDays.map((date) => {
        const formattedDate = format(date, "yyyy-MM-dd");
        return (
          employeeEntries.find((entry) => entry.date === formattedDate) ?? {
            id: `draft-${currentEmployee.id}-${formattedDate}`,
            employeeId: currentEmployee.id,
            date: formattedDate,
            startTime: "09:00",
            endTime: "17:00",
            breakMinutes: 30,
            notes: ""
          }
        );
      })
    : [];
  const weekTotal = getEntriesTotal(currentWeekEntries);
  const monthTotal = getEntriesTotal(employeeEntries.filter((entry) => entry.date >= monthStart && entry.date <= monthEnd));
  const currentBalance = currentEmployee ? data.leaveBalances.find((balance) => balance.employeeId === currentEmployee.id) : undefined;
  const pendingLeaveApprovals = data.leaveRequests.filter((request) => request.status === "pending");
  const pendingTimesheets = data.timesheetPeriods.filter((period) => period.status === "submitted");
  const availableToday =
    data.employees.length -
    data.leaveRequests.filter((request) => request.status === "approved" && today >= request.startDate && today <= request.endDate).length;

  function createOrganization(company: Company, admin: Employee, adminBalance: LeaveBalance) {
    setData({
      ...emptyData,
      company,
      employees: [admin],
      leaveBalances: [adminBalance],
      policy: defaultPolicy
    });
    setSelectedEmployeeId(admin.id);
    setActiveView("settings");
  }

  function updateCompany(company: Company) {
    setData((current) => ({ ...current, company }));
  }

  function addDepartment(department: Department) {
    setData((current) => ({ ...current, departments: [...current.departments, department] }));
  }

  function addTeam(team: Team) {
    setData((current) => ({ ...current, teams: [...current.teams, team] }));
  }

  function addHoliday(holiday: CompanyHoliday) {
    setData((current) => ({ ...current, companyHolidays: [...current.companyHolidays, holiday] }));
  }

  function addEmployee(employee: Employee, balance: LeaveBalance) {
    setData((current) => ({
      ...current,
      employees: [...current.employees, employee],
      leaveBalances: [...current.leaveBalances, balance]
    }));
    setSelectedEmployeeId(employee.id);
  }

  function upsertEntry(updatedEntry: TimeEntry) {
    setData((current) => {
      const existing = current.timeEntries.some(
        (entry) => entry.id === updatedEntry.id || (entry.employeeId === updatedEntry.employeeId && entry.date === updatedEntry.date)
      );
      const timeEntries = existing
        ? current.timeEntries.map((entry) =>
            entry.id === updatedEntry.id || (entry.employeeId === updatedEntry.employeeId && entry.date === updatedEntry.date)
              ? { ...updatedEntry, id: entry.id }
              : entry
          )
        : [...current.timeEntries, { ...updatedEntry, id: createId("entry") }];
      return { ...current, timeEntries };
    });
  }

  function submitTimesheet(periodType: TimesheetMode) {
    if (!currentEmployee) {
      return;
    }
    const autoApprove = periodType === "week" ? !data.policy.weeklyTimesheets : !data.policy.monthlyTimesheets;
    const status: TimesheetStatus = autoApprove ? "approved" : "submitted";
    setData((current) => {
      const existing = current.timesheetPeriods.find((period) => period.employeeId === currentEmployee.id && period.periodType === periodType);
      const periodDates = {
        startDate: periodType === "week" ? weekStart : monthStart,
        endDate: periodType === "week" ? weekEnd : monthEnd
      };
      const timesheetPeriods = existing
        ? current.timesheetPeriods.map((period) =>
            period.id === existing.id
              ? {
                  ...period,
                  ...periodDates,
                  status,
                  submittedAt: new Date().toISOString(),
                  approvedAt: autoApprove ? new Date().toISOString() : undefined
                }
              : period
          )
        : [
            ...current.timesheetPeriods,
            {
              id: createId("period"),
              employeeId: currentEmployee.id,
              periodType,
              ...periodDates,
              status,
              submittedAt: new Date().toISOString(),
              approvedAt: autoApprove ? new Date().toISOString() : undefined
            }
          ];
      return { ...current, timesheetPeriods };
    });
  }

  function setPeriodStatus(periodId: string, status: TimesheetStatus) {
    setData((current) => ({
      ...current,
      timesheetPeriods: current.timesheetPeriods.map((period) =>
        period.id === periodId ? { ...period, status, approvedAt: status === "approved" ? new Date().toISOString() : period.approvedAt } : period
      )
    }));
  }

  function requestLeave() {
    if (!currentEmployee) {
      return;
    }
    const days = leaveForm.duration === "half" ? 0.5 : businessDaysBetween(leaveForm.startDate, leaveForm.endDate);
    const status: LeaveStatus = data.policy.leaveRequests ? "pending" : "approved";
    const newRequest: LeaveRequest = {
      id: createId("leave"),
      employeeId: currentEmployee.id,
      type: leaveForm.type,
      startDate: leaveForm.startDate,
      endDate: leaveForm.endDate,
      duration: leaveForm.duration,
      days,
      status,
      requestedAt: new Date().toISOString(),
      managerId: currentEmployee.managerId ?? currentEmployee.id,
      note: leaveForm.note || "No note"
    };
    setData((current) => ({
      ...current,
      leaveRequests: [newRequest, ...current.leaveRequests],
      leaveBalances: current.leaveBalances.map((balance) =>
        balance.employeeId === currentEmployee.id
          ? {
              ...balance,
              pendingDays: status === "pending" ? balance.pendingDays + days : balance.pendingDays,
              approvedDays: status === "approved" ? balance.approvedDays + days : balance.approvedDays
            }
          : balance
      )
    }));
  }

  function setLeaveStatus(requestId: string, status: LeaveStatus) {
    const request = data.leaveRequests.find((item) => item.id === requestId);
    if (!request) {
      return;
    }
    setData((current) => ({
      ...current,
      leaveRequests: current.leaveRequests.map((item) => (item.id === requestId ? { ...item, status } : item)),
      leaveBalances: current.leaveBalances.map((balance) => {
        if (balance.employeeId !== request.employeeId) {
          return balance;
        }
        const pendingAdjustment = request.status === "pending" ? request.days : 0;
        const approvedAdjustment = status === "approved" ? request.days : 0;
        return {
          ...balance,
          pendingDays: Math.max(0, balance.pendingDays - pendingAdjustment),
          approvedDays: balance.approvedDays + approvedAdjustment
        };
      })
    }));
  }

  function resetOrganization() {
    window.localStorage.removeItem(storageKey);
    setData(emptyData);
    setSelectedEmployeeId("");
    setActiveView("dashboard");
  }

  if (!hydrated) {
    return <LoadingScreen />;
  }

  if (!data.company) {
    return <SetupView onCreate={createOrganization} />;
  }

  const activeTitle = navItems.find((item) => item.id === activeView)?.label ?? "Dashboard";

  return (
    <div className="min-h-screen bg-mist text-ink">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-72 border-r border-line bg-white px-4 py-5 lg:block">
        <BrandBlock />
        <nav className="mt-8 space-y-1">
          {navItems.map((item) => (
            <NavButton key={item.id} item={item} active={activeView === item.id} onClick={() => setActiveView(item.id)} />
          ))}
        </nav>
        <div className="absolute bottom-5 left-4 right-4 rounded-lg border border-line bg-mist p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Current user</p>
          {currentEmployee ? <EmployeeMini employee={currentEmployee} /> : <p className="text-sm text-slate-500">Add your first employee</p>}
        </div>
      </aside>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-10 border-b border-line bg-white/90 px-4 py-3 backdrop-blur md:px-6">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex items-center justify-between gap-3">
              <div className="lg:hidden">
                <BrandBlock compact />
              </div>
              <div className="hidden lg:block">
                <p className="text-sm text-slate-500">{data.company.name}</p>
                <h1 className="text-2xl font-semibold text-ink">{activeTitle}</h1>
              </div>
              <Badge tone="green">{availableToday}/{data.employees.length} in</Badge>
            </div>
            <nav className="flex gap-2 overflow-x-auto lg:hidden">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={cn(
                    "flex h-10 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-medium",
                    activeView === item.id ? "bg-ink text-white" : "bg-mist text-slate-700"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </button>
              ))}
            </nav>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedEmployeeId}
                onChange={(event) => setSelectedEmployeeId(event.target.value)}
                className="h-10 min-w-56 rounded-md border border-line bg-white px-3 text-sm outline-none focus:border-pine"
              >
                {data.employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.fullName} · {employee.role}
                  </option>
                ))}
              </select>
              <Button icon={Plus} onClick={() => setActiveView("people")}>
                Add person
              </Button>
            </div>
          </div>
        </header>

        <main className="px-4 py-5 md:px-6">
          {activeView === "dashboard" && (
            <DashboardView
              company={data.company}
              currentEmployee={currentEmployee}
              employees={data.employees}
              availableToday={availableToday}
              pendingApprovalCount={pendingLeaveApprovals.length + pendingTimesheets.length}
              missingTimesheets={data.timesheetPeriods.filter((period) => period.status === "draft").length}
              weekTotal={weekTotal}
              currentBalance={currentBalance}
              leaveRequests={data.leaveRequests}
              timesheetPeriods={data.timesheetPeriods}
              setActiveView={setActiveView}
            />
          )}
          {activeView === "timesheets" && currentEmployee && (
            <TimesheetsView
              mode={timesheetMode}
              setMode={setTimesheetMode}
              entries={currentWeekEntries}
              weekTotal={weekTotal}
              monthTotal={monthTotal}
              periods={data.timesheetPeriods.filter((period) => period.employeeId === currentEmployee.id)}
              periodLabel={{
                week: `${formatDate(weekStart)}-${formatDate(weekEnd)}`,
                month: format(parseISO(monthStart), "MMMM yyyy")
              }}
              onUpdateEntry={upsertEntry}
              onSubmit={submitTimesheet}
            />
          )}
          {activeView === "calendar" && (
            <CalendarView employees={data.employees} teams={data.teams} leaveRequests={data.leaveRequests} companyHolidays={data.companyHolidays} />
          )}
          {activeView === "leave" && currentEmployee && (
            <LeaveView
              currentEmployee={currentEmployee}
              balance={currentBalance}
              requests={data.leaveRequests.filter((request) => request.employeeId === currentEmployee.id)}
              leaveForm={leaveForm}
              setLeaveForm={setLeaveForm}
              onRequestLeave={requestLeave}
            />
          )}
          {activeView === "people" && (
            <PeopleView
              company={data.company}
              employees={data.employees}
              departments={data.departments}
              teams={data.teams}
              peopleQuery={peopleQuery}
              setPeopleQuery={setPeopleQuery}
              onAddEmployee={addEmployee}
              setActiveView={setActiveView}
            />
          )}
          {activeView === "approvals" && (
            <ApprovalsView
              employees={data.employees}
              leaveRequests={pendingLeaveApprovals}
              timesheetPeriods={pendingTimesheets}
              onSetLeaveStatus={setLeaveStatus}
              onSetPeriodStatus={setPeriodStatus}
            />
          )}
          {activeView === "settings" && (
            <SettingsView
              company={data.company}
              employees={data.employees}
              departments={data.departments}
              teams={data.teams}
              holidays={data.companyHolidays}
              policy={data.policy}
              setPolicy={(policy) => setData((current) => ({ ...current, policy }))}
              updateCompany={updateCompany}
              onAddDepartment={addDepartment}
              onAddTeam={addTeam}
              onAddHoliday={addHoliday}
              onReset={resetOrganization}
            />
          )}
        </main>
      </div>
    </div>
  );
}

function SetupView({ onCreate }: { onCreate: (company: Company, admin: Employee, balance: LeaveBalance) => void }) {
  const [form, setForm] = useState({
    companyName: "",
    country: "Germany",
    timezone: "Europe/Berlin",
    defaultAnnualLeave: 28,
    adminName: "",
    adminEmail: "",
    adminTitle: "HR Manager",
    adminLocation: ""
  });

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const companyId = createId("company");
    const adminId = createId("emp");
    const company: Company = {
      id: companyId,
      name: form.companyName.trim(),
      country: form.country.trim(),
      timezone: form.timezone.trim(),
      workWeek: ["Mon", "Tue", "Wed", "Thu", "Fri"],
      defaultAnnualLeave: Number(form.defaultAnnualLeave)
    };
    const admin: Employee = {
      id: adminId,
      profileId: createId("profile"),
      companyId,
      fullName: form.adminName.trim(),
      email: form.adminEmail.trim(),
      role: "admin",
      title: form.adminTitle.trim(),
      department: "Unassigned",
      team: "Unassigned",
      managerId: null,
      location: form.adminLocation.trim(),
      startDate: format(new Date(), "yyyy-MM-dd"),
      weeklyHours: 40,
      avatar: initials(form.adminName)
    };
    onCreate(company, {
      ...admin,
      fullName: admin.fullName || "Admin User",
      email: admin.email || "admin@example.com",
      location: admin.location || "Not set",
      title: admin.title || "HR Manager"
    }, {
      employeeId: adminId,
      year: new Date().getFullYear(),
      annualAllowance: company.defaultAnnualLeave,
      approvedDays: 0,
      pendingDays: 0
    });
  }

  return (
    <main className="min-h-screen bg-mist px-4 py-8 text-ink md:px-6">
      <div className="mx-auto max-w-5xl">
        <BrandBlock />
        <section className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-lg border border-line bg-white p-5 shadow-soft">
            <p className="text-sm font-semibold uppercase tracking-wide text-pine">First run setup</p>
            <h1 className="mt-3 text-3xl font-semibold">Create your organization</h1>
            <p className="mt-3 text-slate-600">
              Start with the company and the first admin/HR user. After this, use Settings for departments and teams, then People to add employees.
            </p>
            <div className="mt-6 space-y-3">
              <SetupStep icon={Building2} title="1. Organization" detail="Company name, country, timezone, work week, and leave defaults." />
              <SetupStep icon={ShieldCheck} title="2. First admin" detail="The HR/admin user who can create teams and people." />
              <SetupStep icon={Users} title="3. Build the org" detail="Add departments, teams, managers, and employees inside the app." />
            </div>
          </div>

          <form onSubmit={submit} className="rounded-lg border border-line bg-white p-5 shadow-soft">
            <div className="grid gap-3 md:grid-cols-2">
              <TextField label="Company name" value={form.companyName} onChange={(value) => setForm({ ...form, companyName: value })} required />
              <TextField label="Country" value={form.country} onChange={(value) => setForm({ ...form, country: value })} required />
              <TextField label="Timezone" value={form.timezone} onChange={(value) => setForm({ ...form, timezone: value })} required />
              <NumberField label="Annual leave days" value={form.defaultAnnualLeave} onChange={(value) => setForm({ ...form, defaultAnnualLeave: value })} />
              <TextField label="Admin name" value={form.adminName} onChange={(value) => setForm({ ...form, adminName: value })} required />
              <TextField label="Admin email" type="email" value={form.adminEmail} onChange={(value) => setForm({ ...form, adminEmail: value })} required />
              <TextField label="Admin title" value={form.adminTitle} onChange={(value) => setForm({ ...form, adminTitle: value })} />
              <TextField label="Location" value={form.adminLocation} onChange={(value) => setForm({ ...form, adminLocation: value })} />
            </div>
            <Button className="mt-5 w-full justify-center" icon={Check}>
              Create organization
            </Button>
          </form>
        </section>
      </div>
    </main>
  );
}

function DashboardView({
  company,
  currentEmployee,
  employees,
  availableToday,
  pendingApprovalCount,
  missingTimesheets,
  weekTotal,
  currentBalance,
  leaveRequests,
  timesheetPeriods,
  setActiveView
}: {
  company: Company;
  currentEmployee?: Employee;
  employees: Employee[];
  availableToday: number;
  pendingApprovalCount: number;
  missingTimesheets: number;
  weekTotal: number;
  currentBalance?: LeaveBalance;
  leaveRequests: LeaveRequest[];
  timesheetPeriods: TimesheetPeriod[];
  setActiveView: (view: View) => void;
}) {
  const upcomingLeave = leaveRequests
    .filter((request) => request.status !== "rejected" && request.status !== "cancelled")
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .slice(0, 4);

  if (employees.length === 1) {
    return (
      <EmptyWorkflow
        icon={Users}
        title={`${company.name} is ready`}
        detail="Next, create departments and teams in Settings, then add employees in People. Timesheets, leave, approvals, and the org chart will fill in from the records you create."
        actionLabel="Open Settings"
        onAction={() => setActiveView("settings")}
      />
    );
  }

  return (
    <div className="space-y-5">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard icon={Clock3} label="This week" value={`${weekTotal.toFixed(1)}h`} detail={`${currentEmployee?.weeklyHours ?? 0}h expected`} />
        <MetricCard icon={Users} label="Team available" value={`${availableToday}/${employees.length}`} detail="Working today" />
        <MetricCard icon={ListChecks} label="Pending approvals" value={pendingApprovalCount.toString()} detail="Leave and timesheets" />
        <MetricCard
          icon={Plane}
          label="Vacation left"
          value={`${((currentBalance?.annualAllowance ?? 0) - (currentBalance?.approvedDays ?? 0)).toFixed(1)}d`}
          detail={`${currentBalance?.pendingDays ?? 0}d pending`}
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <Panel title="Today" icon={CalendarCheck} action={<Badge tone="green">{format(new Date(), "MMM d, yyyy")}</Badge>}>
          <div className="grid gap-3 md:grid-cols-3">
            {employees.map((employee) => {
              const leave = leaveRequests.find(
                (request) =>
                  request.employeeId === employee.id &&
                  request.status === "approved" &&
                  format(new Date(), "yyyy-MM-dd") >= request.startDate &&
                  format(new Date(), "yyyy-MM-dd") <= request.endDate
              );
              return (
                <div key={employee.id} className="rounded-lg border border-line bg-white p-3">
                  <EmployeeMini employee={employee} />
                  <div className="mt-3 flex items-center justify-between">
                    <Badge tone={leave ? "amber" : "green"}>{leave ? leave.type : "Available"}</Badge>
                    <span className="text-xs text-slate-500">{employee.location}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel title="Attention" icon={ShieldCheck}>
          <div className="space-y-3">
            <AttentionRow icon={ListChecks} title="Approvals waiting" detail={`${pendingApprovalCount} manager decisions pending`} tone="amber" />
            <AttentionRow icon={FileCheck2} title="Draft timesheets" detail={`${missingTimesheets} period needs submission`} tone="rose" />
            <AttentionRow icon={Plane} title="Upcoming leave" detail={`${upcomingLeave.length} visible requests`} tone="sky" />
          </div>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <Panel title="Upcoming Leave" icon={Plane}>
          <RowsOrEmpty empty="No leave requests yet.">
            {upcomingLeave.map((request) => (
              <RequestRow key={request.id} request={request} employees={employees} />
            ))}
          </RowsOrEmpty>
        </Panel>
        <Panel title="Timesheet Periods" icon={Clock3}>
          <RowsOrEmpty empty="No timesheets have been submitted yet.">
            {timesheetPeriods.map((period) => (
              <div key={period.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white p-3">
                <div>
                  <p className="font-medium text-ink">{employeeName(employees, period.employeeId)}</p>
                  <p className="text-sm text-slate-500">
                    {period.periodType} · {formatDate(period.startDate)}-{formatDate(period.endDate)}
                  </p>
                </div>
                <StatusBadge status={period.status} />
              </div>
            ))}
          </RowsOrEmpty>
        </Panel>
      </section>
    </div>
  );
}

function TimesheetsView({
  mode,
  setMode,
  entries,
  weekTotal,
  monthTotal,
  periods,
  periodLabel,
  onUpdateEntry,
  onSubmit
}: {
  mode: TimesheetMode;
  setMode: (mode: TimesheetMode) => void;
  entries: TimeEntry[];
  weekTotal: number;
  monthTotal: number;
  periods: TimesheetPeriod[];
  periodLabel: { week: string; month: string };
  onUpdateEntry: (entry: TimeEntry) => void;
  onSubmit: (mode: TimesheetMode) => void;
}) {
  const currentPeriod = periods.find((period) => period.periodType === mode);
  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-3 rounded-lg border border-line bg-white p-4 shadow-soft xl:flex-row xl:items-center xl:justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">Manual timesheets</p>
          <h2 className="text-xl font-semibold text-ink">{mode === "week" ? periodLabel.week : periodLabel.month}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl value={mode} options={["week", "month"]} onChange={setMode} />
          {currentPeriod && <StatusBadge status={currentPeriod.status} />}
          <Button icon={FileCheck2} onClick={() => onSubmit(mode)}>
            Submit {mode}
          </Button>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <Panel title={mode === "week" ? "Daily Entries" : "Monthly Summary"} icon={Clock3}>
          {mode === "week" ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[840px] border-separate border-spacing-y-2 text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Day</th>
                    <th className="px-3 py-2">Start</th>
                    <th className="px-3 py-2">End</th>
                    <th className="px-3 py-2">Break</th>
                    <th className="px-3 py-2">Total</th>
                    <th className="px-3 py-2">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => (
                    <tr key={entry.date} className="bg-white">
                      <td className="rounded-l-lg border-y border-l border-line px-3 py-3 font-medium">
                        {format(parseISO(entry.date), "EEE, MMM d")}
                      </td>
                      <td className="border-y border-line px-3 py-3">
                        <TimeInput value={entry.startTime} onChange={(value) => onUpdateEntry({ ...entry, startTime: value })} />
                      </td>
                      <td className="border-y border-line px-3 py-3">
                        <TimeInput value={entry.endTime} onChange={(value) => onUpdateEntry({ ...entry, endTime: value })} />
                      </td>
                      <td className="border-y border-line px-3 py-3">
                        <NumberInput value={entry.breakMinutes} onChange={(value) => onUpdateEntry({ ...entry, breakMinutes: value })} />
                      </td>
                      <td className="border-y border-line px-3 py-3 font-semibold text-pine">{getEntryHours(entry).toFixed(2)}h</td>
                      <td className="rounded-r-lg border-y border-r border-line px-3 py-3">
                        <input
                          value={entry.notes}
                          onChange={(event) => onUpdateEntry({ ...entry, notes: event.target.value })}
                          className="h-9 w-full rounded-md border border-line px-2 text-sm outline-none focus:border-pine"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <MonthTimesheetSummary periods={periods} monthTotal={monthTotal} />
          )}
        </Panel>

        <Panel title="Totals" icon={CalendarCheck}>
          <div className="space-y-3">
            <SummaryLine label="Week total" value={`${weekTotal.toFixed(1)}h`} />
            <SummaryLine label="Month total" value={`${monthTotal.toFixed(1)}h`} />
            <SummaryLine label="Current status" value={currentPeriod?.status ?? "draft"} />
          </div>
        </Panel>
      </section>
    </div>
  );
}

function CalendarView({
  employees,
  teams,
  leaveRequests,
  companyHolidays
}: {
  employees: Employee[];
  teams: Team[];
  leaveRequests: LeaveRequest[];
  companyHolidays: CompanyHoliday[];
}) {
  const [visibleMonth, setVisibleMonth] = useState(new Date());
  const start = startOfWeek(startOfMonth(visibleMonth), { weekStartsOn: 1 });
  const end = endOfWeek(endOfMonth(visibleMonth), { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start, end });
  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-3 rounded-lg border border-line bg-white p-4 shadow-soft md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">Team availability</p>
          <h2 className="text-xl font-semibold">{format(visibleMonth, "MMMM yyyy")}</h2>
        </div>
        <div className="flex items-center gap-2">
          <IconButton label="Previous month" onClick={() => setVisibleMonth(addDays(startOfMonth(visibleMonth), -1))}>
            <ChevronLeft className="h-4 w-4" />
          </IconButton>
          <IconButton label="Next month" onClick={() => setVisibleMonth(addDays(endOfMonth(visibleMonth), 1))}>
            <ChevronRight className="h-4 w-4" />
          </IconButton>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <div className="overflow-hidden rounded-lg border border-line bg-white shadow-soft">
          <div className="grid grid-cols-7 border-b border-line bg-mist text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
              <div key={day} className="px-2 py-3">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.map((day) => {
              const date = format(day, "yyyy-MM-dd");
              const leaveOnDay = leaveRequests.filter((request) => date >= request.startDate && date <= request.endDate && request.status !== "cancelled");
              const holiday = companyHolidays.find((item) => item.date === date);
              return (
                <div
                  key={date}
                  className={cn(
                    "min-h-32 border-b border-r border-line p-2",
                    !isSameMonth(day, visibleMonth) && "bg-slate-50 text-slate-400",
                    date === format(new Date(), "yyyy-MM-dd") && "bg-skywash"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{format(day, "d")}</span>
                    {date === format(new Date(), "yyyy-MM-dd") && <Badge tone="sky">Today</Badge>}
                  </div>
                  <div className="mt-2 space-y-1">
                    {holiday && <CalendarPill tone="amber" label={holiday.name} />}
                    {leaveOnDay.map((request) => (
                      <CalendarPill
                        key={request.id}
                        tone={request.status === "approved" ? "green" : "amber"}
                        label={`${employeeName(employees, request.employeeId)} · ${request.type}`}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <Panel title="Filters" icon={Settings}>
          <div className="space-y-3">
            <FilterChip label="Approved leave" tone="green" />
            <FilterChip label="Pending leave" tone="amber" />
            <FilterChip label="Company holidays" tone="rose" />
            <div className="pt-2">
              <p className="text-sm font-semibold">Teams</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {teams.length === 0 && <p className="text-sm text-slate-500">Add teams in Settings.</p>}
                {teams.map((team) => (
                  <Badge key={team.id} tone="neutral">
                    {team.name}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </Panel>
      </section>
    </div>
  );
}

function LeaveView({
  currentEmployee,
  balance,
  requests,
  leaveForm,
  setLeaveForm,
  onRequestLeave
}: {
  currentEmployee: Employee;
  balance?: LeaveBalance;
  requests: LeaveRequest[];
  leaveForm: {
    type: LeaveRequest["type"];
    startDate: string;
    endDate: string;
    duration: LeaveDuration;
    note: string;
  };
  setLeaveForm: (value: {
    type: LeaveRequest["type"];
    startDate: string;
    endDate: string;
    duration: LeaveDuration;
    note: string;
  }) => void;
  onRequestLeave: () => void;
}) {
  const remaining = (balance?.annualAllowance ?? 0) - (balance?.approvedDays ?? 0);
  return (
    <div className="grid gap-5 xl:grid-cols-[380px_1fr]">
      <Panel title="Balance" icon={Plane}>
        <div className="space-y-4">
          <EmployeeMini employee={currentEmployee} />
          <div className="grid grid-cols-3 gap-3">
            <BalanceBox label="Allowance" value={`${balance?.annualAllowance ?? 0}d`} />
            <BalanceBox label="Used" value={`${balance?.approvedDays ?? 0}d`} />
            <BalanceBox label="Left" value={`${remaining}d`} />
          </div>
          <div className="rounded-lg border border-line bg-white p-3">
            <p className="text-sm font-semibold">Pending</p>
            <p className="mt-1 text-2xl font-semibold text-amber-700">{balance?.pendingDays ?? 0}d</p>
          </div>
        </div>
      </Panel>

      <div className="space-y-5">
        <Panel title="New Request" icon={Plus}>
          <div className="grid gap-3 md:grid-cols-5">
            <SelectField label="Type" value={leaveForm.type} onChange={(value) => setLeaveForm({ ...leaveForm, type: value as LeaveRequest["type"] })} options={["Vacation", "Sick", "Personal"]} />
            <DateField label="Start" value={leaveForm.startDate} onChange={(value) => setLeaveForm({ ...leaveForm, startDate: value })} />
            <DateField label="End" value={leaveForm.endDate} onChange={(value) => setLeaveForm({ ...leaveForm, endDate: value })} />
            <SelectField label="Duration" value={leaveForm.duration} onChange={(value) => setLeaveForm({ ...leaveForm, duration: value as LeaveDuration })} options={["full", "half"]} />
            <div className="flex items-end">
              <Button className="w-full justify-center" icon={Plane} onClick={onRequestLeave}>
                Request
              </Button>
            </div>
          </div>
          <textarea
            value={leaveForm.note}
            onChange={(event) => setLeaveForm({ ...leaveForm, note: event.target.value })}
            placeholder="Note"
            className="mt-3 min-h-20 w-full resize-none rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-pine"
          />
        </Panel>

        <Panel title="My Requests" icon={CalendarDays}>
          <RowsOrEmpty empty="No leave requests yet.">
            {requests.map((request) => (
              <RequestRow key={request.id} request={request} employees={[currentEmployee]} />
            ))}
          </RowsOrEmpty>
        </Panel>
      </div>
    </div>
  );
}

function PeopleView({
  company,
  employees,
  departments,
  teams,
  peopleQuery,
  setPeopleQuery,
  onAddEmployee,
  setActiveView
}: {
  company: Company;
  employees: Employee[];
  departments: Department[];
  teams: Team[];
  peopleQuery: string;
  setPeopleQuery: (value: string) => void;
  onAddEmployee: (employee: Employee, balance: LeaveBalance) => void;
  setActiveView: (view: View) => void;
}) {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    title: "",
    role: "employee" as Role,
    department: "",
    team: "",
    managerId: "",
    location: "",
    startDate: format(new Date(), "yyyy-MM-dd"),
    weeklyHours: 40,
    annualAllowance: company.defaultAnnualLeave
  });

  const filteredTeams = teams.filter((team) => !form.department || team.department === form.department);
  const filteredPeople = employees.filter((employee) =>
    [employee.fullName, employee.title, employee.department, employee.team].join(" ").toLowerCase().includes(peopleQuery.toLowerCase())
  );

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const employeeId = createId("emp");
    onAddEmployee(
      {
        id: employeeId,
        profileId: createId("profile"),
        companyId: company.id,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        role: form.role,
        title: form.title.trim(),
        department: form.department || "Unassigned",
        team: form.team || "Unassigned",
        managerId: form.managerId || null,
        location: form.location.trim() || "Not set",
        startDate: form.startDate,
        weeklyHours: Number(form.weeklyHours),
        avatar: initials(form.fullName)
      },
      {
        employeeId,
        year: new Date().getFullYear(),
        annualAllowance: Number(form.annualAllowance),
        approvedDays: 0,
        pendingDays: 0
      }
    );
    setForm({ ...form, fullName: "", email: "", title: "", managerId: "" });
  }

  const roots = employees.filter((employee) => employee.managerId === null);

  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-3 rounded-lg border border-line bg-white p-4 shadow-soft xl:flex-row xl:items-center xl:justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">Directory and hierarchy</p>
          <h2 className="text-xl font-semibold">{employees.length} employees</h2>
        </div>
        <div className="flex h-10 w-full items-center gap-2 rounded-md border border-line px-3 text-sm xl:w-80">
          <Search className="h-4 w-4 text-slate-400" />
          <input value={peopleQuery} onChange={(event) => setPeopleQuery(event.target.value)} placeholder="Search people" className="w-full outline-none" />
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[420px_1fr]">
        <Panel title="Add Employee" icon={Plus}>
          {departments.length === 0 && (
            <div className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              Create departments and teams in Settings first if you want employees assigned immediately.
            </div>
          )}
          <form onSubmit={submit} className="grid gap-3">
            <TextField label="Full name" value={form.fullName} onChange={(value) => setForm({ ...form, fullName: value })} required />
            <TextField label="Email" type="email" value={form.email} onChange={(value) => setForm({ ...form, email: value })} required />
            <TextField label="Title" value={form.title} onChange={(value) => setForm({ ...form, title: value })} required />
            <SelectField label="Role" value={form.role} onChange={(value) => setForm({ ...form, role: value as Role })} options={["employee", "manager", "admin"]} />
            <SelectField
              label="Department"
              value={form.department}
              onChange={(value) => setForm({ ...form, department: value, team: "" })}
              options={["", ...departments.map((department) => department.name)]}
            />
            <SelectField label="Team" value={form.team} onChange={(value) => setForm({ ...form, team: value })} options={["", ...filteredTeams.map((team) => team.name)]} />
            <SelectField
              label="Manager"
              value={form.managerId}
              onChange={(value) => setForm({ ...form, managerId: value })}
              options={["", ...employees.map((employee) => employee.id)]}
              optionLabels={{ "": "No manager", ...Object.fromEntries(employees.map((employee) => [employee.id, employee.fullName])) }}
            />
            <TextField label="Location" value={form.location} onChange={(value) => setForm({ ...form, location: value })} />
            <DateField label="Start date" value={form.startDate} onChange={(value) => setForm({ ...form, startDate: value })} />
            <NumberField label="Weekly hours" value={form.weeklyHours} onChange={(value) => setForm({ ...form, weeklyHours: value })} />
            <NumberField label="Annual leave days" value={form.annualAllowance} onChange={(value) => setForm({ ...form, annualAllowance: value })} />
            <Button className="justify-center" icon={Users}>
              Add employee
            </Button>
          </form>
        </Panel>

        <div className="space-y-5">
          <Panel title="People" icon={Users}>
            <RowsOrEmpty empty="No employees found.">
              <div className="grid gap-3 md:grid-cols-2">
                {filteredPeople.map((employee) => (
                  <div key={employee.id} className="rounded-lg border border-line bg-white p-3">
                    <EmployeeMini employee={employee} />
                    <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                      <SummaryLine label="Department" value={employee.department} compact />
                      <SummaryLine label="Team" value={employee.team} compact />
                      <SummaryLine label="Manager" value={employee.managerId ? employeeName(employees, employee.managerId) : "None"} compact />
                      <SummaryLine label="Weekly" value={`${employee.weeklyHours}h`} compact />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Badge tone="neutral">{employee.location}</Badge>
                      <span className={cn("rounded-full px-2 py-1 text-xs font-semibold ring-1", roleStyles[employee.role])}>{employee.role}</span>
                    </div>
                  </div>
                ))}
              </div>
            </RowsOrEmpty>
          </Panel>

          <Panel title="Org Viewer" icon={Network}>
            {employees.length === 1 ? (
              <EmptyState label="Add employees and assign managers to see the hierarchy grow." actionLabel="Open Settings" onAction={() => setActiveView("settings")} />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {roots.map((employee) => (
                  <OrgNode key={employee.id} employee={employee} employees={employees} />
                ))}
              </div>
            )}
          </Panel>
        </div>
      </section>
    </div>
  );
}

function ApprovalsView({
  employees,
  leaveRequests,
  timesheetPeriods,
  onSetLeaveStatus,
  onSetPeriodStatus
}: {
  employees: Employee[];
  leaveRequests: LeaveRequest[];
  timesheetPeriods: TimesheetPeriod[];
  onSetLeaveStatus: (requestId: string, status: LeaveStatus) => void;
  onSetPeriodStatus: (periodId: string, status: TimesheetStatus) => void;
}) {
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Panel title="Leave Requests" icon={Plane}>
        <div className="space-y-3">
          {leaveRequests.length === 0 && <EmptyState label="No leave requests waiting." />}
          {leaveRequests.map((request) => (
            <ApprovalItem
              key={request.id}
              title={employeeName(employees, request.employeeId)}
              detail={`${request.type} · ${formatDate(request.startDate)}-${formatDate(request.endDate)} · ${request.days}d`}
              note={request.note}
              onApprove={() => onSetLeaveStatus(request.id, "approved")}
              onReject={() => onSetLeaveStatus(request.id, "rejected")}
            />
          ))}
        </div>
      </Panel>

      <Panel title="Timesheets" icon={FileCheck2}>
        <div className="space-y-3">
          {timesheetPeriods.length === 0 && <EmptyState label="No submitted timesheets waiting." />}
          {timesheetPeriods.map((period) => (
            <ApprovalItem
              key={period.id}
              title={employeeName(employees, period.employeeId)}
              detail={`${period.periodType} · ${formatDate(period.startDate)}-${formatDate(period.endDate)}`}
              note="Submitted for manager approval"
              onApprove={() => onSetPeriodStatus(period.id, "approved")}
              onReject={() => onSetPeriodStatus(period.id, "rejected")}
            />
          ))}
        </div>
      </Panel>
    </div>
  );
}

function SettingsView({
  company,
  employees,
  departments,
  teams,
  holidays,
  policy,
  setPolicy,
  updateCompany,
  onAddDepartment,
  onAddTeam,
  onAddHoliday,
  onReset
}: {
  company: Company;
  employees: Employee[];
  departments: Department[];
  teams: Team[];
  holidays: CompanyHoliday[];
  policy: ApprovalPolicy;
  setPolicy: (policy: ApprovalPolicy) => void;
  updateCompany: (company: Company) => void;
  onAddDepartment: (department: Department) => void;
  onAddTeam: (team: Team) => void;
  onAddHoliday: (holiday: CompanyHoliday) => void;
  onReset: () => void;
}) {
  const [companyForm, setCompanyForm] = useState(company);
  const [departmentForm, setDepartmentForm] = useState({ name: "", leadId: "" });
  const [teamForm, setTeamForm] = useState({ name: "", department: "", leadId: "" });
  const [holidayForm, setHolidayForm] = useState({ name: "", date: format(new Date(), "yyyy-MM-dd") });

  function addDepartment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!departmentForm.name.trim()) {
      return;
    }
    onAddDepartment({
      id: createId("dept"),
      companyId: company.id,
      name: departmentForm.name.trim(),
      leadId: departmentForm.leadId || null
    });
    setDepartmentForm({ name: "", leadId: "" });
  }

  function addTeam(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!teamForm.name.trim() || !teamForm.department) {
      return;
    }
    onAddTeam({
      id: createId("team"),
      companyId: company.id,
      name: teamForm.name.trim(),
      department: teamForm.department,
      leadId: teamForm.leadId || null
    });
    setTeamForm({ name: "", department: "", leadId: "" });
  }

  function addHoliday(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!holidayForm.name.trim()) {
      return;
    }
    onAddHoliday({ id: createId("holiday"), name: holidayForm.name.trim(), date: holidayForm.date });
    setHolidayForm({ name: "", date: format(new Date(), "yyyy-MM-dd") });
  }

  return (
    <div className="space-y-5">
      <section className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <Panel title="Organization" icon={Building2}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              updateCompany(companyForm);
            }}
            className="grid gap-3 md:grid-cols-2"
          >
            <TextField label="Company name" value={companyForm.name} onChange={(value) => setCompanyForm({ ...companyForm, name: value })} required />
            <TextField label="Country" value={companyForm.country} onChange={(value) => setCompanyForm({ ...companyForm, country: value })} required />
            <TextField label="Timezone" value={companyForm.timezone} onChange={(value) => setCompanyForm({ ...companyForm, timezone: value })} required />
            <NumberField label="Default annual leave" value={companyForm.defaultAnnualLeave} onChange={(value) => setCompanyForm({ ...companyForm, defaultAnnualLeave: value })} />
            <div className="md:col-span-2">
              <Button icon={Check}>Save organization</Button>
            </div>
          </form>
        </Panel>

        <Panel title="Approval Policy" icon={ShieldCheck}>
          <div className="space-y-3">
            <ToggleRow label="Leave requests" checked={policy.leaveRequests} onChange={(checked) => setPolicy({ ...policy, leaveRequests: checked })} />
            <ToggleRow label="Weekly timesheets" checked={policy.weeklyTimesheets} onChange={(checked) => setPolicy({ ...policy, weeklyTimesheets: checked })} />
            <ToggleRow label="Monthly timesheets" checked={policy.monthlyTimesheets} onChange={(checked) => setPolicy({ ...policy, monthlyTimesheets: checked })} />
          </div>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-3">
        <Panel title="Departments" icon={Users}>
          <form onSubmit={addDepartment} className="space-y-3">
            <TextField label="Department name" value={departmentForm.name} onChange={(value) => setDepartmentForm({ ...departmentForm, name: value })} />
            <SelectField
              label="Lead"
              value={departmentForm.leadId}
              onChange={(value) => setDepartmentForm({ ...departmentForm, leadId: value })}
              options={["", ...employees.map((employee) => employee.id)]}
              optionLabels={{ "": "No lead yet", ...Object.fromEntries(employees.map((employee) => [employee.id, employee.fullName])) }}
            />
            <Button className="w-full justify-center" icon={Plus}>
              Add department
            </Button>
          </form>
          <ListBlock
            items={departments.map((department) => ({
              id: department.id,
              title: department.name,
              detail: department.leadId ? `Lead ${employeeName(employees, department.leadId)}` : "No lead assigned"
            }))}
            empty="No departments yet."
          />
        </Panel>

        <Panel title="Teams" icon={Network}>
          <form onSubmit={addTeam} className="space-y-3">
            <TextField label="Team name" value={teamForm.name} onChange={(value) => setTeamForm({ ...teamForm, name: value })} />
            <SelectField
              label="Department"
              value={teamForm.department}
              onChange={(value) => setTeamForm({ ...teamForm, department: value })}
              options={["", ...departments.map((department) => department.name)]}
            />
            <SelectField
              label="Lead"
              value={teamForm.leadId}
              onChange={(value) => setTeamForm({ ...teamForm, leadId: value })}
              options={["", ...employees.map((employee) => employee.id)]}
              optionLabels={{ "": "No lead yet", ...Object.fromEntries(employees.map((employee) => [employee.id, employee.fullName])) }}
            />
            <Button className="w-full justify-center" icon={Plus}>
              Add team
            </Button>
          </form>
          <ListBlock
            items={teams.map((team) => ({
              id: team.id,
              title: team.name,
              detail: `${team.department}${team.leadId ? ` · Lead ${employeeName(employees, team.leadId)}` : ""}`
            }))}
            empty="No teams yet."
          />
        </Panel>

        <Panel title="Holidays" icon={CalendarDays}>
          <form onSubmit={addHoliday} className="space-y-3">
            <TextField label="Holiday name" value={holidayForm.name} onChange={(value) => setHolidayForm({ ...holidayForm, name: value })} />
            <DateField label="Date" value={holidayForm.date} onChange={(value) => setHolidayForm({ ...holidayForm, date: value })} />
            <Button className="w-full justify-center" icon={Plus}>
              Add holiday
            </Button>
          </form>
          <ListBlock
            items={holidays.map((holiday) => ({ id: holiday.id, title: holiday.name, detail: formatDate(holiday.date, "MMM d, yyyy") }))}
            empty="No holidays yet."
          />
        </Panel>
      </section>

      <Panel title="Danger Zone" icon={Trash2}>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-semibold">Reset local organization</p>
            <p className="text-sm text-slate-500">Clears the browser-stored company, teams, people, timesheets, and leave records.</p>
          </div>
          <button type="button" onClick={onReset} className="h-10 rounded-md bg-coral px-3 text-sm font-semibold text-white">
            Reset
          </button>
        </div>
      </Panel>
    </div>
  );
}

function BrandBlock({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-pine font-bold text-white">T4</div>
      {!compact && (
        <div>
          <p className="text-lg font-semibold leading-tight">Time4Ppl</p>
          <p className="text-xs text-slate-500">HR time and leave</p>
        </div>
      )}
    </div>
  );
}

function NavButton({
  item,
  active,
  onClick
}: {
  item: { id: View; label: string; icon: React.ElementType };
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-11 w-full items-center gap-3 rounded-md px-3 text-left text-sm font-medium transition",
        active ? "bg-ink text-white shadow-soft" : "text-slate-600 hover:bg-mist hover:text-ink"
      )}
    >
      <item.icon className="h-4 w-4" />
      {item.label}
    </button>
  );
}

function Panel({
  title,
  icon: Icon,
  action,
  children
}: {
  title: string;
  icon: React.ElementType;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-line bg-white/80 p-4 shadow-soft">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-mist text-pine">
            <Icon className="h-4 w-4" />
          </div>
          <h2 className="text-base font-semibold text-ink">{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  detail
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <section className="rounded-lg border border-line bg-white p-4 shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-semibold text-ink">{value}</p>
          <p className="mt-1 text-sm text-slate-500">{detail}</p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-skywash text-sky-700">
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </section>
  );
}

function EmployeeMini({ employee }: { employee: Employee }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white">
        {employee.avatar || initials(employee.fullName)}
      </div>
      <div className="min-w-0">
        <p className="truncate font-semibold text-ink">{employee.fullName}</p>
        <p className="truncate text-sm text-slate-500">{employee.title}</p>
      </div>
    </div>
  );
}

function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "green" | "amber" | "sky" | "rose" | "neutral" }) {
  const tones = {
    green: "bg-emerald-50 text-pine ring-emerald-200",
    amber: "bg-amber-50 text-amber-800 ring-amber-200",
    sky: "bg-skywash text-sky-800 ring-sky-200",
    rose: "bg-rose-50 text-rose-800 ring-rose-200",
    neutral: "bg-white text-slate-700 ring-slate-200"
  };
  return <span className={cn("inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold ring-1", tones[tone])}>{children}</span>;
}

function StatusBadge({ status }: { status: TimesheetStatus | LeaveStatus }) {
  return <span className={cn("inline-flex rounded-full px-2 py-1 text-xs font-semibold capitalize ring-1", statusStyles[status])}>{status}</span>;
}

function Button({
  children,
  icon: Icon,
  className,
  onClick
}: {
  children: React.ReactNode;
  icon?: React.ElementType;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="submit"
      onClick={onClick}
      className={cn("inline-flex h-10 items-center gap-2 rounded-md bg-pine px-3 text-sm font-semibold text-white transition hover:bg-emerald-800", className)}
    >
      {Icon && <Icon className="h-4 w-4" />}
      {children}
    </button>
  );
}

function IconButton({ label, children, onClick }: { label: string; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex h-10 w-10 items-center justify-center rounded-md border border-line bg-white text-slate-700 hover:bg-mist"
    >
      {children}
    </button>
  );
}

function TextField({
  label,
  value,
  onChange,
  type = "text",
  required = false
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 h-10 w-full rounded-md border border-line px-2 text-sm outline-none focus:border-pine"
      />
    </label>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
      <input
        type="number"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-1 h-10 w-full rounded-md border border-line px-2 text-sm outline-none focus:border-pine"
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  options,
  optionLabels = {},
  onChange
}: {
  label: string;
  value: string;
  options: string[];
  optionLabels?: Record<string, string>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 h-10 w-full rounded-md border border-line bg-white px-2 text-sm outline-none focus:border-pine"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {optionLabels[option] ?? (option || "Unassigned")}
          </option>
        ))}
      </select>
    </label>
  );
}

function DateField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
      <input
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 h-10 w-full rounded-md border border-line px-2 text-sm outline-none focus:border-pine"
      />
    </label>
  );
}

function AttentionRow({
  icon: Icon,
  title,
  detail,
  tone
}: {
  icon: React.ElementType;
  title: string;
  detail: string;
  tone: "amber" | "rose" | "sky";
}) {
  const tones = {
    amber: "bg-amber-50 text-amber-800",
    rose: "bg-rose-50 text-rose-800",
    sky: "bg-skywash text-sky-800"
  };
  return (
    <div className="flex items-start gap-3 rounded-lg border border-line bg-white p-3">
      <div className={cn("flex h-9 w-9 items-center justify-center rounded-md", tones[tone])}>
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-slate-500">{detail}</p>
      </div>
    </div>
  );
}

function RequestRow({ request, employees }: { request: LeaveRequest; employees: Employee[] }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white p-3">
      <div>
        <p className="font-medium text-ink">{employeeName(employees, request.employeeId)}</p>
        <p className="text-sm text-slate-500">
          {request.type} · {formatDate(request.startDate)}-{formatDate(request.endDate)} · {request.days}d
        </p>
      </div>
      <StatusBadge status={request.status} />
    </div>
  );
}

function SegmentedControl<T extends string>({
  value,
  options,
  onChange
}: {
  value: T;
  options: T[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="inline-flex rounded-md border border-line bg-mist p-1">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          className={cn("h-8 rounded px-3 text-sm font-semibold capitalize", value === option ? "bg-white text-ink shadow-sm" : "text-slate-500")}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

function TimeInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <input type="time" value={value} onChange={(event) => onChange(event.target.value)} className="h-9 w-28 rounded-md border border-line px-2 text-sm outline-none focus:border-pine" />;
}

function NumberInput({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return <input type="number" value={value} onChange={(event) => onChange(Number(event.target.value))} className="h-9 w-24 rounded-md border border-line px-2 text-sm outline-none focus:border-pine" />;
}

function MonthTimesheetSummary({ periods, monthTotal }: { periods: TimesheetPeriod[]; monthTotal: number }) {
  return (
    <div className="space-y-2">
      <SummaryLine label="Logged this month" value={`${monthTotal.toFixed(1)}h`} />
      <RowsOrEmpty empty="No monthly submissions yet.">
        {periods.map((period) => (
          <div key={period.id} className="grid grid-cols-2 items-center gap-3 rounded-lg border border-line bg-white p-3 md:grid-cols-4">
            <p className="font-semibold">{period.periodType}</p>
            <SummaryLine label="Start" value={formatDate(period.startDate)} compact />
            <SummaryLine label="End" value={formatDate(period.endDate)} compact />
            <StatusBadge status={period.status} />
          </div>
        ))}
      </RowsOrEmpty>
    </div>
  );
}

function CalendarPill({ label, tone }: { label: string; tone: "green" | "amber" }) {
  return (
    <div className={cn("truncate rounded px-2 py-1 text-xs font-semibold", tone === "green" ? "bg-emerald-50 text-pine" : "bg-amber-50 text-amber-800")}>
      {label}
    </div>
  );
}

function FilterChip({ label, tone }: { label: string; tone: "green" | "amber" | "rose" }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-line bg-white p-3">
      <span className="text-sm font-medium">{label}</span>
      <Badge tone={tone}>{tone}</Badge>
    </div>
  );
}

function BalanceBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line bg-white p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
    </div>
  );
}

function SummaryLine({ label, value, compact = false }: { label: string; value: string; compact?: boolean }) {
  return (
    <div className={cn("flex items-center justify-between gap-3", compact ? "text-sm" : "rounded-lg border border-line bg-white p-3")}>
      <span className="text-slate-500">{label}</span>
      <span className="font-semibold text-ink">{value}</span>
    </div>
  );
}

function OrgNode({ employee, employees }: { employee: Employee; employees: Employee[] }) {
  const children = employees.filter((person) => person.managerId === employee.id);
  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-line bg-white p-3">
        <EmployeeMini employee={employee} />
      </div>
      {children.length > 0 && (
        <div className="ml-4 space-y-3 border-l border-line pl-4">
          {children.map((child) => (
            <OrgNode key={child.id} employee={child} employees={employees} />
          ))}
        </div>
      )}
    </div>
  );
}

function ApprovalItem({
  title,
  detail,
  note,
  onApprove,
  onReject
}: {
  title: string;
  detail: string;
  note: string;
  onApprove: () => void;
  onReject: () => void;
}) {
  return (
    <div className="rounded-lg border border-line bg-white p-3">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="font-semibold">{title}</p>
          <p className="text-sm text-slate-500">{detail}</p>
          <p className="mt-2 text-sm text-slate-600">{note}</p>
        </div>
        <div className="flex gap-2">
          <IconButton label="Approve" onClick={onApprove}>
            <Check className="h-4 w-4 text-pine" />
          </IconButton>
          <IconButton label="Reject" onClick={onReject}>
            <X className="h-4 w-4 text-coral" />
          </IconButton>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-line bg-white p-3">
      <div>
        <p className="font-semibold">{label}</p>
        <p className="text-sm text-slate-500">{checked ? "Manager approval required" : "Auto-approve on submit"}</p>
      </div>
      <button
        type="button"
        aria-pressed={checked}
        onClick={() => onChange(!checked)}
        className={cn("relative h-7 w-12 rounded-full transition", checked ? "bg-pine" : "bg-slate-300")}
      >
        <span className={cn("absolute top-1 h-5 w-5 rounded-full bg-white transition", checked ? "left-6" : "left-1")} />
      </button>
    </div>
  );
}

function RowsOrEmpty({ children, empty }: { children: React.ReactNode; empty: string }) {
  if (!children || (Array.isArray(children) && children.length === 0)) {
    return <EmptyState label={empty} />;
  }
  return <div className="space-y-2">{children}</div>;
}

function EmptyState({ label, actionLabel, onAction }: { label: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <div className="rounded-lg border border-dashed border-line bg-mist p-6 text-center text-sm text-slate-500">
      <p>{label}</p>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className="mt-3 h-9 rounded-md bg-pine px-3 text-sm font-semibold text-white">
          {actionLabel}
        </button>
      )}
    </div>
  );
}

function EmptyWorkflow({
  icon: Icon,
  title,
  detail,
  actionLabel,
  onAction
}: {
  icon: React.ElementType;
  title: string;
  detail: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <section className="rounded-lg border border-line bg-white p-8 text-center shadow-soft">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-skywash text-sky-800">
        <Icon className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-2xl font-semibold">{title}</h2>
      <p className="mx-auto mt-2 max-w-2xl text-slate-600">{detail}</p>
      <Button className="mt-5" icon={Settings} onClick={onAction}>
        {actionLabel}
      </Button>
    </section>
  );
}

function SetupStep({ icon: Icon, title, detail }: { icon: React.ElementType; title: string; detail: string }) {
  return (
    <div className="flex gap-3 rounded-lg border border-line bg-mist p-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-white text-pine">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-slate-500">{detail}</p>
      </div>
    </div>
  );
}

function ListBlock({ items, empty }: { items: Array<{ id: string; title: string; detail: string }>; empty: string }) {
  return (
    <div className="mt-4 space-y-2">
      {items.length === 0 && <EmptyState label={empty} />}
      {items.map((item) => (
        <div key={item.id} className="rounded-lg border border-line bg-white p-3">
          <p className="font-semibold">{item.title}</p>
          <p className="text-sm text-slate-500">{item.detail}</p>
        </div>
      ))}
    </div>
  );
}

function LoadingScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-mist text-ink">
      <div className="rounded-lg border border-line bg-white p-5 shadow-soft">
        <BrandBlock />
        <p className="mt-4 text-sm text-slate-500">Loading organization workspace...</p>
      </div>
    </main>
  );
}

function employeeName(employees: Employee[], employeeId: string) {
  return employees.find((employee) => employee.id === employeeId)?.fullName ?? "Unknown employee";
}

function createId(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}
