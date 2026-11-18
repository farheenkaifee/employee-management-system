import { useEffect, useState } from "react";
import { Users, Files, Clock, CheckCircle } from "lucide-react";
import api from "../services/api";

const initialStats = {
  totalEmployees: 0,
  activeEmployees: 0,
  totalDocuments: 0,
  pendingLeaves: 0,
  approvedLeaves: 0,
};

const statCards = [
  { key: "totalEmployees", title: "Total Employees", icon: Users },
  { key: "activeEmployees", title: "Active Employees", icon: Users },
  { key: "totalDocuments", title: "Total Documents", icon: Files },
  { key: "pendingLeaves", title: "Pending Leaves", icon: Clock },
  { key: "approvedLeaves", title: "Approved Leaves", icon: CheckCircle },
];

export default function Dashboard() {
  const [stats, setStats] = useState(initialStats);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadStats = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await api.get("/dashboard/summary");
        const data = response.data || {};

        // Backend returns grouped objects: employees, documents and leaves.
        if (active) {
          setStats({
            totalEmployees: Number(data.employees?.total ?? data.totalEmployees ?? 0),
            activeEmployees: Number(data.employees?.active ?? data.activeEmployees ?? 0),
            totalDocuments: Number(
              ((data.documents?.pending ?? 0) +
              (data.documents?.verified ?? 0) +
              (data.documents?.rejected ?? 0)) ||
              data.totalDocuments || 0
            ),
            pendingLeaves: Number(data.leaves?.pending ?? data.pendingLeaves ?? 0),
            approvedLeaves: Number(data.leaves?.approved ?? data.approvedLeaves ?? 0),
          });
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || err.message || "Unable to load dashboard statistics.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadStats();
    return () => { active = false; };
  }, []);

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <h1>Dashboard</h1>
          <p>Overview of your employee management system.</p>
        </div>
      </div>

      {error && <div className="dashboard-error">{error}</div>}

      <div className="dashboard-stats-grid">
        {statCards.map(({ key, title, icon: Icon }) => (
          <div className="dashboard-stat-card" key={key}>
            <div className="dashboard-stat-icon"><Icon size={23} /></div>
            <div>
              <p>{title}</p>
              <h2>{loading ? "..." : stats[key].toLocaleString()}</h2>
            </div>
          </div>
        ))}
      </div>

      {!loading && stats.totalEmployees === 0 && (
        <section className="dashboard-welcome-card">
          <h2>No employee records yet</h2>
          <p>Your Admin account is stored in the Users collection, not automatically in the Employees collection. Open Employees and use “Add Employee” to create the first employee record.</p>
        </section>
      )}

      {(!loading && stats.totalEmployees > 0) && (
        <section className="dashboard-welcome-card">
          <h2>Welcome to PeopleDesk</h2>
          <p>Employee records are available. Use the sidebar to manage employees, documents and leave requests.</p>
        </section>
      )}
    </div>
  );
}
