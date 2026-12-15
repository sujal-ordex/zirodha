import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";

const AuthGate = () => {
  const { login, signup } = useAuth();
  const [isSignup, setIsSignup] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      if (isSignup) {
        await signup(username, email, password);
      } else {
        await login(email, password);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Authentication failed. Please check your credentials."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#f8f9fa",
        padding: "20px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "380px",
          background: "#fff",
          padding: "32px",
          borderRadius: "6px",
          boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: "20px" }}>
          <img src="logo.png" alt="Kite logo" style={{ width: "44px" }} />
          <h3 style={{ margin: "12px 0 4px", color: "#444", fontWeight: 500 }}>
            {isSignup ? "Create Kite Account" : "Login to Kite"}
          </h3>
          <p style={{ margin: 0, fontSize: "0.85rem", color: "#888" }}>
            {isSignup
              ? "Sign up to access your trading dashboard"
              : "Sign in to view holdings, positions, and orders"}
          </p>
        </div>

        {error && (
          <div
            style={{
              backgroundColor: "#fdecea",
              color: "#b71c1c",
              padding: "10px 12px",
              borderRadius: "4px",
              fontSize: "0.85rem",
              marginBottom: "16px",
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {isSignup && (
            <div style={{ marginBottom: "14px" }}>
              <label
                htmlFor="dash-username"
                style={{ display: "block", fontSize: "0.85rem", marginBottom: "6px", color: "#555" }}
              >
                Username
              </label>
              <input
                id="dash-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                style={{
                  width: "100%",
                  padding: "10px",
                  border: "1px solid #ddd",
                  borderRadius: "4px",
                  boxSizing: "border-box",
                }}
              />
            </div>
          )}

          <div style={{ marginBottom: "14px" }}>
            <label
              htmlFor="dash-email"
              style={{ display: "block", fontSize: "0.85rem", marginBottom: "6px", color: "#555" }}
            >
              Email
            </label>
            <input
              id="dash-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{
                width: "100%",
                padding: "10px",
                border: "1px solid #ddd",
                borderRadius: "4px",
                boxSizing: "border-box",
              }}
            />
          </div>

          <div style={{ marginBottom: "18px" }}>
            <label
              htmlFor="dash-password"
              style={{ display: "block", fontSize: "0.85rem", marginBottom: "6px", color: "#555" }}
            >
              Password
            </label>
            <input
              id="dash-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
              style={{
                width: "100%",
                padding: "10px",
                border: "1px solid #ddd",
                borderRadius: "4px",
                boxSizing: "border-box",
              }}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            style={{
              width: "100%",
              padding: "11px",
              border: "none",
              borderRadius: "4px",
              backgroundColor: "#ff5722",
              color: "#fff",
              fontSize: "0.95rem",
              fontWeight: 500,
              cursor: submitting ? "not-allowed" : "pointer",
            }}
          >
            {submitting ? "Please wait..." : isSignup ? "Sign Up" : "Login"}
          </button>
        </form>

        <div style={{ textAlign: "center", marginTop: "16px", fontSize: "0.85rem", color: "#666" }}>
          {isSignup ? "Already have an account? " : "New to Zirodha? "}
          <button
            type="button"
            onClick={() => {
              setError("");
              setIsSignup((prev) => !prev);
            }}
            style={{
              background: "none",
              border: "none",
              color: "#4184f3",
              cursor: "pointer",
              padding: 0,
              fontSize: "0.85rem",
            }}
          >
            {isSignup ? "Login" : "Create account"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AuthGate;
