/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { seedDatabaseIfEmpty } from "./lib/firebase";
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";

interface SessionUser {
  id: string;
  name: string;
  role: "admin" | "teacher";
  department: string;
  username: string;
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const [seeding, setSeeding] = useState(true);

  // 1. Seed the Firestore database if it's completely empty (so default users can log in immediately)
  useEffect(() => {
    async function initializeDatabase() {
      try {
        await seedDatabaseIfEmpty();
      } catch (err) {
        console.error("Failed to initialize database seeding:", err);
      } finally {
        setSeeding(false);
      }
    }
    initializeDatabase();
  }, []);

  // 2. Restore user session from localStorage if available
  useEffect(() => {
    const savedUser = localStorage.getItem("banhuaimun_user_session");
    if (savedUser) {
      try {
        setCurrentUser(JSON.parse(savedUser));
      } catch (err) {
        console.error("Stale session error:", err);
        localStorage.removeItem("banhuaimun_user_session");
      }
    }
  }, []);

  const handleLoginSuccess = (user: SessionUser) => {
    setCurrentUser(user);
    localStorage.setItem("banhuaimun_user_session", JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("banhuaimun_user_session");
  };

  if (seeding) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <svg className="animate-spin h-10 w-10 text-sky-600 mx-auto" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <p className="text-slate-500 text-sm font-bold">กำลังเริ่มต้นความปลอดภัยในระบบคลังเอกสาร...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100">
      {!currentUser ? (
        <Login onLoginSuccess={handleLoginSuccess} />
      ) : (
        <Dashboard currentUser={currentUser} onLogout={handleLogout} />
      )}
    </div>
  );
}

