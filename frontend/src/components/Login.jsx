

import { useState } from "react";

function Login({
  onLogin,
  onNavigate,
  error = "",
  loading = false,
}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();

    onLogin({
      username: username.trim(),
      password,
    });
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>Phish Outta Water</h1>

        <p className="auth-subtitle">
          Email Security Analyzer
        </p>

        <h2>Welcome Back</h2>

        <p className="auth-description">
          Log in to analyze suspicious emails and view your scan history.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="login-username">
            Username
          </label>

          <input
            id="login-username"
            type="text"
            placeholder="Enter your username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            required
            minLength={3}
            maxLength={30}
            disabled={loading}
          />

          <label htmlFor="login-password">
            Password
          </label>

          <input
            id="login-password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
            disabled={loading}
          />

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Log In"}
          </button>
        </form>

        <p className="auth-switch">
          Don't have an account?{" "}
          <button
            type="button"
            className="auth-link"
            onClick={() => onNavigate("register")}
          >
            Sign Up
          </button>
        </p>
      </div>
    </div>
  );
}

export default Login;
