// 1. تعريف الأدوار المتاحة في المنصة
export enum UserRole {
  STUDENT = 'student',
  DOCTOR = 'doctor',
  QA = 'qa',
  ADMIN = 'admin'
}

// 2. تعريف شكل بيانات المستخدم
export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole; // هنا التفرقة اللي سألت عليها
}
