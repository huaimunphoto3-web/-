export type Role = "admin" | "teacher";

export type Department = 
  | "งานวิชาการ" 
  | "งานงบประมาณ" 
  | "งานบุคคล" 
  | "งานบริหารทั่วไป" 
  | "งานธุรการ";

export const DEPARTMENTS: Department[] = [
  "งานวิชาการ",
  "งานงบประมาณ",
  "งานบุคคล",
  "งานบริหารทั่วไป",
  "งานธุรการ"
];

export interface User {
  id: string;
  name: string;
  username: string;
  password?: string; // Optional for safety when displaying, though stored in Firestore
  role: Role;
  department: Department | "ทั้งหมด";
  createdAt: string;
}

export interface Document {
  id: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  fileUrl: string; // Path on the server, e.g., /uploads/...
  googleDriveUrl?: string; // Shared link on Google Drive
  department: Department;
  uploadedBy: string; // Name of the teacher
  uploaderId: string; // Username or user ID
  notes: string;
  createdAt: string;
}
