export type Role = "employee" | "manager" | "admin";

export type TimesheetStatus = "draft" | "submitted" | "approved" | "rejected";

export type LeaveStatus = "pending" | "approved" | "rejected" | "cancelled";

export type LeaveDuration = "full" | "half";

export type Company = {
  id: string;
  name: string;
  country: string;
  timezone: string;
  workWeek: string[];
  defaultAnnualLeave: number;
};

export type Employee = {
  id: string;
  profileId: string;
  companyId: string;
  fullName: string;
  email: string;
  role: Role;
  title: string;
  department: string;
  team: string;
  managerId: string | null;
  location: string;
  startDate: string;
  weeklyHours: number;
  avatar: string;
};

export type TimeEntry = {
  id: string;
  employeeId: string;
  date: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  notes: string;
};

export type TimesheetPeriod = {
  id: string;
  employeeId: string;
  periodType: "week" | "month";
  startDate: string;
  endDate: string;
  status: TimesheetStatus;
  submittedAt?: string;
  approvedAt?: string;
};

export type LeaveRequest = {
  id: string;
  employeeId: string;
  type: "Vacation" | "Sick" | "Personal";
  startDate: string;
  endDate: string;
  duration: LeaveDuration;
  days: number;
  status: LeaveStatus;
  requestedAt: string;
  managerId: string;
  note: string;
};

export type LeaveBalance = {
  employeeId: string;
  year: number;
  annualAllowance: number;
  approvedDays: number;
  pendingDays: number;
};

export type ApprovalPolicy = {
  leaveRequests: boolean;
  weeklyTimesheets: boolean;
  monthlyTimesheets: boolean;
};

export type CompanyHoliday = {
  id: string;
  name: string;
  date: string;
};

export type Department = {
  id: string;
  companyId: string;
  name: string;
  leadId: string | null;
};

export type Team = {
  id: string;
  companyId: string;
  name: string;
  department: string;
  leadId: string | null;
};
