import React, { useState, useEffect } from "react";
import { collection, getDocs, addDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { Department, DEPARTMENTS, User } from "../types";
import { Upload, Link as LinkIcon, FileText, X, AlertCircle, CheckCircle, ExternalLink } from "lucide-react";

interface UploadFormProps {
  currentUser: { id: string; name: string; role: "admin" | "teacher"; department: string; username: string };
  onUploadSuccess: () => void;
  onClose: () => void;
}

export default function UploadForm({ currentUser, onUploadSuccess, onClose }: UploadFormProps) {
  const [fileName, setFileName] = useState("");
  const [department, setDepartment] = useState<Department>("งานวิชาการ");
  const [uploadedBy, setUploadedBy] = useState("");
  const [googleDriveUrl, setGoogleDriveUrl] = useState("");
  const [notes, setNotes] = useState("");
  
  const [file, setFile] = useState<File | null>(null);
  const [teachers, setTeachers] = useState<User[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Load list of teachers so the user can select who is uploading
  useEffect(() => {
    async function loadTeachers() {
      try {
        const querySnapshot = await getDocs(collection(db, "users"));
        const teacherList: User[] = [];
        querySnapshot.forEach((docSnap) => {
          const data = docSnap.data();
          teacherList.push({
            id: docSnap.id,
            name: data.name,
            username: data.username,
            role: data.role as any,
            department: data.department as any,
            createdAt: data.createdAt
          });
        });
        setTeachers(teacherList);
        
        // Default uploadedBy to current logged-in user name
        const match = teacherList.find(t => t.username === currentUser.username);
        if (match) {
          setUploadedBy(match.name);
        } else {
          setUploadedBy(currentUser.name);
        }

        // Default department to current user's department if valid
        if (DEPARTMENTS.includes(currentUser.department as any)) {
          setDepartment(currentUser.department as Department);
        }
      } catch (err) {
        console.error("Error loading teachers:", err);
      }
    }
    loadTeachers();
  }, [currentUser]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      setFile(droppedFile);
      setFileName(droppedFile.name);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      setFileName(selectedFile.name);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    if (!fileName) {
      setError("กรุณากรอกชื่อไฟล์หรืออัปโหลดไฟล์เอกสาร");
      return;
    }

    if (!uploadedBy) {
      setError("กรุณาเลือกผู้ที่จะอัปโหลดข้อมูล");
      return;
    }

    setUploading(true);

    try {
      let finalFileUrl = "";
      let finalFileSize = 0;
      let finalFileType = "application/octet-stream";

      // 1. Upload local file if selected
      if (file) {
        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          const errData = await response.json();
          throw new Error(errData.error || "ไม่สามารถอัปโหลดไฟล์ไปยังเซิร์ฟเวอร์ได้");
        }

        const data = await response.json();
        finalFileUrl = data.fileUrl;
        finalFileSize = data.fileSize;
        finalFileType = data.mimeType;
      }

      // 2. Save document record to Firestore
      const docRef = await addDoc(collection(db, "documents"), {
        fileName,
        fileSize: finalFileSize || 0,
        fileType: finalFileType,
        fileUrl: finalFileUrl,
        googleDriveUrl: googleDriveUrl || "https://drive.google.com/drive/folders/1zTGB-0OFuZNmddiRxIZBuMcghilOHfTD?usp=sharing",
        department,
        uploadedBy,
        uploaderId: currentUser.id,
        notes,
        createdAt: new Date().toISOString(),
      });

      setSuccess(true);
      setFile(null);
      setFileName("");
      setGoogleDriveUrl("");
      setNotes("");
      
      setTimeout(() => {
        onUploadSuccess();
        onClose();
      }, 1500);

    } catch (err: any) {
      console.error("Upload error:", err);
      setError(err.message || "เกิดข้อผิดพลาดในการบันทึกข้อมูลเอกสาร");
    } finally {
      setUploading(false);
    }
  };

  const driveFolderUrl = "https://drive.google.com/drive/folders/1zTGB-0OFuZNmddiRxIZBuMcghilOHfTD?usp=sharing";

  return (
    <div id="upload-modal" className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#161b22] rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-800 flex flex-col overflow-hidden max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#1c2128]/60">
          <div className="flex items-center space-x-2">
            <Upload className="w-6 h-6 text-indigo-400" />
            <h3 className="text-lg font-bold text-white">อัปโหลดไฟล์เอกสารใหม่</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="bg-red-950/40 text-red-400 p-3.5 rounded-xl text-sm border border-red-900/50 flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="bg-emerald-950/40 text-emerald-400 p-3.5 rounded-xl text-sm border border-emerald-900/50 flex items-center space-x-2">
              <CheckCircle className="w-5 h-5 shrink-0" />
              <span>บันทึกข้อมูลเอกสารเสร็จเรียบร้อยแล้ว!</span>
            </div>
          )}

          {/* Google Drive Guideline Banner */}
          <div className="bg-amber-950/20 border border-amber-900/40 p-4 rounded-xl text-sm text-slate-300 space-y-2">
            <div className="flex items-center space-x-2 text-amber-400 font-semibold">
              <ExternalLink className="w-4 h-4" />
              <span>โฟลเดอร์ Google Drive สำหรับจัดเก็บของโรงเรียน</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              * ข้อมูลจะถูกจัดเก็บไว้ใน Google Drive ส่วนกลาง ID: <span className="font-mono bg-amber-950/80 px-1 rounded text-amber-300 border border-amber-900/40">1zTGB-0OFuZNmddiRxIZBuMcghilOHfTD</span> คุณครูสามารถเปิดโฟลเดอร์เพื่ออัปโหลดไฟล์หรือเพิ่มลิงก์แชร์มาใส่ในระบบได้โดยตรงเพื่อความเป็นระเบียบเรียบร้อย
            </p>
            <div className="pt-1">
              <a
                href={driveFolderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1.5 text-xs font-semibold text-amber-400 hover:text-amber-300 underline"
              >
                <span>เปิดโฟลเดอร์ Google Drive โรงเรียน</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* File Drag and Drop */}
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-300">อัปโหลดไฟล์เข้าเครื่องแม่ข่าย (เซิร์ฟเวอร์)</label>
            <div
              className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all duration-200 ${
                dragActive
                  ? "border-indigo-500 bg-indigo-950/20"
                  : file
                  ? "border-emerald-500 bg-emerald-950/10"
                  : "border-slate-800 bg-[#0d1117] hover:border-indigo-500/40 hover:bg-[#161b22]"
              }`}
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
            >
              <input
                id="file-upload-input"
                type="file"
                className="hidden"
                onChange={handleFileChange}
              />
              <label htmlFor="file-upload-input" className="cursor-pointer flex flex-col items-center space-y-2">
                <div className="p-3 bg-slate-800 rounded-full text-indigo-400">
                  <Upload className="w-6 h-6" />
                </div>
                {file ? (
                  <div className="text-sm">
                    <span className="font-semibold text-emerald-400">เลือกไฟล์แล้ว: </span>
                    <span className="text-slate-200 font-mono text-xs">{file.name}</span>
                    <p className="text-xs text-slate-500 mt-1">({(file.size / (1024 * 1024)).toFixed(2)} MB)</p>
                  </div>
                ) : (
                  <div>
                    <span className="text-sm font-semibold text-indigo-400">คลิกเพื่อเลือกไฟล์</span>
                    <span className="text-sm text-slate-400"> หรือลากไฟล์มาวางที่นี่</span>
                    <p className="text-xs text-slate-500 mt-1">รองรับไฟล์เอกสาร รูปภาพ PDF Word Excel ทุกประเภท ขนาดสูงสุด 100MB</p>
                  </div>
                )}
              </label>
            </div>
          </div>

          {/* Title input */}
          <div>
            <label htmlFor="doc-title" className="block text-sm font-semibold text-slate-300 mb-1">
              ชื่อไฟล์เอกสาร / หัวข้อเรื่อง <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                <FileText className="w-5 h-5" />
              </div>
              <input
                id="doc-title"
                type="text"
                required
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                className="pl-10 block w-full px-3.5 py-2.5 bg-[#0d1117] border border-slate-700 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-slate-200 placeholder:text-slate-600"
                placeholder="เช่น รายงานการสอนประจำสัปดาห์, แผนการเงินโรงเรียน"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Department select */}
            <div>
              <label htmlFor="doc-dept" className="block text-sm font-semibold text-slate-300 mb-1">
                ฝ่ายงานที่รับผิดชอบ <span className="text-red-500">*</span>
              </label>
              <select
                id="doc-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value as Department)}
                className="block w-full px-3.5 py-2.5 bg-[#0d1117] border border-slate-700 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-slate-200"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept} className="bg-[#161b22]">
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            {/* Uploaded by teacher dropdown */}
            <div>
              <label htmlFor="doc-uploader" className="block text-sm font-semibold text-slate-300 mb-1">
                ชื่อผู้อัปโหลดเอกสาร <span className="text-red-500">*</span>
              </label>
              <select
                id="doc-uploader"
                value={uploadedBy}
                onChange={(e) => setUploadedBy(e.target.value)}
                className="block w-full px-3.5 py-2.5 bg-[#0d1117] border border-slate-700 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-slate-200"
              >
                <option value="" className="bg-[#161b22]">-- เลือกรายชื่อครูผู้อัปโหลด --</option>
                {teachers.map((teacher) => (
                  <option key={teacher.id} value={teacher.name} className="bg-[#161b22]">
                    {teacher.name} ({teacher.department})
                  </option>
                ))}
                {/* Fallback option in case user list is still loading or empty */}
                {!teachers.some(t => t.name === uploadedBy) && uploadedBy && (
                  <option value={uploadedBy} className="bg-[#161b22]">{uploadedBy}</option>
                )}
              </select>
            </div>
          </div>

          {/* Google Drive share link option */}
          <div>
            <label htmlFor="doc-drive-url" className="block text-sm font-semibold text-slate-300 mb-1">
              ลิงก์แชร์เอกสาร Google Drive (ถ้ามี)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                <LinkIcon className="w-5 h-5" />
              </div>
              <input
                id="doc-drive-url"
                type="url"
                value={googleDriveUrl}
                onChange={(e) => setGoogleDriveUrl(e.target.value)}
                className="pl-10 block w-full px-3.5 py-2.5 bg-[#0d1117] border border-slate-700 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-slate-200 placeholder:text-slate-600"
                placeholder="ลิงก์แชร์จากโฟลเดอร์ Google Drive โรงเรียน"
              />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              เช่น ลิงก์ตรงของไฟล์ที่อัปโหลดไปแล้วใน Google Drive เพื่อให้คนอื่นเปิดดูและนำไปใช้งานได้ง่าย
            </p>
          </div>

          {/* Notes */}
          <div>
            <label htmlFor="doc-notes" className="block text-sm font-semibold text-slate-300 mb-1">
              คำอธิบายรายละเอียด / หมายเหตุ
            </label>
            <textarea
              id="doc-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="block w-full px-3.5 py-2 bg-[#0d1117] border border-slate-700 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-slate-200 placeholder:text-slate-600"
              placeholder="กรอกรายละเอียดสั้นๆ เกี่ยวกับเอกสารนี้ เช่น ส่งแผนปีการศึกษา 2569 บันทึกเสนอขออนุมัติ"
            />
          </div>
        </form>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#1c2128]/40 border-t border-slate-800 flex items-center justify-end space-x-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-semibold text-slate-400 hover:bg-slate-800 rounded-xl transition-colors duration-200"
          >
            ยกเลิก
          </button>
          <button
            onClick={handleSubmit}
            disabled={uploading}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-lg shadow-indigo-600/20 transition-colors duration-200 flex items-center space-x-2 disabled:opacity-50"
          >
            {uploading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>กำลังบันทึกข้อมูล...</span>
              </>
            ) : (
              <span>บันทึกและอัปโหลด</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
