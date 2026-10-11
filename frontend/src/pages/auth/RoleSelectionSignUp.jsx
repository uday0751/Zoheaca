import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Stethoscope, Building2, ArrowRight, ShieldCheck } from 'lucide-react';
import AuthPortalLayout from '../../components/auth/AuthPortalLayout';

export default function RoleSelectionSignUp() {
  const navigate = useNavigate();

  const roles = [
    {
      id: 'patient',
      title: 'Patient Account',
      tagline: 'For individuals and families seeking verified healthcare',
      description: 'Book appointments, consult verified specialists, access your digital medical records, and manage lab tests seamlessly.',
      path: '/patient/signup',
      icon: User,
      iconColor: 'text-blue-600 bg-blue-50 border-blue-200',
      badge: 'Immediate access',
      badgeColor: 'bg-blue-50 text-blue-700',
      buttonBg: 'bg-blue-600 hover:bg-blue-700 text-white',
    },
    {
      id: 'doctor',
      title: 'Doctor Account',
      tagline: 'For licensed doctors and medical practitioners',
      description: 'Join our trusted clinical directory, manage your consultation schedule, consult with patients online, and build your digital practice.',
      path: '/doctor/signup',
      icon: Stethoscope,
      iconColor: 'text-[#0FA87A] bg-emerald-50 border-emerald-200',
      badge: 'Verified network',
      badgeColor: 'bg-emerald-50 text-emerald-700',
      buttonBg: 'bg-[#0FA87A] hover:bg-[#0c8e66] text-white',
    },
    {
      id: 'hospital',
      title: 'Hospital / Clinic Account',
      tagline: 'For healthcare facilities, clinics, and multi-bed hospitals',
      description: 'Register your facility, coordinate doctors and staff, handle patient appointments and inpatient admissions, and streamline billing.',
      path: '/hospital/signup',
      icon: Building2,
      iconColor: 'text-[#0FA87A] bg-emerald-50 border-emerald-200',
      badge: 'Facility management',
      badgeColor: 'bg-emerald-50 text-emerald-700',
      buttonBg: 'bg-[#0FA87A] hover:bg-[#0c8e66] text-white',
    },
  ];

  return (
    <AuthPortalLayout
      portal="neutral"
      badgeText="JOIN ZOHEACA HEALTHCARE"
      title="Choose How You Want to Join"
      subtitle="Select the account type that matches your needs. Each portal provides tailored healthcare tools and strict data privacy."
      benefits={[
        'Verified medical ecosystem connecting patients, doctors, and hospitals',
        'End-to-end encrypted medical documents and consultation records',
        'Dedicated dashboards tailored to your clinical or personal workflow',
        'Direct PostgreSQL database persistence with secure session controls',
      ]}
      heroImage="/card-hospital.png"
    >
      <div className="space-y-5 text-left">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Create Your Account
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Choose your role to start registration
          </p>
        </div>

        <div className="space-y-3.5">
          {roles.map((role) => {
            const Icon = role.icon;
            return (
              <div
                key={role.id}
                onClick={() => navigate(role.path)}
                className="group relative p-4 sm:p-5 rounded-2xl border border-slate-200/90 hover:border-slate-300 hover:shadow-lg transition-all cursor-pointer bg-white flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-3">
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center border shrink-0 ${role.iconColor}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900 group-hover:text-slate-950 flex items-center gap-2">
                        {role.title}
                      </h3>
                      <p className="text-xs text-slate-500 leading-snug">
                        {role.tagline}
                      </p>
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${role.badgeColor} shrink-0`}>
                    {role.badge}
                  </span>
                </div>

                <p className="text-xs text-slate-600 mb-3 pl-14">
                  {role.description}
                </p>

                <div className="flex justify-end pt-2 border-t border-slate-100">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-800 group-hover:text-[#0FA87A] transition-colors">
                    Continue with {role.title} <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Security / Admin notice */}
        <div className="rounded-xl bg-amber-50/60 border border-amber-200/60 p-3 flex items-start gap-2.5 text-xs text-amber-800">
          <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            <strong>Platform Administrators:</strong> Administrative accounts are provisioned exclusively through authorized backend controls.{' '}
            <Link to="/admin/login" className="font-bold underline hover:text-amber-950">
              Sign In to Admin Portal &rarr;
            </Link>
          </span>
        </div>

        {/* Already have an account footer */}
        <div className="text-center pt-2 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[#0FA87A] hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </AuthPortalLayout>
  );
}
