import { useEffect, useState } from "react";
import { useRouter } from "next/router";

export default function Login() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);

  // ✅ Apply no-scroll class when login page loads
  useEffect(() => {
    document.body.classList.add("no-scroll");
    return () => document.body.classList.remove("no-scroll");
  }, []);

  const handleLogin = (e) => {
    e.preventDefault();
    if (!email || !password) return alert("Please fill in email and password");
    router.push("/dashboard");
  };

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", width: "100%" }}>
      <div className="card" style={{ marginTop: "5vh", marginBottom: "60px" }}>
        <div className="h1">Login</div>
        <div className="h2">Welcome back — sign in to your account</div>

        <form className="form" onSubmit={handleLogin}>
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
                  /* eye-off svg */
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-5.25 0-9.51-3.33-11-8 1.02-3.06 3.1-5.52 5.64-6.92"/>
                    <path d="M3 3l18 18"/>
                    <path d="M9.88 9.88A3 3 0 0 0 14.12 14.12"/>
                  </svg>
                ) : (
                  /* eye svg */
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

          <button className="btn" type="submit">Login</button>
        </form>

        <div className="card-footer">
          <div style={{ textAlign: "center", marginTop: 10, color: "var(--muted)" }}>─────────   Or continue with   ─────────</div>
          <button className="google-btn" style={{ marginTop: 12 }} onClick={() => alert("Google OAuth not hooked yet")}>
            <img src="https://www.svgrepo.com/show/355037/google.svg" alt="g" />
            Continue with Google
          </button>

          <div className="small" style={{ marginTop: 14 }}>
            Don’t have an account? <a className="link" href="/register">Sign up</a>
          </div>
        </div>
      </div>
    </div>
  );
}
