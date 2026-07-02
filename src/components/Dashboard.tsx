import React, { useState, useEffect } from "react";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { db } from "../lib/firebase";
import { Document, Department, DEPARTMENTS } from "../types";
import { 
  Folder, 
  FileText, 
  Search, 
  Upload, 
  Lock, 
  LogOut, 
  Download, 
  ExternalLink, 
  FileSpreadsheet, 
  Image as ImageIcon, 
  FileArchive, 
  FileUp,
  FolderOpen,
  UserCheck
} from "lucide-react";
import UploadForm from "./UploadForm";
import AdminPanel from "./AdminPanel";

interface DashboardProps {
  currentUser: { id: string; name: string; role: "admin" | "teacher"; department: string; username: string };
  onLogout: () => void;
}

export default function Dashboard({ currentUser, onLogout }: DashboardProps) {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState<Department | "ทั้งหมด">("ทั้งหมด");
  const [selectedUploader, setSelectedUploader] = useState<string>("ทั้งหมด");
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [adminAuthInput, setAdminAuthInput] = useState("");
  const [showAdminAuthModal, setShowAdminAuthModal] = useState(false);
  const [adminAuthError, setAdminAuthError] = useState("");

  const logoUrl = "/src/assets/images/school_logo_1782958216254.jpg";
  const googleDriveFolderUrl = "https://drive.google.com/drive/folders/1zTGB-0OFuZNmddiRxIZBuMcghilOHfTD?usp=sharing";

  // Fetch documents from Firestore
  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, "documents"), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);
      const docsList: Document[] = [];
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        docsList.push({
          id: docSnap.id,
          fileName: data.fileName,
          fileSize: data.fileSize || 0,
          fileType: data.fileType || "",
          fileUrl: data.fileUrl || "",
          googleDriveUrl: data.googleDriveUrl || "",
          department: data.department as Department,
          uploadedBy: data.uploadedBy,
          uploaderId: data.uploaderId,
          notes: data.notes || "",
          createdAt: data.createdAt || ""
        });
      });
      setDocuments(docsList);
    } catch (err) {
      console.error("Error loading documents:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  // Filter documents based on selection, search and tabs
  const filteredDocuments = documents.filter((docItem) => {
    const matchesDept = selectedDept === "ทั้งหมด" || docItem.department === selectedDept;
    const matchesUploader = selectedUploader === "ทั้งหมด" || docItem.uploadedBy === selectedUploader;
    
    const term = searchQuery.toLowerCase().trim();
    const matchesSearch = 
      docItem.fileName.toLowerCase().includes(term) ||
      docItem.notes.toLowerCase().includes(term) ||
      docItem.uploadedBy.toLowerCase().includes(term);

    return matchesDept && matchesUploader && matchesSearch;
  });

  // Get unique uploaders list for the filter dropdown
  const uniqueUploaders = Array.from(new Set(documents.map(d => d.uploadedBy)));

  // Admin access gate
  const handleAdminPanelRequest = () => {
    if (currentUser.role === "admin") {
      setIsAdminOpen(true);
    } else {
      setShowAdminAuthModal(true);
      setAdminAuthInput("");
      setAdminAuthError("");
    }
  };

  const handleAdminAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminAuthInput === "Huaimun1234") {
      setShowAdminAuthModal(false);
      setIsAdminOpen(true);
    } else {
      setAdminAuthError("รหัสผ่านไม่ถูกต้องสำหรับสิทธิ์ผู้ดูแลระบบ");
    }
  };

  // Helper to get file icons
  const getFileIcon = (fileType: string) => {
    const type = fileType.toLowerCase();
    if (type.includes("pdf")) {
      return <div className="p-3 bg-rose-950/40 text-rose-400 border border-rose-900/40 rounded-xl shrink-0"><FileText className="w-6 h-6" /></div>;
    } else if (type.includes("sheet") || type.includes("excel") || type.includes("csv")) {
      return <div className="p-3 bg-emerald-950/40 text-emerald-400 border border-emerald-900/40 rounded-xl shrink-0"><FileSpreadsheet className="w-6 h-6" /></div>;
    } else if (type.includes("image")) {
      return <div className="p-3 bg-blue-950/40 text-blue-400 border border-blue-900/40 rounded-xl shrink-0"><ImageIcon className="w-6 h-6" /></div>;
    } else if (type.includes("zip") || type.includes("rar") || type.includes("7z")) {
      return <div className="p-3 bg-purple-950/40 text-purple-400 border border-purple-900/40 rounded-xl shrink-0"><FileArchive className="w-6 h-6" /></div>;
    }
    return <div className="p-3 bg-slate-900 text-slate-400 border border-slate-800 rounded-xl shrink-0"><FileText className="w-6 h-6" /></div>;
  };

  // Helper to format file size
  const formatSize = (bytes: number) => {
    if (bytes === 0) return "-";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  return (
    <div id="dashboard-container" className="min-h-screen bg-[#0d1117] text-slate-300 font-sans flex flex-col">
      {/* HEADER BANNER */}
      <header className="bg-[#161b22] border-b border-slate-800 text-white shadow-lg relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            {/* Circular Logo with border */}
            <div className="w-20 h-20 bg-[#0d1117] rounded-full p-0.5 overflow-hidden border-2 border-indigo-500/30 shadow-inner flex items-center justify-center shrink-0">
              <img
                src={logoUrl}
                alt="โลโก้โรงเรียนบ้านห้วยมุ่น"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                  const parent = e.currentTarget.parentElement;
                  if (parent) {
                    const fallback = document.createElement("div");
                    fallback.className = "text-indigo-400 font-bold text-xl";
                    fallback.innerText = "HM";
                    parent.appendChild(fallback);
                  }
                }}
              />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">ระบบคลังเอกสารออนไลน์</h1>
              <p className="text-indigo-400 text-xs sm:text-sm font-medium">โรงเรียนบ้านห้วยมุ่น สำนักงานเขตพื้นที่การศึกษาประถมศึกษาอุตรดิตถ์ เขต 1</p>
            </div>
          </div>

          {/* User profile & actions */}
          <div className="flex items-center space-x-3 bg-[#0d1117] p-2.5 rounded-2xl border border-slate-800 backdrop-blur-sm self-stretch md:self-auto justify-between md:justify-start">
            <div className="text-left px-2">
              <span className="text-[10px] text-indigo-300 block font-semibold uppercase tracking-wider">ผู้เข้าใช้งานขณะนี้</span>
              <span className="text-xs font-bold flex items-center space-x-1 text-white">
                <UserCheck className="w-3.5 h-3.5 text-emerald-400 inline" />
                <span>{currentUser.name}</span>
              </span>
              <span className="text-[10px] text-slate-400 block">{currentUser.department}</span>
            </div>
            
            <div className="flex space-x-1 shrink-0">
              <button
                onClick={handleAdminPanelRequest}
                className="p-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl transition-all duration-200 shadow-sm flex items-center space-x-1 text-xs font-bold"
                title="เข้าสู่ระบบผู้ดูแลระบบ"
              >
                <Lock className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">ระบบหลังบ้าน</span>
              </button>
              
              <button
                onClick={onLogout}
                className="p-2 bg-red-700 hover:bg-red-800 text-white rounded-xl transition-colors duration-200 flex items-center space-x-1 text-xs font-bold"
                title="ออกจากระบบ"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">ออกจากระบบ</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* QUICK DRIVE DIRECTORY BANNER */}
      <section className="bg-[#161b22]/70 border-y border-slate-800/80 py-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
          <div className="flex items-center space-x-2.5 text-amber-500">
            <FolderOpen className="w-5 h-5 text-amber-500 shrink-0" />
            <span className="font-medium text-slate-200">โฟลเดอร์เก็บเอกสาร Google Drive ส่วนกลางของหน่วยงาน</span>
          </div>
          <a
            href={googleDriveFolderUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs inline-flex items-center space-x-1.5 shadow-lg shadow-indigo-600/20 transition-all"
          >
            <span>เปิด Google Drive ของโรงเรียน</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </section>

      {/* MAIN CONTAINER */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col space-y-6">
        
        {/* ACTION BAR: SEARCH, DROPDOWNS & UPLOAD BUTTON */}
        <div className="bg-[#161b22] p-4 rounded-2xl shadow-2xl border border-slate-800 flex flex-col lg:flex-row gap-4 items-center justify-between">
          
          {/* Search box */}
          <div className="relative w-full lg:max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
              <Search className="w-5 h-5" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาตามชื่อไฟล์, คำอธิบาย หรือผู้อัปโหลด..."
              className="pl-10 pr-4 block w-full py-2.5 bg-[#0d1117] border border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-200 placeholder-slate-500"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto shrink-0 items-stretch sm:items-center">
            {/* Uploader filter dropdown */}
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-slate-400 whitespace-nowrap">ครูผู้อัปโหลด:</span>
              <select
                value={selectedUploader}
                onChange={(e) => setSelectedUploader(e.target.value)}
                className="block w-full sm:w-48 py-2 px-3 bg-[#0d1117] border border-slate-700 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-300 font-medium"
              >
                <option value="ทั้งหมด">ทั้งหมดทุกท่าน</option>
                {uniqueUploaders.map(uploader => (
                  <option key={uploader} value={uploader}>{uploader}</option>
                ))}
              </select>
            </div>

            {/* Upload Button */}
            <button
              onClick={() => setIsUploadOpen(true)}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-lg shadow-indigo-600/20 hover:shadow-xl transition-all duration-200 flex items-center justify-center space-x-2 shrink-0"
            >
              <Upload className="w-4 h-4" />
              <span>อัปโหลดเอกสารใหม่</span>
            </button>
          </div>
        </div>

        {/* DEPARTMENT TABS SYSTEM */}
        <div className="border-b border-slate-800">
          <nav className="flex flex-wrap -mb-px gap-1 sm:gap-2">
            <button
              onClick={() => setSelectedDept("ทั้งหมด")}
              className={`pb-3.5 pt-2 px-4 text-sm font-bold border-b-2 transition-all duration-200 ${
                selectedDept === "ทั้งหมด"
                  ? "border-indigo-500 text-indigo-400"
                  : "border-transparent text-slate-400 hover:text-white hover:border-slate-700"
              }`}
            >
              เอกสารทั้งหมด ({documents.length})
            </button>
            {DEPARTMENTS.map((dept) => {
              const count = documents.filter((d) => d.department === dept).length;
              return (
                <button
                  key={dept}
                  onClick={() => setSelectedDept(dept)}
                  className={`pb-3.5 pt-2 px-4 text-sm font-bold border-b-2 transition-all duration-200 ${
                    selectedDept === dept
                      ? "border-indigo-500 text-indigo-400"
                      : "border-transparent text-slate-400 hover:text-white hover:border-slate-700"
                  }`}
                >
                  {dept} ({count})
                </button>
              );
            })}
          </nav>
        </div>

        {/* DOCUMENTS GRID LIST */}
        {loading ? (
          <div className="py-24 text-center">
            <svg className="animate-spin h-10 w-10 text-indigo-500 mx-auto" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <p className="text-slate-500 text-sm mt-4 font-semibold">กำลังดาวน์โหลดข้อมูลคลังเอกสาร...</p>
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="py-20 bg-[#161b22] rounded-2xl border border-slate-800 text-center shadow-2xl">
            <FileUp className="w-12 h-12 text-slate-600 mx-auto stroke-[1.5]" />
            <p className="text-slate-200 font-bold text-md mt-4">ไม่พบเอกสารตรงตามเงื่อนไข</p>
            <p className="text-slate-500 text-xs mt-1 max-w-sm mx-auto leading-relaxed">
              ไม่มีเอกสารที่อัปโหลดในฝ่ายงานนี้ หรือลองเปลี่ยนคำค้นหาใหม่อีกครั้ง หรือเริ่มอัปโหลดเอกสารชิ้นแรกเข้าสู่ระบบได้เลย!
            </p>
            <button
              onClick={() => setIsUploadOpen(true)}
              className="mt-4 inline-flex items-center space-x-1.5 px-4 py-2 bg-indigo-950/40 text-indigo-400 hover:bg-indigo-900/50 border border-indigo-900/30 rounded-xl text-xs font-bold transition-all"
            >
              <Upload className="w-4.5 h-4.5" />
              <span>เริ่มอัปโหลดไฟล์แรก</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDocuments.map((docItem) => (
              <div 
                key={docItem.id} 
                className="bg-[#161b22] rounded-2xl border border-slate-800/80 shadow-2xl hover:border-indigo-500/30 transition-all duration-300 flex flex-col overflow-hidden group"
              >
                {/* File Header */}
                <div className="p-5 flex items-start space-x-4 border-b border-slate-800/60">
                  {getFileIcon(docItem.fileType)}
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-white text-sm leading-snug group-hover:text-indigo-400 transition-colors line-clamp-2" title={docItem.fileName}>
                      {docItem.fileName}
                    </h3>
                    
                    {/* Department badge */}
                    <div className="mt-1.5 flex flex-wrap gap-1.5 items-center">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-950/50 text-indigo-400 border border-indigo-900/40">
                        {docItem.department}
                      </span>
                      {docItem.fileSize > 0 && (
                        <span className="text-[10px] text-slate-500 font-mono">
                          {formatSize(docItem.fileSize)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Notes if present */}
                <div className="px-5 py-3.5 bg-[#0d1117]/50 flex-1 border-b border-slate-800/40">
                  <p className="text-xs text-slate-400 leading-relaxed italic line-clamp-3">
                    {docItem.notes ? `"${docItem.notes}"` : "ไม่มีคำอธิบายหรือรายละเอียดเพิ่มเติมสำหรับไฟล์เอกสารนี้"}
                  </p>
                </div>

                {/* Metadata info */}
                <div className="px-5 py-3 text-[11px] text-slate-500 flex items-center justify-between border-b border-slate-800/40">
                  <div>
                    <span className="block text-slate-500">ผู้อัปโหลด:</span>
                    <span className="font-bold text-slate-300 text-xs">{docItem.uploadedBy}</span>
                  </div>
                  <div className="text-right">
                    <span className="block text-slate-500">วันที่:</span>
                    <span className="font-semibold text-slate-300">
                      {new Date(docItem.createdAt).toLocaleDateString("th-TH", {
                        year: "numeric",
                        month: "short",
                        day: "numeric"
                      })}
                    </span>
                  </div>
                </div>

                {/* Download / Share Actions */}
                <div className="p-4 bg-[#161b22] grid grid-cols-2 gap-2 text-center">
                  {docItem.fileUrl ? (
                    <a
                      href={docItem.fileUrl}
                      download
                      className="py-2 px-3 bg-[#0d1117] hover:bg-slate-800 text-indigo-400 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 shadow-sm border border-slate-800"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>ดาวน์โหลดไฟล์</span>
                    </a>
                  ) : (
                    <button
                      disabled
                      className="py-2 px-3 bg-slate-900 text-slate-600 rounded-xl text-xs font-medium cursor-not-allowed flex items-center justify-center space-x-1.5 border border-slate-800"
                    >
                      <span>ไม่มีไฟล์แชร์ตรง</span>
                    </button>
                  )}

                  {docItem.googleDriveUrl ? (
                    <a
                      href={docItem.googleDriveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 bg-[#0d1117] hover:bg-slate-800 text-emerald-400 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 shadow-sm border border-slate-800"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>เปิดดูใน Drive</span>
                    </a>
                  ) : (
                    <a
                      href={googleDriveFolderUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 bg-[#0d1117] hover:bg-slate-800 text-amber-500 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 shadow-sm border border-slate-800"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Drive ส่วนกลาง</span>
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="bg-[#161b22] text-slate-500 py-6 mt-12 border-t border-slate-800 text-center text-xs">
        <div className="max-w-7xl mx-auto px-4">
          <p>© {new Date().getFullYear()} ระบบคลังสารสนเทศเอกสาร โรงเรียนบ้านห้วยมุ่น. สงวนลิขสิทธิ์.</p>
          <p className="mt-1 text-slate-600">พัฒนาโดยระบบคลังเอกสารและงานสารสนเทศเพื่อความสะดวกและรวดเร็วในการบริหารงานภายในหน่วยงาน</p>
        </div>
      </footer>

      {/* MODAL: UPLOAD FORM */}
      {isUploadOpen && (
        <UploadForm
          currentUser={currentUser}
          onUploadSuccess={() => {
            fetchDocuments();
          }}
          onClose={() => setIsUploadOpen(false)}
        />
      )}

      {/* MODAL: ADMIN ACCESS PASSWORD PROMPT */}
      {showAdminAuthModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#161b22] rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-800 space-y-4 text-slate-300">
            <div className="flex items-center space-x-2 text-amber-500">
              <Lock className="w-5 h-5" />
              <h3 className="font-bold text-white">รหัสผ่านควบคุมผู้ดูแลระบบ</h3>
            </div>
            
            <p className="text-xs text-slate-400 leading-relaxed">
              สิทธิ์ของคุณเป็น "คุณครูทั่วไป" หากต้องการเข้าใช้หน้าต่างควบคุมระบบหลังบ้าน กรุณากรอกรหัสผ่านผู้ดูแลระบบ (Admin)
            </p>

            <form onSubmit={handleAdminAuthSubmit} className="space-y-3">
              {adminAuthError && (
                <div className="text-xs text-red-400 bg-red-950/40 p-2 rounded-lg border border-red-900/50">
                  {adminAuthError}
                </div>
              )}
              <input
                type="password"
                required
                value={adminAuthInput}
                onChange={(e) => setAdminAuthInput(e.target.value)}
                placeholder="กรอกรหัสผ่าน Admin"
                className="block w-full px-3 py-2 bg-[#0d1117] border border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200"
              />
              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdminAuthModal(false)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-400 hover:bg-slate-800 rounded-lg transition-colors"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold shadow-lg shadow-amber-600/10"
                >
                  เข้าสู่ระบบหลังบ้าน
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL/VIEW: ADMIN PANEL CONTAINER */}
      {isAdminOpen && (
        <AdminPanel
          currentUser={currentUser}
          documents={documents}
          refreshDocuments={fetchDocuments}
          onClose={() => {
            setIsAdminOpen(false);
            fetchDocuments(); // Refresh to catch changes from backoffice
          }}
        />
      )}
    </div>
  );
}
