export interface Workspace {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  address: string | null;
  timezone: string;
  contact_email: string | null;
  is_active: boolean;
  onboarding_step: number;
  created_at: string;
}

export interface Profile {
  id: string;
  workspace_id: string | null;
  full_name: string | null;
  role: "owner" | "staff";
  permissions: {
    inbox: boolean;
    bookings: boolean;
    forms: boolean;
    inventory: boolean;
  };
  created_at: string;
}

export interface Contact {
  id: string;
  workspace_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  source: "contact_form" | "booking" | "manual";
  created_at: string;
}

export interface Conversation {
  id: string;
  workspace_id: string;
  contact_id: string;
  status: "open" | "closed";
  automation_paused: boolean;
  last_message_at: string;
  created_at: string;
  contact?: Contact;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_type: "contact" | "staff" | "system";
  sender_id: string | null;
  channel: "email" | "sms" | "system";
  content: string;
  created_at: string;
}

export interface BookingType {
  id: string;
  workspace_id: string;
  name: string;
  duration_minutes: number;
  location: string | null;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Availability {
  id: string;
  workspace_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
}

export interface Booking {
  id: string;
  workspace_id: string;
  contact_id: string;
  booking_type_id: string;
  date: string;
  start_time: string;
  end_time: string;
  status: "confirmed" | "completed" | "no_show" | "cancelled";
  notes: string | null;
  created_at: string;
  contact?: Contact;
  booking_type?: BookingType;
}

export interface FormTemplate {
  id: string;
  workspace_id: string;
  name: string;
  type: string;
  fields: FormField[];
  linked_booking_type_id: string | null;
  created_at: string;
}

export interface FormField {
  id: string;
  label: string;
  type: "text" | "email" | "phone" | "textarea" | "select" | "checkbox" | "file";
  required: boolean;
  options?: string[];
}

export interface FormSubmission {
  id: string;
  template_id: string;
  contact_id: string;
  booking_id: string | null;
  token: string;
  status: "pending" | "completed" | "overdue";
  data: Record<string, unknown>;
  due_at: string | null;
  completed_at: string | null;
  created_at: string;
  template?: FormTemplate;
  contact?: Contact;
}

export interface InventoryItem {
  id: string;
  workspace_id: string;
  name: string;
  quantity: number;
  low_threshold: number;
  unit: string;
  updated_at: string;
}

export interface Alert {
  id: string;
  workspace_id: string;
  type: "missed_message" | "unconfirmed_booking" | "overdue_form" | "low_inventory";
  title: string;
  link: string;
  is_read: boolean;
  created_at: string;
  resolved_at: string | null;
}

export interface DashboardStats {
  todayBookings: number;
  newLeads: number;
  pendingForms: number;
  lowStockItems: number;
}
