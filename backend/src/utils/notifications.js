import Notification from '../models/Notification.js';
import StaffProfile from '../models/StaffProfile.js';
import User from '../models/User.js';

export async function notifyUser(recipient, payload) {
  if (!recipient) return null;
  return Notification.create({ recipient, ...payload });
}

export async function notifyUsers(recipients, payload) {
  const uniqueRecipients = [...new Set(recipients.filter(Boolean).map(String))];
  if (!uniqueRecipients.length) return [];
  return Notification.insertMany(uniqueRecipients.map((recipient) => ({ recipient, ...payload })));
}

export async function notifyHospitalTeam(hospitalId, payload) {
  const staff = await StaffProfile.find({ hospital: hospitalId }).select('user');
  return notifyUsers([hospitalId, ...staff.map((profile) => profile.user)], payload);
}

export async function notifyAdmins(payload) {
  const admins = await User.find({ role: 'admin' }).select('_id');
  return notifyUsers(admins.map((admin) => admin._id), payload);
}

export function appointmentDetails(appointment, extra = {}) {
  return {
    date: appointment.date,
    timeSlot: appointment.timeSlot,
    status: appointment.status,
    notes: appointment.notes || '',
    patientId: String(appointment.patient?._id || appointment.patient),
    doctorId: appointment.doctor ? String(appointment.doctor?._id || appointment.doctor) : null,
    hospitalId: String(appointment.hospital?._id || appointment.hospital),
    ...extra,
  };
}
