export type Role = 'student' | 'mentor' | 'admin';

export interface Profile {
  id: string;
  role: Role;
  name: string;
  email: string;
  phone: string;
  avatar: string | null;
  created_at: string;
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  description: string;
  poster: string | null;
  banner: string | null;
  price: number;
  discount: number;
  duration: string;
  language: string;
  total_classes: number;
  instructor: string;
  category: string;
  published: boolean;
  featured: boolean;
  archived: boolean;
  created_at: string;
}

export interface CourseMentor {
  id: string;
  course_id: string;
  mentor_id: string;
  created_at: string;
  course?: Course;
  profile?: Profile;
}

export interface PaymentRequest {
  id: string;
  student_id: string;
  course_id: string;
  payment_method: string;
  sender_phone: string;
  student_name: string;
  transaction_id: string;
  screenshot_path: string | null;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  admin_note: string | null;
  created_at: string;
  course?: Course;
  profile?: Profile;
}

export interface Enrollment {
  id: string;
  student_id: string;
  course_id: string;
  payment_request_id: string | null;
  status: 'active' | 'revoked';
  progress: number;
  enrolled_at: string;
  course?: Course;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  student_id: string;
  course_id: string;
  payment_request_id: string | null;
  amount: number;
  pdf_path: string | null;
  created_at: string;
  course?: Course;
}

export interface CourseVideo {
  id: string;
  course_id: string;
  title: string;
  storage_path: string;
  duration: string;
  order_no: number;
  uploaded_by: string | null;
  created_at: string;
}

export interface PdfNote {
  id: string;
  course_id: string;
  title: string;
  storage_path: string;
  uploaded_by: string | null;
  created_at: string;
}

export interface Assignment {
  id: string;
  course_id: string;
  title: string;
  description: string;
  storage_path: string | null;
  due_date: string | null;
  uploaded_by: string | null;
  created_at: string;
}

export interface SupportTicket {
  id: string;
  student_id: string;
  title: string;
  category: string;
  message: string;
  screenshot_path: string | null;
  status: 'open' | 'answered' | 'closed';
  admin_reply: string | null;
  created_at: string;
  updated_at: string;
  profile?: Profile;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  created_at: string;
}

export interface Announcement {
  id: string;
  course_id: string;
  title: string;
  description: string;
  created_by: string | null;
  created_at: string;
}

export interface Certificate {
  id: string;
  student_id: string;
  course_id: string;
  certificate_url: string | null;
  issued_at: string;
  course?: Course;
}

export interface PaymentMethod {
  id: string;
  method: string;
  phone: string;
  label: string;
  active: boolean;
}

export interface Setting {
  id: string;
  key: string;
  value: string;
}
