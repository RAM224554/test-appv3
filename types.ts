
export enum View {
  LOGIN = 'LOGIN',
  VOTING = 'VOTING',
  SELECTION = 'SELECTION',
  RESULTS = 'RESULTS',
  ADMIN_LOGIN = 'ADMIN_LOGIN',
  ADMIN_DASHBOARD = 'ADMIN_DASHBOARD',
  MANUAL = 'MANUAL'
}

export interface User {
  studentId: string;
  department: string;
}

export interface Candidate {
  id: number;
  name: string;
  number: number;
  description: string;
  image: string;
  votes: number;
  candidateDept: string;
}

export interface VoteRecord {
  studentId: string;
  department: string;
  votedFor: number | 'none';
  timestamp: string;
}

export const DEPARTMENTS = [
  "แผนกช่างยนต์",
  "แผนกช่างกลโรงงาน",
  "แผนกช่างเชื่อมโลหะ",
  "แผนกช่างไฟฟ้า",
  "แผนกช่างอิเล็กทรอนิกส์",
  "แผนกเมคคาทรอนิกส์",
  "แผนกเทคนิคคอมพิวเตอร์",
  "แผนกการบัญชี",
  "แผนกการตลาด",
  "แผนกธุรกิจค้าปลีก",
  "แผนกโลจิสติกส์",
  "แผนกธุรกิจดิจิทัล",
  "แผนกการโรงแรม",
  "แผนกการท่องเที่ยว",
  "แผนกอาหารและโภชนาการ"
];

export const DEPARTMENT_COLORS: Record<string, string> = {
  "แผนกช่างยนต์": "#ef4444", 
  "แผนกช่างกลโรงงาน": "#22c55e", 
  "แผนกช่างเชื่อมโลหะ": "#78350f", 
  "แผนกช่างไฟฟ้า": "#38bdf8", 
  "แผนกช่างอิเล็กทรอนิกส์": "#a855f7", 
  "แผนกเมคคาทรอนิกส์": "#a855f7", 
  "แผนกเทคนิคคอมพิวเตอร์": "#94a3b8", 
  "แผนกการบัญชี": "#f472b6", 
  "แผนกการตลาด": "#fb7185", 
  "แผนกธุรกิจค้าปลีก": "#fb7185", 
  "แผนกโลจิสติกส์": "#f97316", 
  "แผนกธุรกิจดิจิทัล": "#facc15", 
  "แผนกการโรงแรม": "#d946ef", 
  "แผนกการท่องเที่ยว": "#7f1d1d", 
  "แผนกอาหารและโภชนาการ": "#4338ca" 
};
