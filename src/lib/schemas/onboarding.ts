import { z } from "zod";

// Step 1: Workspace
export const workspaceSchema = z.object({
  name: z.string().min(2, "Business name must be at least 2 characters"),
  slug: z
    .string()
    .min(3, "Slug must be at least 3 characters")
    .max(50)
    .regex(/^[a-z0-9-]+$/, "Only lowercase letters, numbers, and hyphens"),
  address: z.string().min(5, "Please enter your business address"),
  timezone: z.string().min(1, "Please select a timezone"),
  contact_email: z.string().email("Please enter a valid email"),
});

// Step 2: Email channel
export const channelsSchema = z.object({
  email_enabled: z.boolean().default(true),
  sms_enabled: z.boolean().default(false),
});

// Step 3: Contact form
export const contactFormSchema = z.object({
  form_name: z.string().min(2, "Form name is required"),
  welcome_message: z.string().min(10, "Welcome message must be at least 10 characters"),
});

// Step 4: Booking types
export const bookingTypeSchema = z.object({
  name: z.string().min(2, "Service name is required"),
  duration_minutes: z.number().min(5, "Minimum 5 minutes").max(480, "Maximum 8 hours"),
  location: z.string().min(2, "Location is required for in-person bookings"),
  description: z.string().optional(),
});

export const bookingsSetupSchema = z.object({
  booking_types: z.array(bookingTypeSchema).min(1, "Add at least one service"),
});

// Step 5: Availability
export const availabilitySlotSchema = z.object({
  day_of_week: z.number().min(0).max(6),
  start_time: z.string().min(1, "Start time is required"),
  end_time: z.string().min(1, "End time is required"),
});

export const availabilitySchema = z.object({
  slots: z.array(availabilitySlotSchema).min(1, "Set at least one availability slot"),
});

// Step 6: Forms (post-booking intake)
export const intakeFormSchema = z.object({
  form_name: z.string().min(2, "Form name is required"),
  fields: z
    .array(
      z.object({
        label: z.string().min(1),
        type: z.enum(["text", "email", "phone", "textarea", "select", "checkbox", "file"]),
        required: z.boolean().default(false),
      })
    )
    .min(1, "Add at least one field"),
});

// Step 7: Inventory
export const inventoryItemSchema = z.object({
  name: z.string().min(1, "Item name is required"),
  quantity: z.number().min(0, "Quantity cannot be negative"),
  low_threshold: z.number().min(0, "Threshold cannot be negative"),
  unit: z.string().min(1, "Unit is required"),
});

export const inventorySchema = z.object({
  items: z.array(inventoryItemSchema),
});

// Step 8: Staff
export const staffInviteSchema = z.object({
  email: z.string().email("Please enter a valid email"),
  full_name: z.string().min(2, "Name is required"),
  permissions: z.object({
    inbox: z.boolean().default(true),
    bookings: z.boolean().default(true),
    forms: z.boolean().default(true),
    inventory: z.boolean().default(false),
  }),
});

// Types
export type WorkspaceFormData = z.infer<typeof workspaceSchema>;
export type ChannelsFormData = z.infer<typeof channelsSchema>;
export type ContactFormSetupData = z.infer<typeof contactFormSchema>;
export type BookingTypeData = z.infer<typeof bookingTypeSchema>;
export type BookingsSetupData = z.infer<typeof bookingsSetupSchema>;
export type AvailabilitySlotData = z.infer<typeof availabilitySlotSchema>;
export type AvailabilityData = z.infer<typeof availabilitySchema>;
export type IntakeFormData = z.infer<typeof intakeFormSchema>;
export type InventoryItemData = z.infer<typeof inventoryItemSchema>;
export type InventoryData = z.infer<typeof inventorySchema>;
export type StaffInviteData = z.infer<typeof staffInviteSchema>;
