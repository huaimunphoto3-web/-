import React, { useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../lib/firebase";
import { Lock, User as UserIcon, Eye, EyeOff, FolderKanban } from "lucide-react";

interface LoginProps {
  onLoginSuccess: (user: { id: string; name: string; role: "admin" | "teacher"; department: string; username: string }) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const logoUrl = "/src/assets/images/school_logo_1782958216254.jpg";

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!username || !password) {
      setError("กรุณากรอกชื่อผู้ใช้งานและรหัสผ่าน");
      setLoading(false);
      return;
    }

    try {
      // 1. Direct admin check first with the specified password
      if (username.trim().toLowerCase() === "admin" && password === "Huaimun1234") {
        onLoginSuccess({
          id: "admin",
          name: "ผู้ดูแลระบบ (Admin)",
          username: "admin",
          role: "admin",
          department: "ทั้งหมด"
        });
        setLoading(false);
        return;
      }

      // 2. Query Firestore for user matching username
      const usersRef = collection(db, "users");
      const q = query(usersRef, where("username", "==", username.trim()));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        setError("ไม่พบชื่อผู้ใช้งานนี้ในระบบ");
        setLoading(false);
        return;
      }

      let userFound = false;
      querySnapshot.forEach((docSnapshot) => {
        const userData = docSnapshot.data();
        if (userData.password === password) {
          userFound = true;
          onLoginSuccess({
            id: docSnapshot.id,
            name: userData.name,
            username: userData.username,
            role: userData.role as "admin" | "teacher",
            department: userData.department
          });
        }
      });

      if (!userFound) {
        setError("รหัสผ่านไม่ถูกต้อง");
      }
    } catch (err: any) {
      console.error("Login error:", err);
      setError("เกิดข้อผิดพลาดในการเชื่อมต่อระบบ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="login-container" className="min-h-screen flex items-center justify-center bg-[#0d1117] text-slate-300 font-sans py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-[#161b22] p-8 rounded-2xl shadow-2xl border border-slate-800">
        <div className="flex flex-col items-center">
          {/* Logo container with fallback */}
          <div className="relative w-32 h-32 mb-4 rounded-full overflow-hidden border-4 border-indigo-500/30 shadow-md flex items-center justify-center bg-[#0d1117]">
            <img
              id="school-logo-img"
              src={logoUrl}
              alt="โลโก้โรงเรียนบ้านห้วยมุ่น"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              onError={(e) => {
                // If generated image fails, fallback to an elegant icon
                e.currentTarget.style.display = "none";
                const parent = e.currentTarget.parentElement;
                if (parent) {
                  const iconFallback = document.createElement("div");
                  iconFallback.className = "flex items-center justify-center text-indigo-500 w-full h-full";
                  iconFallback.innerHTML = `
                    <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-folder-kanban"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/><path d="M8 10v4"/><path d="M12 10v2"/><path d="M16 10v6"/></svg>
                  `;
                  parent.appendChild(iconFallback);
                }
              }}
            />
          </div>
          
          <h2 id="login-title" className="text-2xl font-bold text-white text-center leading-tight tracking-tight">
            ระบบจัดเก็บเอกสารออนไลน์
          </h2>
          <p id="school-sub" className="mt-1 text-sm text-indigo-400 font-medium tracking-wide">
            โรงเรียนบ้านห้วยมุ่น
          </p>
          <div className="w-16 h-1 bg-indigo-500 rounded-full mt-3"></div>
        </div>

        <form id="login-form" className="mt-8 space-y-6" onSubmit={handleLogin}>
          {error && (
            <div id="login-error" className="bg-red-950/40 text-red-400 px-4 py-3 rounded-lg text-sm border border-red-900/50 flex items-center space-x-2">
              <span className="font-semibold">⚠️ ข้อผิดพลาด:</span>
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-4 rounded-md">
            <div>
              <label htmlFor="username-input" className="block text-sm font-medium text-slate-400 mb-1">
                ชื่อผู้ใช้งาน
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <UserIcon className="h-5 w-5 text-slate-500" />
                </div>
                <input
                  id="username-input"
                  name="username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="pl-10 block w-full px-3 py-2.5 bg-[#0d1117] border border-slate-700 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-all"
                  placeholder="เช่น admin, academic"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password-input" className="block text-sm font-medium text-slate-400 mb-1">
                รหัสผ่าน
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-slate-500" />
                </div>
                <input
                  id="password-input"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10 block w-full px-3 py-2.5 bg-[#0d1117] border border-slate-700 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-all"
                  placeholder="กรอกรหัสผ่านของคุณ"
                />
                <button
                  id="toggle-pass-btn"
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300 focus:outline-none"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>
          </div>

          <div>
            <button
              id="login-submit-btn"
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-bold rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 shadow-lg shadow-indigo-600/20 transition-all duration-200 disabled:opacity-50"
            >
              {loading ? (
                <span className="flex items-center space-x-2">
                  <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>กำลังตรวจสอบข้อมูล...</span>
                </span>
              ) : (
                "เข้าสู่ระบบ"
              )}
            </button>
          </div>
        </form>

        <div className="mt-6 border-t border-slate-800 pt-4 text-center">
          <p className="text-xs text-slate-500">
            *ผู้ดูแลระบบล็อกอินด้วย <strong>admin</strong> และรหัสผ่านที่กำหนดไว้
          </p>
        </div>
      </div>
    </div>
  );
}
