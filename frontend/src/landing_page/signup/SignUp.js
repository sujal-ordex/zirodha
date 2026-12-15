import React, { useEffect, useState } from "react";
import axios from "axios";
import "./SignUp.css";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3002";
const DASHBOARD_URL = import.meta.env.VITE_DASHBOARD_URL || "http://localhost:3001";

function SignUp({ initialMode = "signup" }) {
  const [mode, setMode] = useState(initialMode);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError("");
  }, [initialMode]);

  const isSignup = mode === "signup";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = isSignup ? "/auth/signup" : "/auth/login";
      const payload = isSignup
        ? { username, email, password }
        : { email, password };

      const res = await axios.post(`${API_BASE_URL}${endpoint}`, payload, {
        withCredentials: true,
      });

      const token = res.data?.token;
      window.location.href = token
        ? `${DASHBOARD_URL}#token=${encodeURIComponent(token)}`
        : DASHBOARD_URL;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Authentication failed. Please check your details and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-header">
        <h1>
          {isSignup
            ? "Open a free demat and trading account online"
            : "Login to your Kite account"}
        </h1>
        <p>
          {isSignup
            ? "Start investing brokerage free and join a community of 1.5+ crore investors and traders"
            : "Sign in securely to access your Kite holdings, positions, and orders"}
        </p>
      </div>

      <div className="auth-grid">
        <div className="auth-illustration">
          <img src="/images/signup.png" alt="Zirodha Kite platform" />
        </div>

        <div className="auth-card">
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={isSignup}
              className={`auth-tab ${isSignup ? "active" : ""}`}
              onClick={() => {
                setError("");
                setMode("signup");
              }}
            >
              Sign Up
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isSignup}
              className={`auth-tab ${!isSignup ? "active" : ""}`}
              onClick={() => {
                setError("");
                setMode("login");
              }}
            >
              Login
            </button>
          </div>

          <h2 className="auth-card-title">
            {isSignup ? "Signup now" : "Welcome back"}
          </h2>
          <p className="auth-card-subtitle">
            {isSignup
              ? "Or track your existing application"
              : "Enter your registered email and password"}
          </p>

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {isSignup && (
              <div className="auth-field">
                <label htmlFor="auth-username">Full name / Username</label>
                <input
                  id="auth-username"
                  type="text"
                  placeholder="Enter your name"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="auth-email">Email address</label>
              <input
                id="auth-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="auth-field">
              <label htmlFor="auth-password">Password</label>
              <div className="auth-password-wrap">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  required
                />
                <button
                  type="button"
                  className="auth-toggle-pw"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button type="submit" className="auth-submit" disabled={loading}>
              {loading
                ? "Please wait..."
                : isSignup
                ? "Continue to Kite"
                : "Login to Kite"}
            </button>
          </form>

          <p className="auth-terms">
            By proceeding, you agree to the Zirodha terms &amp; privacy policy.
          </p>
        </div>
      </div>
    </section>
  );
}

export default SignUp;
