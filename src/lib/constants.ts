export const APP_NAME = "CareOps";
export const APP_DESCRIPTION =
  "One platform to run your entire service business.";

export const ROLES = {
  OWNER: "owner",
  STAFF: "staff",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const BOOKING_STATUS = {
  CONFIRMED: "confirmed",
  COMPLETED: "completed",
  NO_SHOW: "no_show",
  CANCELLED: "cancelled",
} as const;

export type BookingStatus =
  (typeof BOOKING_STATUS)[keyof typeof BOOKING_STATUS];

export const CONVERSATION_STATUS = {
  OPEN: "open",
  CLOSED: "closed",
} as const;

export const FORM_STATUS = {
  PENDING: "pending",
  COMPLETED: "completed",
  OVERDUE: "overdue",
} as const;

export const MESSAGE_SENDER_TYPE = {
  CONTACT: "contact",
  STAFF: "staff",
  SYSTEM: "system",
} as const;

export const MESSAGE_CHANNEL = {
  EMAIL: "email",
  SMS: "sms",
  SYSTEM: "system",
} as const;

export const CONTACT_SOURCE = {
  CONTACT_FORM: "contact_form",
  BOOKING: "booking",
  MANUAL: "manual",
} as const;

export const ONBOARDING_STEPS = [
  { step: 1, title: "Create Workspace", description: "Set up your business" },
  {
    step: 2,
    title: "Connect Email",
    description: "Set up communication channels",
  },
  {
    step: 3,
    title: "Contact Form",
    description: "Create your lead capture form",
  },
  {
    step: 4,
    title: "Set Up Bookings",
    description: "Define services & availability",
  },
  {
    step: 5,
    title: "Set Up Forms",
    description: "Create post-booking intake forms",
  },
  {
    step: 6,
    title: "Inventory",
    description: "Track resources & supplies",
  },
  { step: 7, title: "Add Staff", description: "Invite team members" },
  {
    step: 8,
    title: "Activate",
    description: "Go live!",
  },
] as const;

export const DAYS_OF_WEEK = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export const DEFAULT_PERMISSIONS = {
  inbox: true,
  bookings: true,
  forms: true,
  inventory: false,
} as const;
