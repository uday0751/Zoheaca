import DoctorProfile from '../models/DoctorProfile.js';
import Appointment from '../models/Appointment.js';
import PatientProfile from '../models/PatientProfile.js';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listDoctors = asyncHandler(async (req, res) => {
  const { specialty, maxFee } = req.query;
  const filter = { verified: true };
  if (specialty) filter.specialty = specialty;
  if (maxFee) filter.consultationFee = { $lte: Number(maxFee) };

  const doctors = await DoctorProfile.find(filter).populate('user', 'name email phone');
  res.json({ doctors });
});

export const getDoctor = asyncHandler(async (req, res) => {
  const doctor = await DoctorProfile.findById(req.params.id).populate('user', 'name email phone');
  if (!doctor) {
    return res.status(404).json({ message: 'Doctor not found' });
  }
  res.json({ doctor });
});

const STATUS_VALUES = ['active', 'away', 'inactive'];

// A doctor can update their own profile details, but the profile itself —
// and its hospital linkage — is created by the hospital (see
// hospitalController.createDoctor), not here. No upsert: a doctor with no
// profile means their hospital hasn't provisioned them yet.
export const upsertOwnProfile = asyncHandler(async (req, res) => {
  const { specialty, experienceYears, consultationFee, clinicName, clinicAddress, workingHours, bio, status } =
    req.body;

  if (!specialty || !consultationFee || !clinicName || !clinicAddress) {
    return res
      .status(400)
      .json({ message: 'specialty, consultationFee, clinicName, and clinicAddress are required' });
  }
  if (status && !STATUS_VALUES.includes(status)) {
    return res.status(400).json({ message: `status must be one of: ${STATUS_VALUES.join(', ')}` });
  }

  const profile = await DoctorProfile.findOneAndUpdate(
    { user: req.user.id },
    {
      specialty,
      experienceYears,
      consultationFee,
      clinicName,
      clinicAddress,
      workingHours,
      bio,
      ...(status ? { status } : {}),
    },
    { new: true }
  );
  if (!profile) {
    return res.status(404).json({ message: 'No hospital-provisioned profile found for this doctor yet' });
  }

  res.json({ doctor: profile });
});

export const getOwnProfile = asyncHandler(async (req, res) => {
  const profile = await DoctorProfile.findOne({ user: req.user.id });
  res.json({ doctor: profile });
});

export const updateOwnStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!STATUS_VALUES.includes(status)) {
    return res.status(400).json({ message: `status must be one of: ${STATUS_VALUES.join(', ')}` });
  }

  const profile = await DoctorProfile.findOneAndUpdate(
    { user: req.user.id },
    { status },
    { new: true }
  );
  if (!profile) {
    return res.status(404).json({ message: 'Complete your profile before setting a status' });
  }
  res.json({ doctor: profile });
});

export const listMyPatients = asyncHandler(async (req, res) => {
  const { search } = req.query;

  const appointments = await Appointment.find({ doctor: req.user.id }).populate(
    'patient',
    'name email phone'
  );

  const map = new Map();
  appointments.forEach((a) => {
    const pid = String(a.patient._id);
    if (!map.has(pid)) {
      map.set(pid, {
        id: pid,
        name: a.patient.name,
        email: a.patient.email,
        phone: a.patient.phone,
        totalAppointments: 0,
        pending: 0,
        confirmed: 0,
        completed: 0,
        rejected: 0,
        cancelled: 0,
        lastVisit: '',
        lastStatus: null,
      });
    }
    const entry = map.get(pid);
    entry.totalAppointments += 1;
    entry[a.status] = (entry[a.status] || 0) + 1;
    const stamp = `${a.date}${a.timeSlot}`;
    if (stamp > entry.lastVisit) {
      entry.lastVisit = stamp;
      entry.lastVisitDate = a.date;
      entry.lastStatus = a.status;
    }
  });

  const patientIds = Array.from(map.keys());
  const profiles = await PatientProfile.find({ user: { $in: patientIds } });
  const profileByUser = new Map(profiles.map((p) => [String(p.user), p]));

  let patients = patientIds.map((id) => {
    const entry = map.get(id);
    const profile = profileByUser.get(id);
    return {
      ...entry,
      lastVisit: entry.lastVisitDate || null,
      gender: profile?.gender || null,
      dob: profile?.dob || null,
      address: profile?.address || '',
    };
  });

  if (search) {
    const q = search.toLowerCase();
    patients = patients.filter(
      (p) => p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q)
    );
  }

  patients.sort((a, b) => (b.lastVisit || '').localeCompare(a.lastVisit || ''));

  res.json({ patients });
});

export const getMyPatientDetail = asyncHandler(async (req, res) => {
  const { patientId } = req.params;

  const appointments = await Appointment.find({ doctor: req.user.id, patient: patientId }).sort({
    date: -1,
    timeSlot: -1,
  });

  if (appointments.length === 0) {
    return res.status(404).json({ message: 'Patient not found' });
  }

  const user = await User.findById(patientId).select('name email phone');
  const profile = await PatientProfile.findOne({ user: patientId });

  res.json({
    patient: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      dob: profile?.dob || null,
      gender: profile?.gender || null,
      address: profile?.address || '',
    },
    appointments,
  });
});
