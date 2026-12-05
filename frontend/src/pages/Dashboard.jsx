
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Files,
  Clock,
  CheckCircle,
  CalendarDays,
  CalendarPlus,
  UserRound,
  FileCheck,
  FileClock,
  XCircle,
  BriefcaseBusiness,
  ArrowRight,
} from "lucide-react";
import api from "../services/api";

const initialStats = {
  totalEmployees: 0,
  activeEmployees: 0,
  totalDocuments: 0,
  pendingLeaves: 0,
  approvedLeaves: 0,
  attendanceToday: 0,
};

const hrStatCards = [
  { key: "totalEmployees", title: "Total Employees", icon: Users },
  { key: "activeEmployees", title: "Active Employees", icon: Users },
  { key: "totalDocuments", title: "Total Documents", icon: Files },
  { key: "pendingLeaves", title: "Pending Leaves", icon: Clock },
  { key: "approvedLeaves", title: "Approved Leaves", icon: CheckCircle },
];

const adminStatCards = [
  ...hrStatCards,
  {
    key: "attendanceToday",
    title: "Today's Attendance",
    icon: CalendarDays,
  },
];

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    return {};
  }
};

const getEmployeeName = (employee, user) => {
  const name = [employee?.firstName, employee?.lastName]
    .filter(Boolean)
    .join(" ");

  return name || user?.name || "Employee";
};

const getDocumentStatusStyle = (status) => {
  const styles = {
    Verified: { background: "#dcfce7", color: "#166534" },
    Pending: { background: "#fef3c7", color: "#92400e" },
    Rejected: { background: "#fee2e2", color: "#991b1b" },
  };

  return styles[status] || {
    background: "#e5e7eb",
    color: "#374151",
  };
};

function StatusBadge({ status }) {
  const style = getDocumentStatusStyle(status);

  return (
    <span
      style={{
        ...style,
        padding: "5px 10px",
        borderRadius: "20px",
        fontSize: "12px",
        fontWeight: 600,
        whiteSpace: "nowrap",
      }}
    >
      {status || "Unknown"}
    </span>
  );
}

function DashboardStatCard({ title, value, icon: Icon }) {
  return (
    <div className="dashboard-stat-card">
      <div className="dashboard-stat-icon">
        <Icon size={23} />
      </div>
      <div>
        <p>{title}</p>
        <h2>{Number(value || 0).toLocaleString()}</h2>
      </div>
    </div>
  );
}

// SHARED STYLES
const attendanceCellStyle = {
  padding: "13px 12px",
  borderBottom: "1px solid #edf0f4",
  color: "#334155",
  whiteSpace: "nowrap",
};

const attendanceInputStyle = {
  display: "block",
  width: "100%",
  padding: "10px",
  marginTop: "7px",
  border: "1px solid #cbd5e1",
  borderRadius: "6px",
  boxSizing: "border-box",
  fontSize: "14px",
};

const linkButtonStyle = {
  border: "none",
  background: "transparent",
  color: "#2563eb",
  display: "flex",
  alignItems: "center",
  gap: "5px",
  cursor: "pointer",
  fontSize: "12px",
  fontWeight: 600,
};

const mutedStyle = {
  color: "#64748b",
  fontSize: "13px",
};

// EMPLOYEE DASHBOARD
function EmployeeDashboard({ user, data, loading, error, navigate }) {
  const employee = data?.employee;
  const leaves = data?.leaves || {};
  const documents = data?.documents || {};
  const attendance = data?.attendance || {};

  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [attendanceLoading, setAttendanceLoading] = useState(true);
  const [attendanceError, setAttendanceError] = useState("");
  const [attendanceMonth, setAttendanceMonth] = useState("");

  const employeeName = getEmployeeName(employee, user);

  // Load employee's own attendance
  useEffect(() => {
    let active = true;

    const loadMyAttendance = async () => {
      try {
        setAttendanceLoading(true);
        setAttendanceError("");

        const response = await api.get("/attendance/my-attendance");

        if (active) {
          setAttendanceRecords(response.data?.attendance || []);
          setAttendanceMonth(response.data?.month || "Current month");
        }
      } catch (err) {
        if (active) {
          setAttendanceError(
            err.response?.data?.message ||
            "Unable to load your attendance."
          );
        }
      } finally {
        if (active) setAttendanceLoading(false);
      }
    };

    loadMyAttendance();

    return () => {
      active = false;
    };
  }, []);

  const attendanceCards = [
    {
      label: "Present",
      value: attendance.present || 0,
      color: "#15803d",
      icon: CheckCircle,
    },
    {
      label: "Absent",
      value: attendance.absent || 0,
      color: "#dc2626",
      icon: XCircle,
    },
    {
      label: "Half Day",
      value: attendance.halfDay || 0,
      color: "#d97706",
      icon: Clock,
    },
    {
      label: "On Leave",
      value: attendance.leave || 0,
      color: "#2563eb",
      icon: CalendarDays,
    },
  ];

  const quickActions = [
    {
      title: "Apply Leave",
      description: "Submit a new leave request",
      icon: CalendarPlus,
      path: "/leaves",
      color: "#2563eb",
    },
    {
      title: "My Documents",
      description: "Upload and check document verification",
      icon: FileCheck,
      path: "/documents",
      color: "#7c3aed",
    },
  ];

  return (
    <div className="dashboard-page">
      <div
        style={{
          background: "linear-gradient(120deg, #16355d, #245783)",
          borderRadius: "16px",
          padding: "28px",
          color: "#ffffff",
          marginBottom: "24px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          <div>
            <p style={{ margin: "0 0 8px", color: "#cbdced" }}>
              EMPLOYEE WORKSPACE
            </p>

            <h1 style={{ margin: "0 0 8px", fontSize: "28px" }}>
              Welcome back, {employeeName}! 👋
            </h1>

            <p style={{ margin: 0, color: "#d9e5f2" }}>
              Here's your personal work overview.
            </p>

            {employee && (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "16px",
                  marginTop: "18px",
                  fontSize: "13px",
                  color: "#e3edf7",
                }}
              >
                <span>
                  <BriefcaseBusiness
                    size={14}
                    style={{ verticalAlign: "middle", marginRight: "5px" }}
                  />
                  {employee.department || "Department not assigned"}
                </span>

                <span>
                  <UserRound
                    size={14}
                    style={{ verticalAlign: "middle", marginRight: "5px" }}
                  />
                  {employee.designation || "Employee"}
                </span>

                <span>Employee ID: {employee.employeeId}</span>
              </div>
            )}
          </div>

          <div
            style={{
              background: "#ffffff20",
              borderRadius: "12px",
              padding: "14px",
            }}
          >
            <UserRound size={36} color="#ffffff" />
          </div>
        </div>
      </div>

      {error && <div className="dashboard-error">{error}</div>}

      {!loading && !data?.profileExists && (
        <div className="dashboard-welcome-card">
          <h2>Employee profile not linked</h2>
          <p>
            Your leave requests can still be displayed, but your documents
            and attendance need an Employee profile linked to your account.
            Please contact HR to complete your employee profile.
          </p>
        </div>
      )}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          margin: "24px 0 14px",
        }}
      >
        <h2 style={{ fontSize: "19px", margin: 0 }}>My Overview</h2>
        <span style={{ color: "#64748b", fontSize: "13px" }}>
          Personal statistics
        </span>
      </div>

      <div className="dashboard-stats-grid">
        <DashboardStatCard
          title="Pending Leaves"
          value={loading ? 0 : leaves.pending || 0}
          icon={Clock}
        />

        <DashboardStatCard
          title="Approved Leaves"
          value={loading ? 0 : leaves.approved || 0}
          icon={CheckCircle}
        />

        <DashboardStatCard
          title="My Documents"
          value={loading ? 0 : documents.total || 0}
          icon={Files}
        />

        <DashboardStatCard
          title="Pending Documents"
          value={loading ? 0 : documents.pending || 0}
          icon={FileClock}
        />
      </div>

      <h2 style={{ fontSize: "19px", margin: "28px 0 14px" }}>
        Quick Actions
      </h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: "16px",
        }}
      >
        {quickActions.map((action) => {
          const Icon = action.icon;

          return (
            <button
              key={action.title}
              type="button"
              onClick={() => navigate(action.path)}
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "12px",
                padding: "18px",
                textAlign: "left",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "14px",
                color: "#1e293b",
              }}
            >
              <span
                style={{
                  background: `${action.color}15`,
                  color: action.color,
                  padding: "12px",
                  borderRadius: "10px",
                }}
              >
                <Icon size={23} />
              </span>

              <span style={{ flex: 1 }}>
                <strong style={{ display: "block", fontSize: "14px" }}>
                  {action.title}
                </strong>
                <small style={{ color: "#64748b" }}>
                  {action.description}
                </small>
              </span>

              <ArrowRight size={17} color="#94a3b8" />
            </button>
          );
        })}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "20px",
          marginTop: "28px",
        }}
      >
        <section
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "20px",
            minWidth: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "18px",
            }}
          >
            <h3 style={{ margin: 0, fontSize: "16px" }}>
              My Recent Leave Requests
            </h3>
            <button
              onClick={() => navigate("/leaves")}
              style={linkButtonStyle}
            >
              View All <ArrowRight size={14} />
            </button>
          </div>

          {loading ? (
            <p style={mutedStyle}>Loading leave requests...</p>
          ) : leaves.recent?.length ? (
            <div style={{ overflowX: "auto" }}>
              {leaves.recent.map((leave) => (
                <div
                  key={leave._id}
                  style={{
                    padding: "13px 0",
                    borderBottom: "1px solid #edf0f4",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "10px",
                      alignItems: "center",
                    }}
                  >
                    <strong style={{ fontSize: "14px" }}>
                      {leave.leaveType} Leave
                    </strong>
                    <StatusBadge status={leave.status} />
                  </div>

                  <p style={{ ...mutedStyle, margin: "7px 0 0" }}>
                    {formatDate(leave.startDate)} – {formatDate(leave.endDate)}
                    {leave.totalDays ? ` · ${leave.totalDays} day(s)` : ""}
                  </p>

                  {leave.reviewRemarks && (
                    <p style={{ fontSize: "12px", color: "#64748b" }}>
                      Remarks: {leave.reviewRemarks}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p style={mutedStyle}>
              You haven't submitted any leave requests yet.
            </p>
          )}
        </section>

        <section
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "20px",
            minWidth: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "18px",
            }}
          >
            <h3 style={{ margin: 0, fontSize: "16px" }}>
              My Document Verification
            </h3>
            <button
              onClick={() => navigate("/documents")}
              style={linkButtonStyle}
            >
              View All <ArrowRight size={14} />
            </button>
          </div>

          {loading ? (
            <p style={mutedStyle}>Loading documents...</p>
          ) : documents.recent?.length ? (
            documents.recent.map((document) => (
              <div
                key={document._id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "10px",
                  padding: "13px 0",
                  borderBottom: "1px solid #edf0f4",
                }}
              >
                <div>
                  <strong style={{ fontSize: "14px" }}>
                    {document.documentName}
                  </strong>
                  <p style={{ ...mutedStyle, margin: "5px 0 0" }}>
                    {document.documentType}
                  </p>
                </div>
                <StatusBadge status={document.status} />
              </div>
            ))
          ) : (
            <p style={mutedStyle}>No documents uploaded yet.</p>
          )}
        </section>
      </div>

      <section
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
          padding: "20px",
          marginTop: "22px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "8px",
            marginBottom: "18px",
          }}
        >
          <h3 style={{ margin: 0, fontSize: "16px" }}>
            My Monthly Attendance
          </h3>
          <span style={{ color: "#64748b", fontSize: "13px" }}>
            {attendance.month || "Current month"}
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))",
            gap: "12px",
          }}
        >
          {attendanceCards.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                style={{
                  background: "#f8fafc",
                  borderRadius: "10px",
                  padding: "16px",
                }}
              >
                <Icon size={20} color={item.color} />
                <h2 style={{ margin: "10px 0 4px", color: item.color }}>
                  {loading ? "..." : item.value}
                </h2>
                <span style={{ color: "#64748b", fontSize: "13px" }}>
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>

        <p style={{ ...mutedStyle, marginBottom: 0 }}>
          Attendance figures are based on records for the current month.
        </p>
      </section>

      <section
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
          padding: "20px",
          marginTop: "22px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
            marginBottom: "18px",
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: "16px" }}>
              My Attendance History
            </h3>
            <p style={{ ...mutedStyle, margin: "5px 0 0" }}>
              Daily attendance records for {attendanceMonth || "this month"}
            </p>
          </div>

          <span
            style={{
              background: "#eff6ff",
              color: "#2563eb",
              padding: "7px 12px",
              borderRadius: "20px",
              fontSize: "12px",
              fontWeight: 600,
            }}
          >
            View Only
          </span>
        </div>

        {attendanceLoading ? (
          <p style={mutedStyle}>Loading attendance records...</p>
        ) : attendanceError ? (
          <p style={{ color: "#dc2626", fontSize: "13px" }}>
            {attendanceError}
          </p>
        ) : attendanceRecords.length === 0 ? (
          <div
            style={{
              padding: "28px 12px",
              textAlign: "center",
              background: "#f8fafc",
              borderRadius: "10px",
            }}
          >
            <CalendarDays size={30} color="#94a3b8" />
            <p style={{ fontWeight: 600, color: "#334155" }}>
              No attendance records found
            </p>
            <p style={mutedStyle}>
              Your attendance records will appear here once HR marks them.
            </p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                minWidth: "600px",
                fontSize: "13px",
              }}
            >
              <thead>
                <tr style={{ background: "#f8fafc", textAlign: "left" }}>
                  {["Date", "Check In", "Check Out", "Status", "Remarks"].map(
                    (heading) => (
                      <th
                        key={heading}
                        style={{
                          padding: "13px 12px",
                          color: "#64748b",
                          fontWeight: 600,
                          borderBottom: "1px solid #e2e8f0",
                        }}
                      >
                        {heading}
                      </th>
                    )
                  )}
                </tr>
              </thead>

              <tbody>
                {attendanceRecords.map((record) => (
                  <tr key={record._id}>
                    <td style={attendanceCellStyle}>
                      {formatDate(record.date)}
                    </td>

                    <td style={attendanceCellStyle}>
                      {record.checkIn
                        ? new Date(record.checkIn).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "—"}
                    </td>

                    <td style={attendanceCellStyle}>
                      {record.checkOut
                        ? new Date(record.checkOut).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "—"}
                    </td>

                    <td style={attendanceCellStyle}>
                      <StatusBadge status={record.status} />
                    </td>

                    <td style={attendanceCellStyle}>
                      {record.remarks || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

// MAIN DASHBOARD
export default function Dashboard() {
  const navigate = useNavigate();
  const user = getStoredUser();
  const role = String(user.role || "").toLowerCase();

  const [stats, setStats] = useState(initialStats);
  const [employeeData, setEmployeeData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // HR attendance states
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [attendanceError, setAttendanceError] = useState("");

  const [employees, setEmployees] = useState([]);
  const [showAttendanceForm, setShowAttendanceForm] = useState(false);
  const [attendanceSaving, setAttendanceSaving] = useState(false);
  const [attendanceFormError, setAttendanceFormError] = useState("");

  const [attendanceForm, setAttendanceForm] = useState({
    employeeId: "",
    date: new Date().toISOString().split("T")[0],
    checkIn: "",
    checkOut: "",
    status: "Present",
    remarks: "",
  });

  // LOAD DASHBOARD DATA
  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        if (role === "employee") {
          const response = await api.get("/dashboard/employee-summary");

          if (active) {
            setEmployeeData(response.data || {});
          }

          return;
        }

        if (role === "admin" || role === "hr") {
          const response = await api.get("/dashboard/summary");
          const data = response.data || {};

          if (active) {
            setStats({
              totalEmployees: Number(data.employees?.total ?? 0),
              activeEmployees: Number(data.employees?.active ?? 0),
              totalDocuments: Number(
                (data.documents?.pending ?? 0) +
                (data.documents?.verified ?? 0) +
                (data.documents?.rejected ?? 0)
              ),
              pendingLeaves: Number(data.leaves?.pending ?? 0),
              approvedLeaves: Number(data.leaves?.approved ?? 0),
              attendanceToday: Number(data.attendance?.today ?? 0),
            });
          }

          return;
        }

        if (active) {
          setError(
            "Your account has an invalid role. Please contact the administrator."
          );
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
            err.message ||
            "Unable to load dashboard."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboard();

    return () => {
      active = false;
    };
  }, [role]);

  // LOAD ALL ATTENDANCE RECORDS
  useEffect(() => {
    if (role !== "hr" && role !== "admin") return;

    let active = true;

    const loadAttendance = async () => {
      try {
        setAttendanceLoading(true);
        setAttendanceError("");

        const response = await api.get("/attendance");

        const records = Array.isArray(response.data)
          ? response.data
          : response.data?.attendance ||
            response.data?.records ||
            [];

        if (active) {
          setAttendanceRecords(records);
        }
      } catch (err) {
        if (active) {
          setAttendanceError(
            err.response?.data?.message ||
            "Unable to load attendance records."
          );
        }
      } finally {
        if (active) setAttendanceLoading(false);
      }
    };

    loadAttendance();

    return () => {
      active = false;
    };
  }, [role]);

  // LOAD ACTIVE EMPLOYEES
  useEffect(() => {
    if (role !== "hr" && role !== "admin") return;

    let active = true;

    const loadEmployees = async () => {
      try {
        const response = await api.get("/employees");

        if (active) {
          const employeeList = response.data?.employees || [];

          setEmployees(
            employeeList.filter(
              (employee) => employee.employmentStatus === "Active"
            )
          );
        }
      } catch (err) {
        if (active) {
          setAttendanceFormError(
            err.response?.data?.message ||
            "Unable to load employees."
          );
        }
      }
    };

    loadEmployees();

    return () => {
      active = false;
    };
  }, [role]);

  // MARK ATTENDANCE
  const handleMarkAttendance = async (e) => {
    e.preventDefault();
    setAttendanceFormError("");

    if (!attendanceForm.employeeId || !attendanceForm.date) {
      setAttendanceFormError("Please select an employee and date.");
      return;
    }

    try {
      setAttendanceSaving(true);

      const dateValue = new Date(
        `${attendanceForm.date}T00:00:00`
      ).toISOString();

      const checkInValue = attendanceForm.checkIn
        ? new Date(
            `${attendanceForm.date}T${attendanceForm.checkIn}:00`
          ).toISOString()
        : null;

      const checkOutValue = attendanceForm.checkOut
        ? new Date(
            `${attendanceForm.date}T${attendanceForm.checkOut}:00`
          ).toISOString()
        : null;

      await api.post("/attendance", {
        employeeId: attendanceForm.employeeId,
        date: dateValue,
        checkIn: checkInValue,
        checkOut: checkOutValue,
        status: attendanceForm.status,
        remarks: attendanceForm.remarks,
      });

      const response = await api.get("/attendance");

      setAttendanceRecords(response.data?.attendance || []);

      setAttendanceForm({
        employeeId: "",
        date: new Date().toISOString().split("T")[0],
        checkIn: "",
        checkOut: "",
        status: "Present",
        remarks: "",
      });

      setShowAttendanceForm(false);
      setAttendanceFormError("");
    } catch (err) {
      setAttendanceFormError(
        err.response?.data?.message ||
        "Unable to mark attendance. Please try again."
      );
    } finally {
      setAttendanceSaving(false);
    }
  };

  if (role === "employee") {
    return (
      <EmployeeDashboard
        user={user}
        data={employeeData}
        loading={loading}
        error={error}
        navigate={navigate}
      />
    );
  }

  if (role !== "admin" && role !== "hr") {
    return (
      <div className="dashboard-page">
        <div className="dashboard-error">
          {error || "Invalid user role."}
        </div>
      </div>
    );
  }

  const isAdmin = role === "admin";
  const cards = isAdmin ? adminStatCards : hrStatCards;

  const todayKey = new Date().toDateString();

  const todayAttendanceRecords = attendanceRecords.filter(
    (record) => new Date(record.date).toDateString() === todayKey
  );

  const todayPresent = todayAttendanceRecords.filter(
    (record) => record.status === "Present"
  ).length;

  const todayAbsent = todayAttendanceRecords.filter(
    (record) => record.status === "Absent"
  ).length;

  const todayHalfDay = todayAttendanceRecords.filter(
    (record) => record.status === "Half Day"
  ).length;

  const todayLeave = todayAttendanceRecords.filter(
    (record) => record.status === "Leave"
  ).length;

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <h1>Dashboard</h1>
          <p>
            {isAdmin
              ? "Company-wide overview and administration."
              : "Overview of your employee management system."}
          </p>
        </div>
      </div>

      {error && <div className="dashboard-error">{error}</div>}

      <div className="dashboard-stats-grid">
        {cards.map(({ key, title, icon }) => (
          <DashboardStatCard
            key={key}
            title={title}
            value={loading ? 0 : stats[key]}
            icon={icon}
          />
        ))}
      </div>

      {!loading && stats.totalEmployees === 0 && (
        <section className="dashboard-welcome-card">
          <h2>No employee records yet</h2>
          <p>
            Your Admin account is stored in the Users collection, not
            automatically in the Employees collection. Open Employees
            and use "Add Employee" to create the first employee record.
          </p>
        </section>
      )}

      {!loading && stats.totalEmployees > 0 && (
        <section className="dashboard-welcome-card">
          <h2>
            {isAdmin ? "Welcome to PeopleDesk Admin" : "Welcome to PeopleDesk"}
          </h2>
          <p>
            {isAdmin
              ? "Manage users, employee records, documents, leave requests and company-wide operations."
              : "Employee records are available. Use the sidebar to manage employees, documents and leave requests."}
          </p>

          {isAdmin && (
            <button
              type="button"
              onClick={() => navigate("/users")}
              style={{
                marginTop: "12px",
                padding: "10px 16px",
                border: "none",
                borderRadius: "7px",
                background: "#16355d",
                color: "#ffffff",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Users size={16} />
              Manage Users
            </button>
          )}
        </section>
      )}

      {/* HR ATTENDANCE OVERVIEW */}
      {!isAdmin && (
        <section
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "22px",
            marginTop: "22px",
          }}
        >
          {/* HEADING AND BUTTON */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
              marginBottom: "20px",
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: "19px", color: "#16355d" }}>
                Attendance Overview
              </h2>
              <p style={{ ...mutedStyle, margin: "6px 0 0" }}>
                Today's employee attendance and recent records
              </p>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                flexWrap: "wrap",
              }}
            >
              <span
                style={{
                  background: "#eff6ff",
                  color: "#2563eb",
                  padding: "7px 12px",
                  borderRadius: "20px",
                  fontSize: "12px",
                  fontWeight: 600,
                }}
              >
                {formatDate(new Date())}
              </span>

              <button
                type="button"
                onClick={() => {
                  setAttendanceFormError("");
                  setShowAttendanceForm((previous) => !previous);
                }}
                style={{
                  background: "#16355d",
                  color: "#fff",
                  border: "none",
                  padding: "10px 16px",
                  borderRadius: "7px",
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                {showAttendanceForm ? "Close Form" : "+ Mark Attendance"}
              </button>
            </div>
          </div>

          {/* MARK ATTENDANCE FORM - OUTSIDE HEADING FLEX */}
          {showAttendanceForm && (
            <form
              onSubmit={handleMarkAttendance}
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                padding: "22px",
                marginBottom: "22px",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "16px",
              }}
            >
              <div>
                <label
                  style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}
                >
                  Employee
                </label>
                <select
                  required
                  value={attendanceForm.employeeId}
                  onChange={(e) =>
                    setAttendanceForm({
                      ...attendanceForm,
                      employeeId: e.target.value,
                    })
                  }
                  style={attendanceInputStyle}
                >
                  <option value="">Select Employee</option>
                  {employees.map((employee) => (
                    <option key={employee._id} value={employee._id}>
                      {employee.employeeId} - {employee.firstName} {employee.lastName}
                    </option>
                  ))}
                </select>

                {employees.length === 0 && (
                  <small style={{ color: "#dc2626" }}>
                    No active employees available.
                  </small>
                )}
              </div>

              <div>
                <label
                  style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}
                >
                  Date
                </label>
                <input
                  type="date"
                  required
                  value={attendanceForm.date}
                  onChange={(e) =>
                    setAttendanceForm({
                      ...attendanceForm,
                      date: e.target.value,
                    })
                  }
                  style={attendanceInputStyle}
                />
              </div>

              <div>
                <label
                  style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}
                >
                  Check In
                </label>
                <input
                  type="time"
                  value={attendanceForm.checkIn}
                  onChange={(e) =>
                    setAttendanceForm({
                      ...attendanceForm,
                      checkIn: e.target.value,
                    })
                  }
                  style={attendanceInputStyle}
                />
              </div>

              <div>
                <label
                  style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}
                >
                  Check Out
                </label>
                <input
                  type="time"
                  value={attendanceForm.checkOut}
                  onChange={(e) =>
                    setAttendanceForm({
                      ...attendanceForm,
                      checkOut: e.target.value,
                    })
                  }
                  style={attendanceInputStyle}
                />
              </div>

              <div>
                <label
                  style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}
                >
                  Status
                </label>
                <select
                  value={attendanceForm.status}
                  onChange={(e) =>
                    setAttendanceForm({
                      ...attendanceForm,
                      status: e.target.value,
                    })
                  }
                  style={attendanceInputStyle}
                >
                  <option value="Present">Present</option>
                  <option value="Absent">Absent</option>
                  <option value="Half Day">Half Day</option>
                  <option value="Leave">Leave</option>
                </select>
              </div>

              <div>
                <label
                  style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}
                >
                  Remarks
                </label>
                <input
                  type="text"
                  placeholder="Optional remarks"
                  value={attendanceForm.remarks}
                  onChange={(e) =>
                    setAttendanceForm({
                      ...attendanceForm,
                      remarks: e.target.value,
                    })
                  }
                  style={attendanceInputStyle}
                />
              </div>

              {attendanceFormError && (
                <p
                  style={{
                    color: "#dc2626",
                    gridColumn: "1 / -1",
                    margin: 0,
                    fontSize: "13px",
                  }}
                >
                  {attendanceFormError}
                </p>
              )}

              <div
                style={{
                  gridColumn: "1 / -1",
                  display: "flex",
                  justifyContent: "flex-end",
                }}
              >
                <button
                  type="submit"
                  disabled={attendanceSaving || employees.length === 0}
                  style={{
                    background: "#16355d",
                    color: "#fff",
                    border: "none",
                    padding: "11px 22px",
                    borderRadius: "7px",
                    cursor:
                      attendanceSaving || employees.length === 0
                        ? "not-allowed"
                        : "pointer",
                    opacity:
                      attendanceSaving || employees.length === 0 ? 0.6 : 1,
                    fontWeight: 600,
                  }}
                >
                  {attendanceSaving ? "Saving..." : "Save Attendance"}
                </button>
              </div>
            </form>
          )}

          {attendanceError && (
            <div className="dashboard-error">{attendanceError}</div>
          )}

          {/* TODAY'S ATTENDANCE STATS */}
          <div className="dashboard-stats-grid">
            {[
              {
                title: "Marked Today",
                value: todayAttendanceRecords.length,
                color: "#16355d",
                icon: Users,
              },
              {
                title: "Present",
                value: todayPresent,
                color: "#15803d",
                icon: CheckCircle,
              },
              {
                title: "Absent",
                value: todayAbsent,
                color: "#dc2626",
                icon: XCircle,
              },
              {
                title: "Half Day",
                value: todayHalfDay,
                color: "#d97706",
                icon: Clock,
              },
              {
                title: "On Leave",
                value: todayLeave,
                color: "#2563eb",
                icon: CalendarDays,
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div key={item.title} className="dashboard-stat-card">
                  <div
                    className="dashboard-stat-icon"
                    style={{ color: item.color }}
                  >
                    <Icon size={23} />
                  </div>
                  <div>
                    <p>{item.title}</p>
                    <h2>
                      {attendanceLoading ? "..." : item.value.toLocaleString()}
                    </h2>
                  </div>
                </div>
              );
            })}
          </div>

          {/* RECENT ATTENDANCE TABLE */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              margin: "26px 0 14px",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <h3 style={{ margin: 0, fontSize: "16px" }}>
              Recent Attendance Records
            </h3>
            <span style={{ ...mutedStyle, margin: 0 }}>
              Latest 10 records
            </span>
          </div>

          {attendanceLoading ? (
            <p style={mutedStyle}>Loading attendance records...</p>
          ) : attendanceRecords.length === 0 ? (
            <div
              style={{
                padding: "28px 12px",
                textAlign: "center",
                background: "#f8fafc",
                borderRadius: "10px",
              }}
            >
              <CalendarDays size={30} color="#94a3b8" />
              <p style={{ fontWeight: 600, color: "#334155" }}>
                No attendance records found
              </p>
              <p style={mutedStyle}>
                Attendance records will appear here once HR marks them.
              </p>
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  minWidth: "750px",
                  fontSize: "13px",
                }}
              >
                <thead>
                  <tr style={{ background: "#f8fafc", textAlign: "left" }}>
                    {[
                      "Employee",
                      "Employee ID",
                      "Department",
                      "Date",
                      "Check In",
                      "Check Out",
                      "Status",
                    ].map((heading) => (
                      <th
                        key={heading}
                        style={{
                          padding: "13px 12px",
                          color: "#64748b",
                          fontWeight: 600,
                          borderBottom: "1px solid #e2e8f0",
                        }}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {attendanceRecords.slice(0, 10).map((record) => (
                    <tr key={record._id}>
                      <td style={attendanceCellStyle}>
                        {[
                          record.employee?.firstName,
                          record.employee?.lastName,
                        ]
                          .filter(Boolean)
                          .join(" ") || "—"}
                      </td>

                      <td style={attendanceCellStyle}>
                        {record.employee?.employeeId || "—"}
                      </td>

                      <td style={attendanceCellStyle}>
                        {record.employee?.department || "—"}
                      </td>

                      <td style={attendanceCellStyle}>
                        {formatDate(record.date)}
                      </td>

                      <td style={attendanceCellStyle}>
                        {record.checkIn
                          ? new Date(record.checkIn).toLocaleTimeString(
                              "en-IN",
                              {
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )
                          : "—"}
                      </td>

                      <td style={attendanceCellStyle}>
                        {record.checkOut
                          ? new Date(record.checkOut).toLocaleTimeString(
                              "en-IN",
                              {
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )
                          : "—"}
                      </td>

                      <td style={attendanceCellStyle}>
                        <StatusBadge status={record.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
