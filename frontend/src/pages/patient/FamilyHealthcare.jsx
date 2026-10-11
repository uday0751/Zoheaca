import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import PatientNavbar from '../../components/navbar/PatientNavbar';
import ZoheacaLogo from '../../components/brand/ZoheacaLogo';
import {
  createFamilyRelationship,
  listMyFamilyRelationships,
  acceptFamilyRelationship,
  revokeFamilyRelationship,
} from '../../api/family';
import {
  Users,
  UserPlus,
  Calendar,
  FileText,
  HeartPulse,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ChevronRight,
  ChevronDown,
  X,
  Menu,
  Phone,
  Plus,
  Pill,
  Activity,
  ArrowRight,
  Lock,
  Eye,
  UserCheck,
  Stethoscope,
  Building2,
  FlaskConical,
  Award,
  Sparkles,
  Heart,
  Baby,
  User
} from 'lucide-react';

const AVATAR_COLORS = ['bg-blue-600', 'bg-emerald-600', 'bg-amber-600', 'bg-purple-600', 'bg-indigo-600', 'bg-rose-600', 'bg-teal-600', 'bg-cyan-600'];
const RELATIONSHIP_TYPES = ['spouse', 'child', 'parent', 'sibling', 'guardian', 'other'];

function initialsOf(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '?';
}

// A FamilyRelationship row grants no access by itself — it only records
// that two accounts are linked and, once accepted, that the related party
// consented. Real clinical fields (age/gender/blood group/records/
// upcoming appointments) have no backing here: no relationship, by
// itself, authorizes viewing someone else's medical data. Only the real,
// consent-gated fields are shown — status/relationship-type/who-requested.
function mapRelationshipToCard(rel, myId) {
  const isMePrimary = rel.primaryUserId === myId;
  const other = isMePrimary ? rel.relatedUser : rel.primaryUser;
  const idx = Math.abs([...(other?.id || '')].reduce((h, c) => h + c.charCodeAt(0), 0));
  return {
    id: rel._id,
    otherUserId: other?.id,
    name: other?.name || other?.email || 'Unknown',
    relation: rel.relationshipType,
    status: rel.status,
    iRequested: rel.requestedById === myId,
    canAccept: rel.status === 'pending' && rel.relatedUserId === myId,
    avatarBg: AVATAR_COLORS[idx % AVATAR_COLORS.length],
    avatarText: initialsOf(other?.name),
  };
}

const FAMILY_FEATURES = [
  {
    id: 1,
    icon: Calendar,
    title: 'Family Appointments',
    description: 'Book and manage doctor consultations, teleconsults, and clinic visits for every family member in one unified schedule.',
    link: '/patient/appointments'
  },
  {
    id: 2,
    icon: FileText,
    title: 'Shared Health Records',
    description: 'Keep certified lab reports, prescriptions, discharge summaries, and medical histories organized and permanently safe.',
    link: '/health-records'
  },
  {
    id: 3,
    icon: Pill,
    title: 'Medicine & Prescription Tracking',
    description: 'Never lose track of active dosages, ongoing treatments, or prescription refill schedules for elderly parents and kids.',
    link: '/health-records'
  },
  {
    id: 4,
    icon: FlaskConical,
    title: 'Lab Reports',
    description: 'Access diagnostic investigations and blood test history across all certified NABL diagnostic partner laboratories.',
    link: '/lab-tests'
  },
  {
    id: 5,
    icon: HeartPulse,
    title: 'Family Health History',
    description: 'Keep vital clinical parameters, chronic condition histories, and genetic risk backgrounds easily accessible for doctors.',
    link: '/health-records'
  },
  {
    id: 6,
    icon: Users,
    title: 'Caregiver Access',
    description: 'Grant secure, permission-controlled guardian access to help aging parents and distant relatives manage their healthcare.',
    link: '/family-healthcare'
  }
];

export default function FamilyHealthcare() {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileMoreExpanded, setMobileMoreExpanded] = useState(false);

  const { user } = useSelector((state) => state.auth);

  // State
  const [relationships, setRelationships] = useState([]);
  const [relationshipsLoading, setRelationshipsLoading] = useState(true);
  const [relationshipsError, setRelationshipsError] = useState(null);
  // A revoked relationship is no longer a live connection — don't show it
  // as if it were still pending or linked.
  const familyMembers = relationships.filter((rel) => rel.status !== 'revoked').map((rel) => mapRelationshipToCard(rel, user?.id));
  const [selectedMember, setSelectedMember] = useState(null);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);

  const loadRelationships = () => {
    setRelationshipsLoading(true);
    setRelationshipsError(null);
    listMyFamilyRelationships()
      .then((data) => setRelationships(data || []))
      .catch((err) => {
        setRelationshipsError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
        setRelationships([]);
      })
      .finally(() => setRelationshipsLoading(false));
  };
  useEffect(loadRelationships, []);

  // Add Member Form — a real relationship links to an existing account by
  // email and requires that account's own consent (accept) before it's
  // active; there's no field for entering someone else's age/gender/blood
  // group, since only that person can state those for themselves.
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRelation, setNewMemberRelation] = useState('parent');
  const [addMemberError, setAddMemberError] = useState(null);
  const [addingMember, setAddingMember] = useState(false);

  // Toast
  const [toastMessage, setToastMessage] = useState('');
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const familyDashboardRef = useRef(null);
  const scrollToFamilyDashboard = () => {
    familyDashboardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleAddMemberSubmit = async (e) => {
    e.preventDefault();
    if (!newMemberEmail.trim()) return;
    setAddMemberError(null);
    setAddingMember(true);
    try {
      await createFamilyRelationship(newMemberEmail.trim(), newMemberRelation);
      setShowAddMemberModal(false);
      showToast(`Request sent to ${newMemberEmail.trim()} — they need to accept before the link is active.`);
      setNewMemberEmail('');
      loadRelationships();
    } catch (err) {
      setAddMemberError(err.response?.data?.message || 'Could not send this request.');
    } finally {
      setAddingMember(false);
    }
  };

  const handleAcceptRelationship = async (id) => {
    try {
      await acceptFamilyRelationship(id);
      showToast('Family link accepted.');
      loadRelationships();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not accept this request.');
    }
  };

  const handleRevokeRelationship = async (id) => {
    try {
      await revokeFamilyRelationship(id);
      showToast('Family link removed.');
      setSelectedMember(null);
      loadRelationships();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not remove this link.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-slate-800 font-sans flex flex-col antialiased">
      
      {/* ─────────────────────────────────────────────────────────────
          1. HEADER / NAVBAR (Unified Zoheaca Brand)
      ───────────────────────────────────────────────────────────── */}
      <PatientNavbar activePage="family-healthcare" theme="green" />

      {/* ─────────────────────────────────────────────────────────────
          2. HERO SECTION
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full bg-white border-b border-[#E5EAF0] py-12 lg:py-16">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            
            {/* Left Content */}
            <div className="lg:col-span-7 text-left space-y-5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider bg-emerald-50 text-[#0FA87A] border border-emerald-200/60">
                <Users className="w-3.5 h-3.5" />
                FAMILY HEALTHCARE
              </span>

              <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-extrabold text-[#0B2A55] leading-[1.15] tracking-tight">
                Healthcare for your whole family,<br className="hidden sm:block" /> in one place.
              </h1>

              <p className="text-sm sm:text-base text-[#64748B] leading-relaxed max-w-xl">
                Manage appointments, health records, prescriptions, and preventive checkup schedules for parents, children, and spouses from a single, secure Zoheaca family account.
              </p>

              {/* CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddMemberModal(true)}
                  className="px-7 py-3.5 rounded-full bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-sm shadow-md hover:shadow-lg transition-all cursor-pointer active:scale-95 flex items-center gap-2"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Add Family Member</span>
                </button>

                <button
                  type="button"
                  onClick={scrollToFamilyDashboard}
                  className="px-6 py-3.5 rounded-full bg-white hover:bg-slate-50 border border-slate-300 text-[#0B2A55] font-bold text-sm transition-all cursor-pointer active:scale-95 flex items-center gap-2"
                >
                  <span>Explore Family Care</span>
                  <ArrowRight className="w-4 h-4 text-[#0FA87A]" />
                </button>
              </div>

              {/* Trust Badges */}
              <div className="pt-4 flex flex-wrap items-center gap-6 text-xs text-slate-500 font-medium">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>ABHA Unified Health ID Linked</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-[#0FA87A]" />
                  <span>256-Bit Encrypted Medical Vault</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-emerald-600" />
                  <span>Individual Access Control</span>
                </div>
              </div>
            </div>

            {/* Right: Realistic Family Healthcare Photography */}
            <div className="lg:col-span-5 relative">
              <div className="relative rounded-2xl overflow-hidden shadow-xl border border-slate-200/80 bg-white">
                <img
                  src="/hero-family-healthcare.jpg"
                  alt="Three generations of an Indian family smiling together"
                  className="w-full h-[340px] sm:h-[400px] object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B2A55]/35 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md rounded-xl p-3.5 border border-slate-200/90 shadow-md flex items-center justify-between text-left">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 text-[#0FA87A] flex items-center justify-center font-bold">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#0B2A55]">Family Health Vault Active</div>
                      <div className="text-[11px] text-slate-500">{familyMembers.length} Active Members Connected</div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                    Synced
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          3. FAMILY MEMBERS DASHBOARD SECTION
      ───────────────────────────────────────────────────────────── */}
      <section ref={familyDashboardRef} className="w-full py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1360px] mx-auto text-left">
          
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2A55] tracking-tight">
                Your family, organized
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] mt-1">
                Keep everyone's healthcare information, active prescriptions, and upcoming consultations connected and easy to manage.
              </p>
            </div>
            
            <button
              type="button"
              onClick={() => setShowAddMemberModal(true)}
              className="px-5 py-2.5 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-xs sm:text-sm shadow-sm transition active:scale-95 cursor-pointer flex items-center gap-2 shrink-0 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add Family Member</span>
            </button>
          </div>

          {/* Member Cards Grid — real relationships only; clinical fields
              (age/gender/blood group/records/appointments) have no real
              backing here since linking two accounts grants no medical-
              record access by itself (see mapRelationshipToCard above). */}
          {relationshipsLoading ? (
            <p className="py-10 text-center text-xs text-slate-500">Loading your family connections…</p>
          ) : relationshipsError ? (
            <p className="py-10 text-center text-xs text-rose-600">{relationshipsError}</p>
          ) : familyMembers.length === 0 ? (
            <div className="py-10 text-center rounded-2xl border border-dashed border-slate-200 bg-white">
              <p className="text-sm font-bold text-slate-700">No family members linked yet</p>
              <p className="text-xs text-slate-500 mt-1">Add a family member above to send them a link request.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {familyMembers.map((member) => (
                <div
                  key={member.id}
                  onClick={() => setSelectedMember(member)}
                  className="bg-white rounded-2xl border border-slate-200/90 hover:border-emerald-500/50 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between cursor-pointer group"
                >
                  <div>
                    {/* Top: Avatar & Relation */}
                    <div className="flex items-center gap-3.5 mb-4">
                      <div className={`w-12 h-12 rounded-full ${member.avatarBg} text-white font-bold text-sm flex items-center justify-center shadow-xs shrink-0 group-hover:scale-105 transition-transform`}>
                        {member.avatarText}
                      </div>
                      <div>
                        <h4 className="text-base font-bold text-[#0B2A55] group-hover:text-[#0FA87A] transition-colors leading-tight">
                          {member.name}
                        </h4>
                        <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500 font-medium capitalize">
                          <span className="font-semibold text-slate-700">{member.relation}</span>
                        </div>
                      </div>
                    </div>

                    {/* Status */}
                    <div className="mb-4">
                      {member.status === 'accepted' ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Linked
                        </span>
                      ) : member.canAccept ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700 border border-amber-200">
                          <Clock className="w-3.5 h-3.5" /> Awaiting your response
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500 border border-slate-200">
                          <Clock className="w-3.5 h-3.5" /> Request pending
                        </span>
                      )}
                    </div>

                    <div className="bg-slate-50 p-2.5 rounded-xl text-slate-400 text-[11px] italic mb-4">
                      Medical records aren't shared automatically — this link only connects the accounts.
                    </div>
                  </div>

                  {/* Bottom Action */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                    {member.canAccept && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handleAcceptRelationship(member.id); }}
                        className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedMember(member);
                      }}
                      className="text-xs font-bold text-[#0FA87A] group-hover:text-[#0c8e66] flex items-center gap-1"
                    >
                      <span>View</span>
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>

                </div>
              ))}
            </div>
          )}

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          4. FAMILY HEALTHCARE FEATURES (6 Upgraded Rich Cards)
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full bg-white py-16 border-y border-[#E5EAF0] px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1360px] mx-auto text-left">
          
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider bg-emerald-50 text-[#0FA87A] border border-emerald-200/60 mb-2.5">
              <Sparkles className="w-3.5 h-3.5" />
              INTEGRATED FAMILY TOOLS
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2A55] tracking-tight mb-2">
              Everything your family needs
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B]">
              Integrated digital healthcare tools designed to take the friction out of family medical appointments and document management.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            
            {/* Feature 1 */}
            <Link
              to="/patient/appointments"
              className="bg-white rounded-2xl p-6 border border-[#E5EAF0] hover:border-emerald-500/40 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between mb-3.5">
                  <span className="text-[11px] font-bold text-[#0FA87A] uppercase tracking-wider">
                    Schedules & Visits
                  </span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2.5 py-0.5 rounded-full">
                    1-Click Booking
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#0B2A55] group-hover:text-[#0FA87A] transition-colors mb-2">
                  Family Appointments
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Book and coordinate clinic consultations, hospital visits, and teleconsults for parents, spouse, and kids on a single calendar.
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#0FA87A]">
                <span>Manage schedules</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>

            {/* Feature 2 */}
            <Link
              to="/health-records"
              className="bg-white rounded-2xl p-6 border border-[#E5EAF0] hover:border-emerald-500/40 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between mb-3.5">
                  <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
                    Medical Vault
                  </span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2.5 py-0.5 rounded-full">
                    256-bit AES Vault
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#0B2A55] group-hover:text-[#0FA87A] transition-colors mb-2">
                  Shared Health Records
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Centralize verified lab reports, doctor summaries, diagnostic imaging, and emergency records with instant doctor sharing.
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#0FA87A]">
                <span>View document vault</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>

            {/* Feature 3 */}
            <Link
              to="/health-records"
              className="bg-white rounded-2xl p-6 border border-[#E5EAF0] hover:border-emerald-500/40 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between mb-3.5">
                  <span className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider">
                    Prescriptions
                  </span>
                  <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200/60 px-2.5 py-0.5 rounded-full">
                    Dosage Refills
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#0B2A55] group-hover:text-[#0FA87A] transition-colors mb-2">
                  Medicine & Prescriptions
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Track ongoing treatment plans, daily medication dosages, and automated refill reminders for aging parents and dependents.
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#0FA87A]">
                <span>Track prescriptions</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>

            {/* Feature 4 */}
            <Link
              to="/lab-tests"
              className="bg-white rounded-2xl p-6 border border-[#E5EAF0] hover:border-emerald-500/40 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between mb-3.5">
                  <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">
                    Diagnostics
                  </span>
                  <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200/60 px-2.5 py-0.5 rounded-full">
                    NABL Diagnostic Sync
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#0B2A55] group-hover:text-[#0FA87A] transition-colors mb-2">
                  Lab Reports & Checkups
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Order home sample pickups and view blood parameter histories from top accredited laboratories like Dr Lal PathLabs and Apollo Diagnostics.
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#0FA87A]">
                <span>Explore tests & packages</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>

            {/* Feature 5 */}
            <Link
              to="/health-records"
              className="bg-white rounded-2xl p-6 border border-[#E5EAF0] hover:border-emerald-500/40 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between mb-3.5">
                  <span className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">
                    Chronic Care
                  </span>
                  <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200/60 px-2.5 py-0.5 rounded-full">
                    Vitals & History
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#0B2A55] group-hover:text-[#0FA87A] transition-colors mb-2">
                  Family Health History
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Log allergic reactions, chronic vitals (blood pressure, HbA1c, thyroid), and hereditary medical backgrounds for precision consultations.
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#0FA87A]">
                <span>View vitals log</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>

            {/* Feature 6 */}
            <Link
              to="/family-healthcare"
              className="bg-white rounded-2xl p-6 border border-[#E5EAF0] hover:border-emerald-500/40 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between mb-3.5">
                  <span className="text-[11px] font-bold text-sky-700 uppercase tracking-wider">
                    Permissions
                  </span>
                  <span className="text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200/60 px-2.5 py-0.5 rounded-full">
                    Guardian Permission
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#0B2A55] group-hover:text-[#0FA87A] transition-colors mb-2">
                  Caregiver Access
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Assign trusted guardian permissions to siblings or doctors to manage appointments and monitor elderly parents seamlessly.
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#0FA87A]">
                <span>Manage guardian access</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>

          </div>

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          5. FAMILY APPOINTMENTS DASHBOARD VIEW (Upgraded UI)
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full py-16 px-4 sm:px-6 lg:px-8 bg-[#F7F9FC]">
        <div className="max-w-[1360px] mx-auto text-left">
          
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider bg-emerald-50 text-[#0FA87A] border border-emerald-200/60 mb-2">
                <Clock className="w-3.5 h-3.5" />
                ACTIVE CLINIC SCHEDULES
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2A55] tracking-tight">
                Manage appointments for everyone
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] mt-1">
                Active doctor consultations and upcoming clinic visits organized by family member.
              </p>
            </div>

            <Link
              to="/find-doctors"
              className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-[#0B2A55] font-bold text-xs sm:text-sm transition cursor-pointer self-start sm:self-auto flex items-center gap-2 shadow-2xs"
            >
              <Stethoscope className="w-4 h-4 text-[#0FA87A]" />
              <span>+ Book New Doctor</span>
            </Link>
          </div>

          {/* A family link never shares another account's appointments
              automatically (see mapRelationshipToCard above) — showing
              real cross-member appointments here would need a separate,
              explicit sharing grant that doesn't exist yet. Manage your
              own appointments from the real My Appointments page instead. */}
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center">
            <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">Cross-family appointment view isn't available yet</p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Linking accounts doesn't share appointment data automatically. Manage your own upcoming visits from
              My Appointments — each family member manages theirs the same way.
            </p>
            <Link
              to="/patient/appointments"
              className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-xs"
            >
              View My Appointments
            </Link>
          </div>

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          6. SPLIT SECTION: UNIFIED HEALTH RECORDS VAULT (Upgraded)
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full bg-white py-16 border-y border-[#E5EAF0] px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1360px] mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            
            {/* Left: Realistic Image with Floating Badge */}
            <div className="lg:col-span-6 relative">
              <div className="rounded-2xl overflow-hidden shadow-xl border border-slate-200/80 bg-white group">
                <img
                  src="/family-records-vault.jpg"
                  alt="Doctor reviewing digital family health records with patient and daughter"
                  className="w-full h-[360px] sm:h-[420px] object-cover object-center group-hover:scale-102 transition-transform duration-300"
                />
              </div>

              {/* Floating Shield Glass Badge */}
              <div className="absolute -bottom-4 left-6 bg-white/95 backdrop-blur-md rounded-xl p-3.5 border border-slate-200 shadow-lg flex items-center gap-3 text-left">
                <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold shrink-0">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#0B2A55]">ABDM Compliant Locker</div>
                  <div className="text-[11px] text-slate-500">256-bit AES Patient Encrypted</div>
                </div>
              </div>
            </div>

            {/* Right: Content & Upgraded Interactive Cards */}
            <div className="lg:col-span-6 text-left space-y-5">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider bg-emerald-50 text-[#0FA87A] border border-emerald-200/60 mb-2.5">
                  <FileText className="w-3.5 h-3.5" />
                  DIGITAL MEDICAL VAULT
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2A55] tracking-tight leading-snug">
                  One secure place for every health record
                </h2>
                <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed mt-1">
                  Centralize, synchronize, and retrieve verified medical files for your whole family. Share records with emergency physicians instantly.
                </p>
              </div>

              {/* Record Categories Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                
                <Link to="/health-records" className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8FAFC] hover:bg-emerald-50/40 border border-slate-200/80 hover:border-emerald-200 transition-colors group">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                      <Pill className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-800 group-hover:text-purple-700 transition-colors">Prescriptions & Refills</div>
                      <div className="text-[11px] text-slate-500">4 Active treatments</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                </Link>

                <Link to="/health-records" className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8FAFC] hover:bg-emerald-50/40 border border-slate-200/80 hover:border-emerald-200 transition-colors group">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <FlaskConical className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-800 group-hover:text-emerald-700 transition-colors">Certified Lab Reports</div>
                      <div className="text-[11px] text-slate-500">32 Synced reports</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                </Link>

                <Link to="/health-records" className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8FAFC] hover:bg-emerald-50/40 border border-slate-200/80 hover:border-emerald-200 transition-colors group">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                      <Activity className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-800 group-hover:text-purple-700 transition-colors">X-Rays & MRI Scans</div>
                      <div className="text-[11px] text-slate-500">Digital DICOM viewer</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                </Link>

                <Link to="/health-records" className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8FAFC] hover:bg-emerald-50/40 border border-slate-200/80 hover:border-emerald-200 transition-colors group">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                      <Stethoscope className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-800 group-hover:text-amber-700 transition-colors">Doctor Notes</div>
                      <div className="text-[11px] text-slate-500">Clinical summaries</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                </Link>

                <Link to="/health-records" className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8FAFC] hover:bg-emerald-50/40 border border-slate-200/80 hover:border-emerald-200 transition-colors group sm:col-span-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-800 group-hover:text-teal-700 transition-colors">Pediatric Vaccination & Immunization Logs</div>
                      <div className="text-[11px] text-slate-500">Aarav's boosters all up-to-date with reminder alerts</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                </Link>

              </div>

              <div className="pt-2 flex items-center gap-3">
                <Link
                  to="/health-records"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-xs sm:text-sm shadow-sm transition active:scale-95"
                >
                  <span>Open Health Vault</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/health-records"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs sm:text-sm transition cursor-pointer"
                >
                  <span>+ Upload Records</span>
                </Link>
              </div>
            </div>

          </div>
        </div>
      </section>



      {/* ─────────────────────────────────────────────────────────────
          8. HOW FAMILY HEALTHCARE WORKS (Upgraded Interactive Flow)
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full bg-white py-16 border-t border-[#E5EAF0] px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1360px] mx-auto text-center">
          
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider bg-emerald-50 text-[#0FA87A] border border-emerald-200/60 mb-2.5">
            <Activity className="w-3.5 h-3.5" />
            EASY SETUP
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2A55] tracking-tight mb-2">
            How family healthcare works
          </h2>
          <p className="text-xs sm:text-sm text-[#64748B] max-w-xl mx-auto mb-12">
            Set up your family health vault in under 2 minutes and experience organized medical management.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-left relative">
            
            {/* Step 1 */}
            <div className="bg-white p-7 rounded-2xl border border-[#E5EAF0] hover:border-emerald-500/40 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group">
              <div>
                <div className="text-3xl sm:text-4xl font-extrabold text-[#0FA87A] mb-4 tracking-tight">
                  01
                </div>
                <h3 className="text-lg font-bold text-[#0B2A55] group-hover:text-[#0FA87A] transition-colors mb-2">
                  Add your family
                </h3>
                <p className="text-sm text-[#64748B] leading-relaxed">
                  Add spouse, children, parents, and in-laws into your master Zoheaca vault in seconds.
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="bg-white p-7 rounded-2xl border border-[#E5EAF0] hover:border-emerald-500/40 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group">
              <div>
                <div className="text-3xl sm:text-4xl font-extrabold text-[#0FA87A] mb-4 tracking-tight">
                  02
                </div>
                <h3 className="text-lg font-bold text-[#0B2A55] group-hover:text-[#0FA87A] transition-colors mb-2">
                  Create their profiles
                </h3>
                <p className="text-sm text-[#64748B] leading-relaxed">
                  Link ABHA Health IDs, blood groups, known allergies, and ongoing medications.
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="bg-white p-7 rounded-2xl border border-[#E5EAF0] hover:border-emerald-500/40 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group">
              <div>
                <div className="text-3xl sm:text-4xl font-extrabold text-[#0FA87A] mb-4 tracking-tight">
                  03
                </div>
                <h3 className="text-lg font-bold text-[#0B2A55] group-hover:text-[#0FA87A] transition-colors mb-2">
                  Manage visits & records
                </h3>
                <p className="text-sm text-[#64748B] leading-relaxed">
                  Book top specialists, schedule home sample collections, and upload prescriptions.
                </p>
              </div>
            </div>

            {/* Step 4 */}
            <div className="bg-white p-7 rounded-2xl border border-[#E5EAF0] hover:border-emerald-500/40 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group">
              <div>
                <div className="text-3xl sm:text-4xl font-extrabold text-[#0FA87A] mb-4 tracking-tight">
                  04
                </div>
                <h3 className="text-lg font-bold text-[#0B2A55] group-hover:text-[#0FA87A] transition-colors mb-2">
                  Stay on top of their health
                </h3>
                <p className="text-sm text-[#64748B] leading-relaxed">
                  Receive proactive alerts for pediatric booster shots, doctor follow-ups, and pill refills.
                </p>
              </div>
            </div>

          </div>

        </div>
      </section>



      {/* ─────────────────────────────────────────────────────────────
          10. FINAL LARGE BLUE CTA
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full py-12 sm:py-16 bg-[#F7F9FC]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative w-full rounded-[24px] bg-gradient-to-r from-[#0C8F68] via-[#0FA87A] to-[#0A7D5B] overflow-hidden px-8 sm:px-12 py-10 text-white shadow-xl shadow-emerald-900/10 flex flex-col md:flex-row items-center justify-between gap-6">
            
            <div className="text-left max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight mb-2">
                Make healthcare simpler for your family.
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed font-normal">
                Bring appointments, records and care together with Zoheaca. Add your loved ones and experience effortless healthcare management.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto shrink-0">
              <button
                type="button"
                onClick={() => setShowAddMemberModal(true)}
                className="w-full sm:w-auto px-6 py-3.5 rounded-full bg-white hover:bg-slate-50 text-[#0FA87A] font-bold text-xs sm:text-sm shadow-sm transition active:scale-95 cursor-pointer"
              >
                Add Family Member
              </button>
              <Link
                to="/hospitals"
                className="w-full sm:w-auto px-6 py-3.5 rounded-full bg-transparent hover:bg-white/10 border border-white text-white font-bold text-xs sm:text-sm transition active:scale-95 text-center cursor-pointer"
              >
                Explore Healthcare
              </Link>
            </div>

          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          11. DEEP MIDNIGHT NAVY FOOTER (Exact Match)
      ───────────────────────────────────────────────────────────── */}
      <footer className="w-full bg-slate-900 text-white pt-14 pb-8 border-t border-slate-800 text-left">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 pb-12 border-b border-slate-800">
            {/* Column 1: Brand */}
            <div className="lg:col-span-2 space-y-4">
              <ZoheacaLogo to="/" size="sm" textColor="text-white" />
              <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
                India's multispeciality digital healthcare network connecting patients with top doctors, accredited hospitals, verified diagnostic labs, and unified health records.
              </p>
              <div className="text-[11px] text-slate-500">
                NABH & NABL Partner Certified • ISO 27001 Compliant
              </div>
            </div>

            {/* Column 2: Healthcare */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3.5">Healthcare</h5>
              <ul className="space-y-2 text-xs text-slate-400 font-normal">
                <li><Link to="/find-doctors" className="hover:text-white transition">Find Doctors</Link></li>
                <li><Link to="/hospitals" className="hover:text-white transition">Hospitals</Link></li>
                <li><Link to="/lab-tests" className="hover:text-white transition">Lab Tests</Link></li>
                <li><Link to="/health-packages" className="hover:text-white transition">Health Packages</Link></li>
                <li><Link to="/family-healthcare" className="hover:text-white transition font-semibold text-[#0FA87A]">Family Healthcare</Link></li>
              </ul>
            </div>

            {/* Column 3: My Health */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3.5">My Health</h5>
              <ul className="space-y-2 text-xs text-slate-400 font-normal">
                <li><Link to="/patient/appointments" className="hover:text-white transition">My Appointments</Link></li>
                <li><Link to="/health-records" className="hover:text-white transition">Health Records</Link></li>
                <li><Link to="/patient/billing" className="hover:text-white transition">Payments & Claims</Link></li>
                <li><Link to="/patient/ai-health-tools" className="hover:text-white transition">AI Health Assistant</Link></li>
              </ul>
            </div>

            {/* Column 4: Support */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3.5">Support</h5>
              <ul className="space-y-2 text-xs text-slate-400 font-normal">
                <li><Link to="/help-center" className="hover:text-white transition">Help Center</Link></li>
                <li><Link to="/contact" className="hover:text-white transition">Contact Us</Link></li>
                <li><Link to="/emergency" className="text-rose-400 hover:text-rose-300 transition font-bold">24/7 Emergency</Link></li>
              </ul>
            </div>

            {/* Column 5: Company */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3.5">Company</h5>
              <ul className="space-y-2 text-xs text-slate-400 font-normal">
                <li><Link to="/about" className="hover:text-white transition">About Us</Link></li>
                <li><Link to="/careers" className="hover:text-white transition">Careers</Link></li>
                <li><Link to="/blog" className="hover:text-white transition">Health Blog</Link></li>
                <li><Link to="/partner" className="hover:text-white transition">Partner With Us</Link></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <div>© 2026 Zoheaca Health Technologies Pvt. Ltd. All rights reserved.</div>
            <div className="flex items-center gap-6">
              <span className="hover:text-slate-300 cursor-pointer">Privacy Policy</span>
              <span className="hover:text-slate-300 cursor-pointer">Terms of Service</span>
              <span className="hover:text-slate-300 cursor-pointer">Security & Compliance</span>
            </div>
          </div>

        </div>
      </footer>

      {/* ─────────────────────────────────────────────────────────────
          12. ADD FAMILY MEMBER MODAL
      ───────────────────────────────────────────────────────────── */}
      {showAddMemberModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 text-left shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-emerald-100 text-[#0FA87A] flex items-center justify-center font-bold">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#0B2A55]">Add Family Member</h3>
                  <p className="text-[11px] text-slate-500">Send a link request to their existing Zoheaca account</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddMemberModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddMemberSubmit} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Their Account Email *</label>
                <input
                  type="email"
                  required
                  value={newMemberEmail}
                  onChange={(e) => setNewMemberEmail(e.target.value)}
                  placeholder="e.g. ramesh@example.com"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 focus:border-[#0FA87A] focus:outline-none"
                />
                <p className="mt-1 text-[10px] text-slate-400">They must already have a Zoheaca account — this looks it up by email.</p>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Relationship *</label>
                <select
                  value={newMemberRelation}
                  onChange={(e) => setNewMemberRelation(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 focus:outline-none capitalize"
                >
                  {RELATIONSHIP_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              {addMemberError && <p className="text-rose-600">{addMemberError}</p>}

              <div className="bg-emerald-50/70 border border-emerald-100 p-2.5 rounded-xl text-slate-600 text-[11px]">
                They'll get a notification and need to accept before the link is active. This link alone never shares medical
                records — that still requires their separate, explicit consent.
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddMemberModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingMember}
                  className="px-5 py-2 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold disabled:opacity-50"
                >
                  {addingMember ? 'Sending…' : 'Send Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          13. MEMBER DETAILS MODAL
      ───────────────────────────────────────────────────────────── */}
      {selectedMember && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 text-left shadow-2xl animate-in zoom-in-95">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className={`w-14 h-14 rounded-full ${selectedMember.avatarBg} text-white font-bold text-sm flex items-center justify-center shadow-xs shrink-0`}>
                  {selectedMember.avatarText}
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#0B2A55]">{selectedMember.name}</h3>
                  <p className="text-xs text-slate-500 capitalize">{selectedMember.relation}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedMember(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4 text-xs">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block text-[10px]">Link Status:</span>
                <span className={`font-bold ${selectedMember.status === 'accepted' ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {selectedMember.status === 'accepted' ? 'Linked (accepted)' : selectedMember.canAccept ? 'Awaiting your response' : 'Request pending their acceptance'}
                </span>
              </div>

              {selectedMember.canAccept && (
                <button
                  onClick={() => { handleAcceptRelationship(selectedMember.id); setSelectedMember(null); }}
                  className="w-full px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" /> Accept This Link
                </button>
              )}

              <div className="bg-emerald-50/60 p-3 rounded-xl border border-emerald-100 text-slate-600">
                Family links don't share medical records or appointments automatically — each person controls access to
                their own records separately. That capability isn't available on this page yet.
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <button
                onClick={() => setSelectedMember(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-700 text-xs"
              >
                Close
              </button>
              <button
                onClick={() => handleRevokeRelationship(selectedMember.id)}
                className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs"
              >
                Remove Link
              </button>
            </div>

          </div>
        </div>
      )}


      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-xl border border-emerald-500/30 flex items-center gap-3 animate-in slide-in-from-bottom-5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold">{toastMessage}</span>
        </div>
      )}

    </div>
  );
}
