

import { useEffect, useState } from "react";

import Navbar from "./components/Navbar";
import Login from "./components/Login";
import Register from "./components/Register";
import Dashboard from "./components/Dashboard";
import EmailAnalyzer from "./components/EmailAnalyzer";
import ScanHistory from "./components/ScanHistory";
import AccountSettings from "./components/AccountSettings";
import Footer from "./components/Footer";

function App() {
  const [currentPage, setCurrentPage] = useState("login");
  const [user, setUser] = useState(null);

  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  // Restore an existing login session after a page refresh.
  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const response = await fetch("/api/session", {
          credentials: "include",
        });

        if (!response.ok) {
          return;
        }

        const data = await response.json();

        if (active && data?.id) {
          setUser(data);
          setCurrentPage("dashboard");
        }
      } catch (error) {
        console.error("Unable to restore session:", error);
      } finally {
        if (active) {
          setCheckingSession(false);
        }
      }
    }

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  // Login with the username expected by the backend.
  const handleLogin = async ({ username, password }) => {
    setAuthLoading(true);
    setAuthError("");

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to log in.");
      }

      const loggedInUser = data.user || data;

      if (!loggedInUser.id) {
        throw new Error("The server returned an invalid account.");
      }

      setUser(loggedInUser);
      setCurrentPage("dashboard");
    } catch (error) {
      setAuthError(error.message || "Login failed.");
    } finally {
      setAuthLoading(false);
    }
  };

  // Guest access does not create a backend account.
  const handleGuestLogin = () => {
    setUser({
      id: null,
      username: "Guest",
      isGuest: true,
    });

    setAuthError("");
    setCurrentPage("dashboard");
  };

  // Register a new account.
  const handleRegister = async ({ username, password }) => {
    setAuthLoading(true);
    setAuthError("");

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to create account.");
      }

      const registeredUser = data.user || data;

      if (!registeredUser.id) {
        throw new Error("The server returned an invalid account.");
      }

      setUser(registeredUser);
      setCurrentPage("dashboard");
    } catch (error) {
      setAuthError(error.message || "Registration failed.");
    } finally {
      setAuthLoading(false);
    }
  };

  // Log out and destroy the server-side session.
  const handleLogout = async () => {
    try {
      const response = await fetch("/api/logout", {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Unable to log out.");
      }
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      setUser(null);
      setCurrentPage("login");
      setAuthError("");
    }
  };

  const handleNavigate = (page) => {
    setAuthError("");
    setCurrentPage(page);
  };

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Loading Phish Outta Water...</p>
      </div>
    );
  }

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

        <div className="guest-login text-center">
          <p>Just testing? Skip account creation.</p>

          <button
            type="button"
            onClick={handleGuestLogin}
          >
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

  // Protect application pages.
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

  return (
    <div className="min-h-screen bg-white font-sans text-black">
      <header className="flex min-h-[88px] items-center justify-between gap-5 px-[5%] py-5 lg:px-[3.1%]">
        <button
          type="button"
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

      <main className="mx-auto mt-9 w-[90%] max-w-[1440px] lg:mt-12 lg:w-[93.8%]">
        {currentPage === "dashboard" && (
          <Dashboard
            user={user}
            onNavigate={handleNavigate}
            onAnalyze={() => handleNavigate("analyzer")}
          />
        )}

        {currentPage === "analyzer" && (
          <EmailAnalyzer user={user} />
        )}

        {currentPage === "history" && (
          <ScanHistory user={user} />
        )}

        {currentPage === "account" && (
          <AccountSettings
            user={user}
            onLogout={handleLogout}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}

export default App;
