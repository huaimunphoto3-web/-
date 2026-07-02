import React, { useState, useEffect } from "react";
import { 
  collection, 
  getDocs, 
  doc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where,
  setDoc
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { Document, User, Department, DEPARTMENTS } from "../types";
import { 
  Users, 
  FileText, 
  BarChart3, 
  Plus, 
  Edit2, 
  Trash2, 
  X, 
  UserPlus, 
  ShieldAlert, 
  FolderSync, 
  HardDrive,
  Download,
  AlertCircle,
  CheckCircle,
  ExternalLink
} from "lucide-react";

interface AdminPanelProps {
  currentUser: { id: string; name: string; role: "admin" | "teacher"; department: string; username: string };
  documents: Document[];
  refreshDocuments: () => void;
  onClose: () => void;
}

export default function AdminPanel({ currentUser, documents, refreshDocuments, onClose }: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<"files" | "users" | "stats">("files");
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  
  // Alert message state
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Edit / Add File Modal State
  const [editingDoc, setEditingDoc] = useState<Document | null>(null);
  const [docFileName, setDocFileName] = useState("");
  const [docDepartment, setDocDepartment] = useState<Department>("งานวิชาการ");
  const [docUploadedBy, setDocUploadedBy] = useState("");
  const [docDriveUrl, setDocDriveUrl] = useState("");
  const [docNotes, setDocNotes] = useState("");
  const [isSavingDoc, setIsSavingDoc] = useState(false);

  // User CRUD states
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [usrName, setUsrName] = useState("");
  const [usrUsername, setUsrUsername] = useState("");
  const [usrPassword, setUsrPassword] = useState("");
  const [usrRole, setUsrRole] = useState<"admin" | "teacher">("teacher");
  const [usrDept, setUsrDept] = useState<Department | "ทั้งหมด">("งานวิชาการ");
  const [isSavingUser, setIsSavingUser] = useState(false);

  // Load user list
  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const querySnapshot = await getDocs(collection(db, "users"));
      const userList: User[] = [];
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        userList.push({
          id: docSnap.id,
          name: data.name,
          username: data.username,
          password: data.password || "",
          role: data.role as any,
          department: data.department as any,
          createdAt: data.createdAt || ""
        });
      });
      setUsers(userList);
    } catch (err) {
      console.error("Error loading users:", err);
      setErrorMsg("ไม่สามารถดึงข้อมูลผู้ใช้งานได้");
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const triggerSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 3000);
  };

  const triggerError = (msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(""), 4000);
  };

  // --- File Actions ---
  const handleEditDocClick = (doc: Document) => {
    setEditingDoc(doc);
    setDocFileName(doc.fileName);
    setDocDepartment(doc.department);
    setDocUploadedBy(doc.uploadedBy);
    setDocDriveUrl(doc.googleDriveUrl || "");
    setDocNotes(doc.notes);
  };

  const handleSaveDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDoc) return;

    setIsSavingDoc(true);
    try {
      const docRef = doc(db, "documents", editingDoc.id);
      await updateDoc(docRef, {
        fileName: docFileName,
        department: docDepartment,
        uploadedBy: docUploadedBy,
        googleDriveUrl: docDriveUrl,
        notes: docNotes
      });
      
      triggerSuccess("แก้ไขข้อมูลเอกสารสำเร็จ");
      setEditingDoc(null);
      refreshDocuments();
    } catch (err: any) {
      console.error("Error saving doc details:", err);
      triggerError("ไม่สามารถบันทึกข้อมูลเอกสารได้: " + err.message);
    } finally {
      setIsSavingDoc(false);
    }
  };

  const handleDeleteDoc = async (document: Document) => {
    if (!window.confirm(`คุณแน่ใจหรือไม่ที่จะลบเอกสาร "${document.fileName}" ?`)) {
      return;
    }

    try {
      // 1. Delete physical file from Express server if file exists
      if (document.fileUrl) {
        const filename = document.fileUrl.replace("/uploads/", "");
        try {
          const res = await fetch(`/api/files/${filename}`, {
            method: "DELETE"
          });
          if (!res.ok) {
            console.warn("Physical file deletion failed or not found, continuing with DB deletion");
          }
        } catch (fetchErr) {
          console.error("Failed to delete physical file:", fetchErr);
        }
      }

      // 2. Delete Firestore record
      await deleteDoc(doc(db, "documents", document.id));
      triggerSuccess("ลบเอกสารสำเร็จเรียบร้อย");
      refreshDocuments();
    } catch (err: any) {
      console.error("Error deleting document record:", err);
      triggerError("ไม่สามารถลบข้อมูลเอกสารได้: " + err.message);
    }
  };

  // --- User Actions ---
  const handleOpenAddUser = () => {
    setEditingUser(null);
    setUsrName("");
    setUsrUsername("");
    setUsrPassword("");
    setUsrRole("teacher");
    setUsrDept("งานวิชาการ");
    setIsUserModalOpen(true);
  };

  const handleOpenEditUser = (user: User) => {
    setEditingUser(user);
    setUsrName(user.name);
    setUsrUsername(user.username);
    setUsrPassword(user.password || "");
    setUsrRole(user.role);
    setUsrDept(user.department as any);
    setIsUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usrName || !usrUsername || !usrPassword) {
      triggerError("กรุณากรอกข้อมูลผู้ใช้งานให้ครบถ้วน");
      return;
    }

    setIsSavingUser(true);
    try {
      if (editingUser) {
        // Edit existing user
        const userRef = doc(db, "users", editingUser.id);
        await updateDoc(userRef, {
          name: usrName,
          username: usrUsername,
          password: usrPassword,
          role: usrRole,
          department: usrDept
        });
        triggerSuccess("แก้ไขข้อมูลผู้ใช้งานเรียบร้อย");
      } else {
        // Create new user with custom document ID (same as username or random ID)
        // Check if username already exists
        const userExists = users.some(u => u.username.toLowerCase() === usrUsername.toLowerCase().trim());
        if (userExists) {
          throw new Error("ชื่อผู้ใช้งานนี้มีอยู่ในระบบแล้ว กรุณาใช้ชื่ออื่น");
        }

        const newUserId = usrUsername.toLowerCase().trim() + "_" + Date.now().toString().slice(-4);
        await setDoc(doc(db, "users", newUserId), {
          name: usrName,
          username: usrUsername.trim(),
          password: usrPassword,
          role: usrRole,
          department: usrDept,
          createdAt: new Date().toISOString()
        });
        triggerSuccess("เพิ่มผู้ใช้งานใหม่เรียบร้อย");
      }
      setIsUserModalOpen(false);
      loadUsers();
    } catch (err: any) {
      console.error("Error saving user:", err);
      triggerError(err.message || "เกิดข้อผิดพลาดในการบันทึกข้อมูลผู้ใช้งาน");
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleDeleteUser = async (user: User) => {
    if (user.username === "admin") {
      triggerError("ไม่สามารถลบผู้ดูแลระบบหลัก (admin) ได้");
      return;
    }

    if (!window.confirm(`คุณแน่ใจหรือไม่ที่จะลบผู้ใช้งาน "${user.name}"?`)) {
      return;
    }

    try {
      await deleteDoc(doc(db, "users", user.id));
      triggerSuccess("ลบผู้ใช้งานเรียบร้อย");
      loadUsers();
    } catch (err: any) {
      console.error("Error deleting user:", err);
      triggerError("ไม่สามารถลบผู้ใช้งานได้: " + err.message);
    }
  };

  // --- Statistics Calculations ---
  const totalFiles = documents.length;
  const totalStorageSize = documents.reduce((sum, d) => sum + d.fileSize, 0);
  const formattedStorage = (totalStorageSize / (1024 * 1024)).toFixed(2) + " MB";

  // Document counts per department
  const deptStats = DEPARTMENTS.reduce((acc, dept) => {
    acc[dept] = documents.filter(d => d.department === dept).length;
    return acc;
  }, {} as Record<Department, number>);

  // Document counts per uploader/teacher
  const uploaderStats = documents.reduce((acc, d) => {
    acc[d.uploadedBy] = (acc[d.uploadedBy] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div id="admin-panel" className="fixed inset-0 z-40 bg-[#0d1117] flex flex-col md:flex-row overflow-hidden text-slate-300">
      {/* Sidebar Navigation */}
      <div className="w-full md:w-64 bg-[#0d1117] text-slate-100 flex flex-col shrink-0 border-r border-slate-800">
        <div className="p-6 bg-[#0d1117] border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <ShieldAlert className="w-5 h-5 text-amber-500" />
            <span className="font-bold tracking-wide">ระบบหลังบ้าน Admin</span>
          </div>
          <button onClick={onClose} className="md:hidden p-1 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Info card */}
        <div className="p-4 mx-4 my-4 bg-[#161b22] rounded-xl border border-slate-800 text-xs text-slate-400">
          <p className="font-semibold text-slate-200 text-sm">{currentUser.name}</p>
          <p className="text-slate-500 mt-0.5">สถานะ: ผู้ดูแลระบบ</p>
        </div>

        <nav className="flex-1 px-4 py-2 space-y-1">
          <button
            onClick={() => setActiveTab("files")}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
              activeTab === "files" ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/10" : "text-slate-400 hover:bg-[#161b22] hover:text-white"
            }`}
          >
            <FileText className="w-4.5 h-4.5" />
            <span>จัดการไฟล์เอกสาร</span>
          </button>

          <button
            onClick={() => setActiveTab("users")}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
              activeTab === "users" ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/10" : "text-slate-400 hover:bg-[#161b22] hover:text-white"
            }`}
          >
            <Users className="w-4.5 h-4.5" />
            <span>จัดการบัญชีผู้ใช้งานครู</span>
          </button>

          <button
            onClick={() => setActiveTab("stats")}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
              activeTab === "stats" ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/10" : "text-slate-400 hover:bg-[#161b22] hover:text-white"
            }`}
          >
            <BarChart3 className="w-4.5 h-4.5" />
            <span>สถิติและรายงาน</span>
          </button>
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button
            onClick={onClose}
            className="w-full py-2.5 px-4 bg-slate-800/40 hover:bg-slate-800 text-slate-300 font-semibold rounded-xl text-sm transition-colors duration-200 flex items-center justify-center space-x-2 border border-slate-700/60"
          >
            <span>กลับสู่หน้าหลัก</span>
          </button>
        </div>
      </div>

      {/* Main Admin Content Container */}
      <div className="flex-1 flex flex-col overflow-hidden bg-[#0d1117]">
        {/* Top bar */}
        <header className="bg-[#0d1117] border-b border-slate-800 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">
            {activeTab === "files" && "ระบบจัดการไฟล์และเอกสารทั้งหมด"}
            {activeTab === "users" && "จัดการรายชื่อและสิทธิ์ผู้ใช้งาน"}
            {activeTab === "stats" && "รายงานและภาพรวมพื้นที่คลังเอกสาร"}
          </h2>
          <button
            onClick={onClose}
            className="hidden md:flex items-center space-x-1.5 px-3 py-1.5 border border-slate-800 rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white transition-colors text-xs font-semibold"
          >
            <X className="w-4 h-4" />
            <span>ปิดหน้าต่างควบคุม</span>
          </button>
        </header>

        {/* Alerts */}
        {successMsg && (
          <div className="mx-6 mt-4 bg-emerald-950/40 border border-emerald-900/50 text-emerald-400 px-4 py-3 rounded-xl text-sm flex items-center space-x-2 shadow-sm animate-fade-in">
            <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="mx-6 mt-4 bg-red-950/40 border border-red-900/50 text-red-400 px-4 py-3 rounded-xl text-sm flex items-center space-x-2 shadow-sm animate-fade-in">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto p-6 bg-[#0d1117]">
          
          {/* TAB 1: FILES LIST & EDIT/DELETE */}
          {activeTab === "files" && (
            <div className="bg-[#161b22] rounded-2xl border border-slate-800/80 shadow-2xl overflow-hidden">
              <div className="p-5 border-b border-slate-800/60 bg-[#161b22] flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-400">
                  พบข้อมูลทั้งหมด <strong className="text-white font-bold">{documents.length}</strong> รายการ
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#1c2128]/40 border-b border-slate-800 text-slate-400 text-xs font-bold uppercase tracking-wider">
                      <th className="py-3 px-5">ชื่อเอกสาร</th>
                      <th className="py-3 px-5">ฝ่ายงาน</th>
                      <th className="py-3 px-5">ผู้อัปโหลด</th>
                      <th className="py-3 px-5">ขนาดไฟล์</th>
                      <th className="py-3 px-5">วันที่อัปโหลด</th>
                      <th className="py-3 px-5 text-right">การจัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-sm text-slate-300">
                    {documents.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-12 text-slate-500 font-medium">
                          ไม่มีประวัติเอกสารในขณะนี้
                        </td>
                      </tr>
                    ) : (
                      documents.map((docItem) => (
                        <tr key={docItem.id} className="hover:bg-[#1c2128]/30 transition-colors">
                          <td className="py-4 px-5">
                            <div className="font-semibold text-white leading-tight">{docItem.fileName}</div>
                            {docItem.notes && (
                              <p className="text-xs text-slate-500 mt-1 truncate max-w-md">{docItem.notes}</p>
                            )}
                            <div className="mt-1.5 flex items-center space-x-2">
                              {docItem.fileUrl && (
                                <a
                                  href={docItem.fileUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center space-x-1 text-xs text-indigo-400 hover:text-indigo-300 font-medium"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  <span>ดาวน์โหลดหลัก</span>
                                </a>
                              )}
                              {docItem.googleDriveUrl && (
                                <a
                                  href={docItem.googleDriveUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center space-x-1 text-xs text-emerald-400 hover:text-emerald-300 font-medium ml-2"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  <span>Google Drive</span>
                                </a>
                              )}
                            </div>
                          </td>
                          <td className="py-4 px-5">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-950/50 text-indigo-400 border border-indigo-900/40">
                              {docItem.department}
                            </span>
                          </td>
                          <td className="py-4 px-5 font-medium text-slate-300">{docItem.uploadedBy}</td>
                          <td className="py-4 px-5 text-slate-500 font-mono text-xs">
                            {docItem.fileSize > 0 ? (docItem.fileSize / 1024).toFixed(1) + " KB" : "-"}
                          </td>
                          <td className="py-4 px-5 text-slate-500 font-mono text-xs">
                            {new Date(docItem.createdAt).toLocaleDateString("th-TH", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit"
                            })}
                          </td>
                          <td className="py-4 px-5 text-right space-x-1.5">
                            <button
                              onClick={() => handleEditDocClick(docItem)}
                              className="p-1.5 text-indigo-400 hover:bg-indigo-950/30 rounded-lg transition-colors inline-flex items-center"
                              title="แก้ไขข้อมูลเอกสาร"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteDoc(docItem)}
                              className="p-1.5 text-red-400 hover:bg-red-950/30 rounded-lg transition-colors inline-flex items-center"
                              title="ลบเอกสาร"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: USERS CRUD */}
          {activeTab === "users" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm font-semibold text-slate-400">
                  รายชื่อบุคลากรครูที่เข้าใช้งานระบบได้
                </span>
                <button
                  onClick={handleOpenAddUser}
                  className="flex items-center space-x-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-600/20 transition-colors duration-200"
                >
                  <UserPlus className="w-4.5 h-4.5" />
                  <span>เพิ่มบุคลากรครู</span>
                </button>
              </div>

              <div className="bg-[#161b22] rounded-2xl border border-slate-800 shadow-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#1c2128]/40 border-b border-slate-800 text-slate-400 text-xs font-bold uppercase tracking-wider">
                        <th className="py-3 px-5">ชื่อ-นามสกุล</th>
                        <th className="py-3 px-5">ชื่อผู้ใช้งาน</th>
                        <th className="py-3 px-5">รหัสผ่าน</th>
                        <th className="py-3 px-5">ฝ่ายงาน</th>
                        <th className="py-3 px-5">บทบาทสิทธิ์</th>
                        <th className="py-3 px-5 text-right">การจัดการ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-sm text-slate-300">
                      {loadingUsers ? (
                        <tr>
                          <td colSpan={6} className="text-center py-12 text-slate-500">
                            กำลังโหลดรายชื่อผู้ใช้งาน...
                          </td>
                        </tr>
                      ) : users.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center py-12 text-slate-500 font-medium">
                            ไม่พบข้อมูลผู้ใช้งานครู
                          </td>
                        </tr>
                      ) : (
                        users.map((user) => (
                          <tr key={user.id} className="hover:bg-[#1c2128]/30 transition-colors">
                            <td className="py-4 px-5 font-bold text-white">{user.name}</td>
                            <td className="py-4 px-5 font-mono text-xs text-slate-400">{user.username}</td>
                            <td className="py-4 px-5 font-mono text-xs text-slate-500">
                              {user.password}
                            </td>
                            <td className="py-4 px-5">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#0d1117] text-slate-300 border border-slate-800">
                                {user.department}
                              </span>
                            </td>
                            <td className="py-4 px-5">
                              {user.role === "admin" ? (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-950/40 text-amber-400 border border-amber-900/50">
                                  ผู้ดูแลระบบ (Admin)
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-950/40 text-indigo-400 border border-indigo-900/40">
                                  คุณครู (Teacher)
                                </span>
                              )}
                            </td>
                            <td className="py-4 px-5 text-right space-x-1.5">
                              <button
                                onClick={() => handleOpenEditUser(user)}
                                className="p-1.5 text-indigo-400 hover:bg-indigo-950/30 rounded-lg transition-colors inline-flex items-center"
                                title="แก้ไขข้อมูลครู"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteUser(user)}
                                disabled={user.username === "admin"}
                                className="p-1.5 text-red-400 hover:bg-red-950/30 rounded-lg transition-colors inline-flex items-center disabled:opacity-20"
                                title="ลบข้อมูลครู"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: STATS & OVERVIEW */}
          {activeTab === "stats" && (
            <div className="space-y-6">
              {/* Stat Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-[#161b22] p-5 rounded-2xl border border-slate-800 shadow-2xl flex items-center space-x-4">
                  <div className="p-3 bg-indigo-950/40 text-indigo-400 rounded-xl">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">เอกสารรวมทั้งหมด</p>
                    <p className="text-2xl font-bold text-white mt-1">{totalFiles} <span className="text-sm font-medium text-slate-500">ไฟล์</span></p>
                  </div>
                </div>

                <div className="bg-[#161b22] p-5 rounded-2xl border border-slate-800 shadow-2xl flex items-center space-x-4">
                  <div className="p-3 bg-indigo-950/40 text-indigo-400 rounded-xl">
                    <HardDrive className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">ขนาดพื้นที่รวมของเซิร์ฟเวอร์</p>
                    <p className="text-2xl font-bold text-white mt-1">{formattedStorage}</p>
                  </div>
                </div>

                <div className="bg-[#161b22] p-5 rounded-2xl border border-slate-800 shadow-2xl flex items-center space-x-4">
                  <div className="p-3 bg-emerald-950/30 text-emerald-400 rounded-xl">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">จำนวนคุณครูในระบบ</p>
                    <p className="text-2xl font-bold text-white mt-1">{users.length} <span className="text-sm font-medium text-slate-500">ท่าน</span></p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Department Breakdowns */}
                <div className="bg-[#161b22] p-6 rounded-2xl border border-slate-800 shadow-2xl">
                  <h3 className="font-bold text-white text-sm mb-4 border-b border-slate-800 pb-2 flex items-center space-x-2">
                    <FolderSync className="w-4 h-4 text-indigo-400" />
                    <span>จำนวนเอกสารจำแนกตามฝ่ายงาน</span>
                  </h3>
                  <div className="space-y-4">
                    {DEPARTMENTS.map((dept) => {
                      const count = deptStats[dept] || 0;
                      const pct = totalFiles > 0 ? (count / totalFiles) * 100 : 0;
                      return (
                        <div key={dept} className="space-y-1.5">
                           <div className="flex justify-between text-xs font-semibold text-slate-300">
                            <span>{dept}</span>
                            <span>{count} ไฟล์ ({pct.toFixed(0)}%)</span>
                          </div>
                          <div className="w-full bg-[#0d1117] h-2.5 rounded-full overflow-hidden border border-slate-800">
                            <div 
                              className="bg-indigo-500 h-full rounded-full transition-all duration-300" 
                              style={{ width: `${pct}%` }}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Uploader Leaderboard */}
                <div className="bg-[#161b22] p-6 rounded-2xl border border-slate-800 shadow-2xl">
                  <h3 className="font-bold text-white text-sm mb-4 border-b border-slate-800 pb-2 flex items-center space-x-2">
                    <Users className="w-4 h-4 text-emerald-400" />
                    <span>การอัปโหลดของบุคลากรครู</span>
                  </h3>
                  <div className="space-y-3 max-h-[250px] overflow-y-auto pr-2">
                    {Object.keys(uploaderStats).length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-10">ยังไม่มีประวัติการอัปโหลดเอกสาร</p>
                    ) : (
                      Object.entries(uploaderStats)
                        .sort((a, b) => b[1] - a[1])
                        .map(([name, count]) => {
                          const pct = totalFiles > 0 ? (count / totalFiles) * 100 : 0;
                          return (
                            <div key={name} className="flex items-center justify-between p-2.5 hover:bg-[#1c2128]/40 rounded-xl transition-colors">
                              <div className="flex items-center space-x-2.5">
                                <div className="w-8 h-8 rounded-full bg-indigo-950/80 text-indigo-400 font-bold flex items-center justify-center text-xs border border-indigo-900/30">
                                  {name.charAt(0)}
                                </div>
                                <span className="text-xs font-bold text-slate-200">{name}</span>
                              </div>
                              <div className="text-right">
                                <span className="text-xs font-bold text-slate-300">{count} ไฟล์</span>
                                <span className="text-[10px] text-slate-500 block mt-0.5">คิดเป็น {pct.toFixed(1)}%</span>
                              </div>
                            </div>
                          );
                        })
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* MODAL 1: ADD / EDIT USER */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#161b22] rounded-2xl max-w-md w-full shadow-2xl border border-slate-800 overflow-hidden text-slate-300">
            <div className="px-6 py-4 border-b border-slate-800 bg-[#1c2128]/60 flex items-center justify-between">
              <h3 className="text-md font-bold text-white">
                {editingUser ? "แก้ไขข้อมูลผู้ใช้งานครู" : "เพิ่มผู้ใช้งานครูใหม่"}
              </h3>
              <button onClick={() => setIsUserModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSaveUser} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">ชื่อ-นามสกุลครู</label>
                <input
                  type="text"
                  required
                  value={usrName}
                  onChange={(e) => setUsrName(e.target.value)}
                  className="block w-full px-3 py-2 bg-[#0d1117] border border-slate-700 rounded-xl text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="เช่น ครูสมเจตต์ รักสู้"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">ชื่อผู้ใช้งาน (Username)</label>
                <input
                  type="text"
                  required
                  disabled={!!editingUser}
                  value={usrUsername}
                  onChange={(e) => setUsrUsername(e.target.value)}
                  className="block w-full px-3 py-2 bg-[#0d1117] border border-slate-700 rounded-xl text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-900/60 disabled:text-slate-500"
                  placeholder="เช่น somjet (อักษรภาษาอังกฤษเท่านั้น)"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">รหัสผ่าน (Password)</label>
                <input
                  type="text"
                  required
                  value={usrPassword}
                  onChange={(e) => setUsrPassword(e.target.value)}
                  className="block w-full px-3 py-2 bg-[#0d1117] border border-slate-700 rounded-xl text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="รหัสผ่านเข้าสู่ระบบ"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">ฝ่ายงานหลัก</label>
                  <select
                    value={usrDept}
                    onChange={(e) => setUsrDept(e.target.value as any)}
                    className="block w-full px-3 py-2 bg-[#0d1117] border border-slate-700 rounded-xl text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {DEPARTMENTS.map(d => (
                      <option key={d} value={d} className="bg-[#161b22]">{d}</option>
                    ))}
                    <option value="ทั้งหมด" className="bg-[#161b22]">ทั้งหมด (ผู้บริหาร/Admin)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">สิทธิ์การเข้าใช้งาน</label>
                  <select
                    value={usrRole}
                    onChange={(e) => setUsrRole(e.target.value as any)}
                    className="block w-full px-3 py-2 bg-[#0d1117] border border-slate-700 rounded-xl text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="teacher" className="bg-[#161b22]">ครูผู้สอนทั่วไป</option>
                    <option value="admin" className="bg-[#161b22]">ผู้ดูแลระบบ (Admin)</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:bg-slate-800 rounded-xl transition-colors"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={isSavingUser}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/20 disabled:opacity-50"
                >
                  {isSavingUser ? "กำลังบันทึก..." : "บันทึกข้อมูล"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT DOCUMENT DETAILS */}
      {editingDoc && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#161b22] rounded-2xl max-w-lg w-full shadow-2xl border border-slate-800 overflow-hidden text-slate-300">
            <div className="px-6 py-4 border-b border-slate-800 bg-[#1c2128]/60 flex items-center justify-between">
              <h3 className="text-md font-bold text-white">แก้ไขข้อมูลไฟล์เอกสาร</h3>
              <button onClick={() => setEditingDoc(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDoc} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">ชื่อเอกสาร / หัวข้อ</label>
                <input
                  type="text"
                  required
                  value={docFileName}
                  onChange={(e) => setDocFileName(e.target.value)}
                  className="block w-full px-3 py-2 bg-[#0d1117] border border-slate-700 rounded-xl text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">ฝ่ายงาน</label>
                  <select
                    value={docDepartment}
                    onChange={(e) => setDocDepartment(e.target.value as Department)}
                    className="block w-full px-3 py-2 bg-[#0d1117] border border-slate-700 rounded-xl text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {DEPARTMENTS.map(d => (
                      <option key={d} value={d} className="bg-[#161b22]">{d}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">ชื่อผู้อัปโหลด</label>
                  <input
                    type="text"
                    required
                    value={docUploadedBy}
                    onChange={(e) => setDocUploadedBy(e.target.value)}
                    className="block w-full px-3 py-2 bg-[#0d1117] border border-slate-700 rounded-xl text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">ลิงก์ Google Drive สำรอง</label>
                <input
                  type="url"
                  value={docDriveUrl}
                  onChange={(e) => setDocDriveUrl(e.target.value)}
                  className="block w-full px-3 py-2 bg-[#0d1117] border border-slate-700 rounded-xl text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="https://drive.google.com/..."
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">บันทึกช่วยจำ / รายละเอียด</label>
                <textarea
                  rows={3}
                  value={docNotes}
                  onChange={(e) => setDocNotes(e.target.value)}
                  className="block w-full px-3 py-2 bg-[#0d1117] border border-slate-700 rounded-xl text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setEditingDoc(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:bg-slate-800 rounded-xl transition-colors"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={isSavingDoc}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/20 disabled:opacity-50"
                >
                  {isSavingDoc ? "กำลังบันทึก..." : "บันทึกการแก้ไข"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
