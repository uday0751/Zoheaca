export const STAFF_ROLES = ['receptionist', 'coordinator', 'manager', 'nurse'];

export const ROLE_META = {
  receptionist: {
    label: 'Receptionist',
    icon: 'support_agent',
    description: 'Front-desk operations — patient check-ins, appointment coordination, and basic scheduling.',
  },
  coordinator: {
    label: 'Coordinator',
    icon: 'hub',
    description: 'Coordinates between doctors, staff, and patients — manages the appointment inbox end to end.',
  },
  manager: {
    label: 'Manager',
    icon: 'admin_panel_settings',
    description: 'Full operational oversight — can manage doctors, staff, and the appointment pipeline.',
  },
  nurse: {
    label: 'Nurse',
    icon: 'healing',
    description: 'Clinical support — triage coordination and assisting with appointment handling.',
  },
};

export const PERMISSIONS = [
  { value: 'assign_doctor', label: 'Assign Doctor', description: 'Assign a doctor to an unassigned appointment request.' },
  { value: 'accept_appointment', label: 'Accept Appointment', description: 'Confirm a pending or assigned appointment.' },
  { value: 'reject_appointment', label: 'Reject Appointment', description: 'Decline an appointment request.' },
  { value: 'block_appointment', label: 'Block Appointment', description: 'Block a request (abuse, no-show history, etc).' },
  { value: 'manage_doctors', label: 'Manage Doctors', description: 'Create new doctor profiles for this facility.' },
  { value: 'manage_staff', label: 'Manage Staff', description: 'Create new staff accounts for this facility.' },
];

export const ACTION_META = {
  create_doctor: { icon: 'stethoscope', label: 'Created Doctor', tone: 'text-primary bg-primary/10' },
  create_staff: { icon: 'badge', label: 'Created Staff', tone: 'text-primary bg-primary/10' },
  assign_doctor: { icon: 'assignment_ind', label: 'Assigned Doctor', tone: 'text-secondary bg-secondary/10' },
  accept_appointment: { icon: 'check_circle', label: 'Accepted Appointment', tone: 'text-primary bg-primary/10' },
  reject_appointment: { icon: 'cancel', label: 'Rejected Appointment', tone: 'text-destructive bg-destructive/10' },
  block_appointment: { icon: 'block', label: 'Blocked Appointment', tone: 'text-destructive bg-destructive/10' },
};
