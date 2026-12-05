import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../services/api";

const initialForm = { leaveType: "Casual", startDate: "", endDate: "", reason: "" };

function readUser() {
  try { return JSON.parse(localStorage.getItem("user") || "{}"); }
  catch { return {}; }
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric", timeZone: "UTC",
  });
}

function employeeName(leave) {
  const employee = leave.employee;
  if (employee) {
    const name = [employee.firstName, employee.lastName].filter(Boolean).join(" ");
    return name || employee.employeeId || "Employee";
  }
  return leave.appliedBy?.name || "User";
}

export default function Leaves() {
  const user = readUser();
  const role = String(user.role || "employee").toLowerCase();
  const isReviewer = role === "admin" || role === "hr";
  const [leaves, setLeaves] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadLeaves = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/leaves");
      setLeaves(Array.isArray(data?.leaves) ? data.leaves : []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load leave requests. Please try again.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadLeaves(); }, [loadLeaves]);

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((old) => ({ ...old, [name]: value }));
  };

  const submitLeave = async (event) => {
    event.preventDefault();
    setError(""); setMessage("");
    if (form.startDate < today) return setError("Leave cannot be applied for a past date.");
    if (form.endDate < form.startDate) return setError("End date cannot be earlier than start date.");
    if (!form.reason.trim()) return setError("Please enter a reason for your leave.");

    setSubmitting(true);
    try {
      const { data } = await api.post("/leaves", { ...form, reason: form.reason.trim() });
      setMessage(data.message || "Leave request submitted successfully.");
      setForm(initialForm);
      await loadLeaves();
    } catch (err) {
      setError(err.response?.data?.message || "Could not submit leave request. Please try again.");
    } finally { setSubmitting(false); }
  };

  const updateStatus = async (leaveId, status) => {
    setError(""); setMessage(""); setUpdatingId(leaveId);
    try {
      const { data } = await api.put(`/leaves/${leaveId}/review`, { status });
      setMessage(data.message || `Leave ${status.toLowerCase()} successfully.`);
      await loadLeaves();
    } catch (err) {
      setError(err.response?.data?.message || "Could not update leave status.");
    } finally { setUpdatingId(""); }
  };

  const counts = useMemo(() => ({
    total: leaves.length,
    pending: leaves.filter((item) => item.status === "Pending").length,
    approved: leaves.filter((item) => item.status === "Approved").length,
    rejected: leaves.filter((item) => item.status === "Rejected").length,
  }), [leaves]);

  const filteredLeaves = useMemo(() => {
    const query = search.trim().toLowerCase();
    return leaves.filter((leave) => {
      const matchesStatus = statusFilter === "All" || leave.status === statusFilter;
      const searchable = [employeeName(leave), leave.employee?.employeeId, leave.leaveType, leave.reason, leave.status, leave.appliedBy?.email];
      return matchesStatus && searchable.some((value) => String(value || "").toLowerCase().includes(query));
    });
  }, [leaves, search, statusFilter]);

  return (
    <div className="leaves-page">
      <div className="leaves-heading">
        <div>
          <h1>Leave Management</h1>
          <p>{isReviewer ? "Apply for your own leave and manage organisation leave requests." : "Apply for leave and track your requests."}</p>
        </div>
      </div>

      {error && <div className="leave-alert leave-error" role="alert">{error}</div>}
      {message && <div className="leave-alert leave-success" role="status">{message}</div>}

      <section className="leave-card">
        <h2>Apply for Leave</h2>
        <form className="leave-form" onSubmit={submitLeave}>
          <label>Leave Type
            <select name="leaveType" value={form.leaveType} onChange={handleChange} required>
              <option value="Casual">Casual Leave</option>
              <option value="Sick">Sick Leave</option>
              <option value="Earned">Earned Leave</option>
              <option value="Unpaid">Unpaid Leave</option>
            </select>
          </label>
          <label>Start Date
            <input type="date" name="startDate" value={form.startDate} min={today} onChange={handleChange} required />
          </label>
          <label>End Date
            <input type="date" name="endDate" value={form.endDate} min={form.startDate || today} onChange={handleChange} required />
          </label>
          <label className="leave-reason">Reason
            <textarea name="reason" value={form.reason} onChange={handleChange} rows={3} maxLength={1000} placeholder="Enter the reason for your leave" required />
          </label>
          <button type="submit" disabled={submitting}>{submitting ? "Submitting..." : "Submit Leave Request"}</button>
        </form>
      </section>

      <div className="dashboard-stats-grid leave-summary-grid">
          <div className="dashboard-stat-card"><div className="dashboard-stat-icon">📋</div><div><p>{isReviewer ? "Total Requests" : "My Requests"}</p><h2>{counts.total}</h2></div></div>
          <div className="dashboard-stat-card"><div className="dashboard-stat-icon">⌛</div><div><p>Pending</p><h2>{counts.pending}</h2></div></div>
          <div className="dashboard-stat-card"><div className="dashboard-stat-icon">✓</div><div><p>Approved</p><h2>{counts.approved}</h2></div></div>
          <div className="dashboard-stat-card"><div className="dashboard-stat-icon">✕</div><div><p>Rejected</p><h2>{counts.rejected}</h2></div></div>
      </div>

      <section className="leave-card">
        <div className="leave-list-heading">
          <h2>{isReviewer ? "Organisation Leave Requests" : "My Leave Requests"}</h2>
          <div className="leave-filters">
            <input type="search" placeholder="Search requests..." value={search} onChange={(event) => setSearch(event.target.value)} />
            <select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="All">All statuses</option><option value="Pending">Pending</option><option value="Approved">Approved</option><option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>

        {loading ? <p className="leave-muted">Loading leave requests...</p> : filteredLeaves.length === 0 ? (
          <p className="leave-muted">{error ? "Unable to retrieve leave requests." : "No leave requests found."}</p>
        ) : (
          <div className="leave-table-scroll">
            <table className="leave-table">
              <thead><tr>
                {isReviewer && <th>Applicant</th>}
                <th>Leave Type</th><th>From</th><th>To</th><th>Days</th><th>Reason</th><th>Status</th>
                {isReviewer && <th>Review</th>}
              </tr></thead>
              <tbody>{filteredLeaves.map((leave) => {
                const isOwnRequest = String(leave.appliedBy?._id || leave.appliedBy) === String(user.id || user._id);
                return <tr key={leave._id}>
                  {isReviewer && <td><strong>{employeeName(leave)}</strong><small>{leave.employee?.employeeId || leave.appliedBy?.role || ""}</small></td>}
                  <td>{leave.leaveType} Leave</td><td>{formatDate(leave.startDate)}</td><td>{formatDate(leave.endDate)}</td>
                  <td>{leave.totalDays || (Math.round((new Date(leave.endDate) - new Date(leave.startDate)) / 86400000) + 1)}</td>
                  <td>{leave.reason || "—"}</td>
                  <td><span className={`leave-status leave-status-${String(leave.status || "pending").toLowerCase()}`}>{leave.status || "Pending"}</span>
                    {leave.reviewRemarks && <small>Remarks: {leave.reviewRemarks}</small>}
                  </td>
                  {isReviewer && <td>{leave.status === "Pending" && !isOwnRequest ? (
                    <div className="leave-actions">
                      <button type="button" disabled={updatingId === leave._id} onClick={() => updateStatus(leave._id, "Approved")}>{updatingId === leave._id ? "Saving..." : "Approve"}</button>
                      <button type="button" className="leave-reject-btn" disabled={updatingId === leave._id} onClick={() => updateStatus(leave._id, "Rejected")}>Reject</button>
                    </div>
                  ) : isOwnRequest && leave.status === "Pending" ? "Your request" : leave.reviewedBy?.name ? `Reviewed by ${leave.reviewedBy.name}` : "—"}</td>}
                </tr>;
              })}</tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
