
import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000/api";

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/users`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch users");
      }

      setUsers(data.users || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const changeRole = async (userId, newRole) => {
    try {
      setSavingId(userId);
      setError("");
      setSuccess("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `${API_URL}/users/${userId}/role`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ role: newRole }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update role");
      }

      setUsers((previousUsers) =>
        previousUsers.map((user) =>
          user._id === userId
            ? { ...user, role: data.user.role }
            : user
        )
      );

      setSuccess(data.message || "Role updated successfully");
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="page-heading">
      <div>
        <span className="eyebrow">ADMINISTRATION</span>
        <h1>User Management</h1>
        <p>View registered users and manage their access roles.</p>
      </div>

      <div style={{ marginTop: "24px" }}>
        {error && (
          <div style={{ color: "#c62828", marginBottom: "12px" }}>
            {error}
          </div>
        )}

        {success && (
          <div style={{ color: "#237a45", marginBottom: "12px" }}>
            {success}
          </div>
        )}

        {loading ? (
          <p>Loading users...</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                background: "#fff",
              }}
            >
              <thead>
                <tr style={{ background: "#e9eef4", textAlign: "left" }}>
                  {["Name", "Email", "Current Role", "Account Status", "Change Role"].map(
                    (heading) => (
                      <th
                        key={heading}
                        style={{
                          padding: "14px",
                          borderBottom: "1px solid #ddd",
                        }}
                      >
                        {heading}
                      </th>
                    )
                  )}
                </tr>
              </thead>

              <tbody>
                {users.map((user) => (
                  <tr key={user._id}>
                    <td style={{ padding: "14px", borderBottom: "1px solid #eee" }}>
                      {user.name}
                    </td>

                    <td style={{ padding: "14px", borderBottom: "1px solid #eee" }}>
                      {user.email}
                    </td>

                    <td style={{ padding: "14px", borderBottom: "1px solid #eee" }}>
                      {user.role}
                    </td>

                    <td style={{ padding: "14px", borderBottom: "1px solid #eee" }}>
                      {user.accountStatus}
                    </td>

                    <td style={{ padding: "14px", borderBottom: "1px solid #eee" }}>
                      <select
                        value={user.role}
                        disabled={savingId === user._id}
                        onChange={(e) =>
                          changeRole(user._id, e.target.value)
                        }
                        style={{ padding: "8px", borderRadius: "6px" }}
                      >
                        <option value="employee">Employee</option>
                        <option value="hr">HR</option>
                        <option value="admin">Admin</option>
                      </select>

                      {savingId === user._id && (
                        <span style={{ marginLeft: "8px" }}>Saving...</span>
                      )}
                    </td>
                  </tr>
                ))}

                {users.length === 0 && (
                  <tr>
                    <td colSpan="5" style={{ padding: "20px", textAlign: "center" }}>
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
