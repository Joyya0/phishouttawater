
import { useState } from "react";

import Navbar from "./components/Navbar";
import Login from "./components/Login";
import Register from "./components/Register";
import Dashboard from "./components/Dashboard";
import EmailAnalyzer from "./components/EmailAnalyzer";
import ScanHistory from "./components/ScanHistory";
import AccountSettings from "./components/AccountSettings";
import Footer from "./components/Footer";

function App() {
  // Navigation
  const [currentPage, setCurrentPage] = useState("login");

  // User authentication
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Login
  const handleLogin = async ({ email, password }) => {
    setAuthLoading(true);
    setAuthError("");

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to log in.");
      }

      setUser(data.user || { email });
      setCurrentPage("dashboard");
    } catch (err) {
      setAuthError(err.message || "Login failed.");
    } finally {
      setAuthLoading(false);
    }
  };

  // Guest login
  const handleGuestLogin = () => {
    setUser({
      username: "Guest",
      email: "guest@example.com",
    });

    setAuthError("");
    setCurrentPage("dashboard");
  };

  // Register
  const handleRegister = async ({ username, email, password }) => {
    setAuthLoading(true);
    setAuthError("");

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ username, email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to create account.");
      }

      setUser(data.user || { username, email });
      setCurrentPage("dashboard");
    } catch (err) {
      setAuthError(err.message || "Registration failed.");
    } finally {
      setAuthLoading(false);
    }
  };

  // Logout
  const handleLogout = async () => {
    try {
      await fetch("/api/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch (err) {
      console.error("Logout request failed:", err);
    }

    setUser(null);
    setCurrentPage("login");
    setAuthError("");
  };

  // Navigation
  const handleNavigate = (page) => {
    setAuthError("");
    setCurrentPage(page);
  };

  // Login page
  if (!user && currentPage === "login") {
    return (
      <>
        <Login
          onLogin={handleLogin}
          onNavigate={handleNavigate}
          error={authError}
          loading={authLoading}
        />

        <div className="guest-login">
          <p>Just testing? Skip account creation.</p>

          <button onClick={handleGuestLogin}>
            Continue as Guest
          </button>
        </div>
      </>
    );
  }

  // Registration page
  if (!user && currentPage === "register") {
    return (
      <Register
        onRegister={handleRegister}
        onNavigate={handleNavigate}
        error={authError}
        loading={authLoading}
      />
    );
  }

  // Protect application pages
  if (!user) {
    return (
      <Login
        onLogin={handleLogin}
        onNavigate={handleNavigate}
        error={authError}
        loading={authLoading}
      />
    );
  }

  // Main application
  return (
    <div className="min-h-screen bg-white font-sans text-black">

      {/* Navigation */}
      <header className="flex min-h-[88px] items-center justify-between gap-5 px-[5%] py-5 lg:px-[3.1%]">

        <button
          onClick={() => handleNavigate("dashboard")}
          className="text-[24px] font-medium tracking-[-1.8px] sm:text-[28px]"
        >
          Phish Outta Water
        </button>

        <Navbar
          currentPage={currentPage}
          onNavigate={handleNavigate}
          isLoggedIn={true}
          onLogout={handleLogout}
        />

      </header>

      {/* Page Content */}
      <main className="mx-auto mt-9 w-[90%] max-w-[1440px] lg:mt-12 lg:w-[93.8%]">

        {currentPage === "dashboard" && (
          <Dashboard
            user={user}
            onNavigate={handleNavigate}
            onAnalyze={() => handleNavigate("analyzer")}
          />
        )}

        {currentPage === "analyzer" && (
          <EmailAnalyzer />
        )}

        {currentPage === "history" && (
          <ScanHistory />
        )}

        {currentPage === "account" && (
          <AccountSettings
            user={user}
            onLogout={handleLogout}
          />
        )}

        <Route path="/history" element={
          <ScanHistory user={user} />
        } />

      {/* Footer */}
      <Footer
        onNavigate={handleNavigate}
      />

    </div>
  );
}

export default App;