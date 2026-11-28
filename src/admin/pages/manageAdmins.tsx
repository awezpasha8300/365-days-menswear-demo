
import { useEffect, useState, type FormEvent } from "react";
import "./manageAdmins.css";

interface Admin {
  id: number;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

export default function ManageAdmins() {
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "admin",
  });

  const token = localStorage.getItem("adminToken");

  const fetchAdmins = async () => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/admins`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        setAdmins(data.admins);
      } else {
        alert(data.message || "Unable to load admins.");
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const createAdmin = async (e: FormEvent) => {
    e.preventDefault();

    if (form.password.length < 12) {
      alert("Password must contain at least 12 characters.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/create`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(form),
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        alert("Admin created successfully!");
        setForm({ name: "", email: "", password: "", role: "admin" });
        fetchAdmins();
      } else {
        alert(data.message || "Unable to create admin.");
      }
    } catch {
      alert("Server connection failed.");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (admin: Admin) => {
    const action = admin.is_active ? "deactivate" : "activate";

    if (!window.confirm(`Are you sure you want to ${action} ${admin.name}?`)) {
      return;
    }

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/admins/${admin.id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ is_active: !admin.is_active }),
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        fetchAdmins();
      } else {
        alert(data.message || "Unable to update admin.");
      }
    } catch {
      alert("Server connection failed.");
    }
  };

  return (
    <div className="manage-admins-page">
      <h2>Manage Admins</h2>
      <p>Create and manage your store management team.</p>

      <form className="manage-admin-form" onSubmit={createAdmin}>
        <h3>Create New Admin</h3>

        <label>Full Name</label>
        <input
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Enter full name"
        />

        <label>Email Address</label>
        <input
          required
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          placeholder="Enter email address"
        />

        <label>Password (Minimum 12 Characters)</label>
        <input
          required
          type="password"
          minLength={12}
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          placeholder="Create a strong password"
        />

        <label>Account Role</label>
        <select
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
        >
          <option value="admin">Admin</option>
          <option value="staff">Staff</option>
        </select>

        <button type="submit" disabled={saving}>
          {saving ? "CREATING..." : "CREATE ADMIN"}
        </button>
      </form>

      <div className="manage-admin-list">
        <h3>Existing Admin Accounts ({admins.length})</h3>

        {loading ? (
          <p>Loading admins...</p>
        ) : admins.length === 0 ? (
          <p>No admin accounts found.</p>
        ) : (
          admins.map((admin) => (
            <div className="manage-admin-card" key={admin.id}>
              <div>
                <h4>{admin.name}</h4>
                <p>{admin.email}</p>
                <small>
                  {admin.role.replace("_", " ").toUpperCase()} ·{" "}
                  {new Date(admin.created_at).toLocaleDateString("en-IN")}
                </small>
                <span className={admin.is_active ? "admin-active" : "admin-inactive"}>
                  {admin.is_active ? "ACTIVE" : "INACTIVE"}
                </span>
              </div>

              {admin.role !== "super_admin" && (
                <button
                  className={admin.is_active ? "admin-deactivate" : "admin-activate"}
                  onClick={() => toggleStatus(admin)}
                >
                  {admin.is_active ? "DEACTIVATE" : "ACTIVATE"}
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
