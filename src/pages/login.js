import { useEffect, useState } from "react";
import { useRouter } from "next/router";

export default function Login() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    document.body.classList.add("no-scroll");
    return () => document.body.classList.remove("no-scroll");
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please fill in email and password");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Login failed");
        setLoading(false);
        return;
      }

      // Always save user info to localStorage (so dashboard can read it)
      localStorage.setItem("user", JSON.stringify(data));
      
      // Optionally also save email for remember me if checkbox is checked
      if (remember) {
        localStorage.setItem("rememberedEmail", email);
      }

      // Redirect to dashboard
      router.push("/dashboard");
    } catch (err) {
      setError("An error occurred. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", width: "100%" }}>
      <div className="card" style={{ marginTop: "5vh", marginBottom: "60px" }}>
        <div className="h1">Login</div>
        <div className="h2">Welcome back — sign in to your account</div>

        <form className="form" onSubmit={handleLogin}>
          {error && <div style={{ color: "red", marginBottom: "10px", fontSize: "14px" }}>{error}</div>}

          <div className="field">
            <div className="label">Email</div>
            <div className="input">
              <input
                className="input"
                type="email"
                placeholder="you@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <div className="label">Password</div>
            <div className="input" style={{ position: "relative" }}>
              <input
                className="input"
                type={showPassword ? "text" : "password"}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="toggle-btn"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((s) => !s)}
              >
                {showPassword ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-5.25 0-9.51-3.33-11-8 1.02-3.06 3.1-5.52 5.64-6.92"/>
                    <path d="M3 3l18 18"/>
                    <path d="M9.88 9.88A3 3 0 0 0 14.12 14.12"/>
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/>
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <div className="row">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              Remember me
            </label>

            <a className="link" href="#">Forgot password?</a>
          </div>

          <button className="btn" type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <div className="card-footer">
          <div className="small" style={{ marginTop: 14 }}>
            Don't have an account? <a className="link" href="/register">Sign up</a>
          </div>
        </div>
      </div>
    </div>
  );
}