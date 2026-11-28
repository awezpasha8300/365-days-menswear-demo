
import { useState, type FormEvent } from "react";
import "./login.css";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed.");
      }

      localStorage.setItem("adminToken", data.token);
      localStorage.setItem("adminDetails", JSON.stringify(data.admin));

      window.location.href = "/admin";
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-page">

      <section className="admin-login-visual">
        <div className="admin-login-visual-brand">365 DAYS</div>

        <div className="admin-login-visual-caption">
          <span>THE ART OF MENSWEAR</span>
          <h1>Style Beyond<br />Every Season.</h1>
          <p>
            A refined space to manage your store,
            collections and business.
          </p>
        </div>

        <small>365 DAYS · PREMIUM MENSWEAR</small>
      </section>

      <section className="admin-login-panel">
        <form className="admin-login-card" onSubmit={handleLogin}>

          <p className="admin-login-subtitle">
            365 DAYS / STORE MANAGEMENT
          </p>

          <div className="admin-login-heading">
            <span>WELCOME BACK</span>
            <h1>Admin Login</h1>
            <p>Sign in to access your store dashboard.</p>
          </div>

          <label htmlFor="admin-email">EMAIL ADDRESS</label>
          <input
            id="admin-email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label htmlFor="admin-password">PASSWORD</label>
          <input
            id="admin-password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && <p className="admin-login-error">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "SIGNING IN..." : "SIGN IN TO DASHBOARD"}
          </button>

          <small>SECURE ADMIN ACCESS · 365 DAYS</small>
        </form>
      </section>

    </div>
  );
}
