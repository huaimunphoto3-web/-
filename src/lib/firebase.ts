import { initializeApp } from "firebase/app";
import { 
  getFirestore, 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  getDoc,
  deleteDoc, 
  updateDoc, 
  query, 
  where,
  addDoc,
  serverTimestamp
} from "firebase/firestore";

const firebaseConfig = {
  projectId: "ai-studio-applet-webapp-5f53f",
  appId: "1:857808163320:web:7656b82bb195e4fb35460d",
  apiKey: "AIzaSyB2NQVsGZfKcm0gtrfYuW-31b1S7mrqrE4",
  authDomain: "ai-studio-applet-webapp-5f53f.firebaseapp.com",
  storageBucket: "ai-studio-applet-webapp-5f53f.firebasestorage.app",
  messagingSenderId: "857808163320"
};

const app = initializeApp(firebaseConfig);

// Initialize Firestore with specific databaseId from config
export const db = getFirestore(app, "ai-studio-bfb7f0f9-bc65-4829-9ff1-766e84b5ba64");

// Self-seeding function to populate initial users and settings
export async function seedDatabaseIfEmpty() {
  try {
    const usersRef = collection(db, "users");
    const snapshot = await getDocs(usersRef);
    
    if (snapshot.empty) {
      console.log("Firestore is empty. Seeding initial users...");
      
      const initialUsers = [
        {
          id: "admin",
          name: "ผู้ดูแลระบบ (Admin)",
          username: "admin",
          password: "Huaimun1234",
          role: "admin",
          department: "ทั้งหมด"
        },
        {
          id: "academic_user",
          name: "ครูสมศรี วิชาการ",
          username: "academic",
          password: "123456",
          role: "teacher",
          department: "งานวิชาการ"
        },
        {
          id: "budget_user",
          name: "ครูประหยัด งบประมาณ",
          username: "budget",
          password: "123456",
          role: "teacher",
          department: "งานงบประมาณ"
        },
        {
          id: "personnel_user",
          name: "ครูสมชาย บุคคล",
          username: "personnel",
          password: "123456",
          role: "teacher",
          department: "งานบุคคล"
        },
        {
          id: "general_user",
          name: "ครูอำนวย บริหารทั่วไป",
          username: "general",
          password: "123456",
          role: "teacher",
          department: "งานบริหารทั่วไป"
        },
        {
          id: "clerical_user",
          name: "ครูประณีต ธุรการ",
          username: "clerical",
          password: "123456",
          role: "teacher",
          department: "งานธุรการ"
        }
      ];

      for (const user of initialUsers) {
        await setDoc(doc(db, "users", user.id), {
          name: user.name,
          username: user.username,
          password: user.password,
          role: user.role,
          department: user.department,
          createdAt: new Date().toISOString()
        });
      }

      // Add a sample document
      await setDoc(doc(db, "documents", "sample_doc_1"), {
        fileName: "คู่มือการใช้งานระบบคลังเอกสาร.pdf",
        fileSize: 102400,
        fileType: "application/pdf",
        fileUrl: "",
        googleDriveUrl: "https://drive.google.com/drive/folders/1zTGB-0OFuZNmddiRxIZBuMcghilOHfTD?usp=sharing",
        department: "งานบริหารทั่วไป",
        uploadedBy: "ผู้ดูแลระบบ (Admin)",
        uploaderId: "admin",
        notes: "คู่มือแนะนำการอัปโหลดไฟล์และการแชร์ลิงก์ภายในโรงเรียนบ้านห้วยมุ่น",
        createdAt: new Date().toISOString()
      });

      console.log("Seeding completed successfully.");
    }
  } catch (error) {
    console.error("Error seeding database:", error);
  }
}
