import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar as CalendarIcon, Clock, User, CheckCircle2, ChevronRight, ChevronLeft } from 'lucide-react';

export default function BookingWidget({ doctor, onClose }) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    date: '',
    time: '',
    patientName: 'John Doe', // Mock logged in user
    reason: '',
  });

  const nextStep = () => setStep((s) => Math.min(s + 1, 4));
  const prevStep = () => setStep((s) => Math.max(s - 1, 1));

  const steps = [
    { num: 1, label: 'Schedule' },
    { num: 2, label: 'Details' },
    { num: 3, label: 'Confirm' },
  ];

  // Animation variants
  const slideVariants = {
    enter: (direction) => ({
      x: direction > 0 ? '100%' : '-100%',
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (direction) => ({
      x: direction < 0 ? '100%' : '-100%',
      opacity: 0,
    }),
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative flex w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border bg-muted/30 px-6 py-4">
          <div>
            <h2 className="font-serif text-xl font-medium text-foreground">Book Appointment</h2>
            <p className="font-sans text-sm text-muted-foreground">{doctor.name}</p>
          </div>
          <button
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-full bg-background border border-border text-muted-foreground transition-colors hover:bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="px-6 pt-6">
          <div className="relative flex items-center justify-between">
            <div className="absolute left-0 top-1/2 -z-10 h-0.5 w-full -translate-y-1/2 bg-border"></div>
            <div
              className="absolute left-0 top-1/2 -z-10 h-0.5 -translate-y-1/2 bg-primary transition-all duration-500 ease-in-out"
              style={{ width: `${((step - 1) / 2) * 100}%` }}
            ></div>
            
            {steps.map((s) => (
              <div key={s.num} className="flex flex-col items-center gap-2 bg-card px-2">
                <div
                  className={`flex size-8 items-center justify-center rounded-full text-sm font-semibold transition-colors duration-300 ${
                    step >= s.num ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground border border-border'
                  }`}
                >
                  {s.num}
                </div>
                <span className={`text-xs ${step >= s.num ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Content Area */}
        <div className="relative min-h-[350px] overflow-hidden p-6">
          <AnimatePresence mode="wait" custom={1}>
            
            {step === 1 && (
              <motion.div
                key="step1"
                initial="enter" animate="center" exit="exit" variants={slideVariants}
                transition={{ type: 'tween', ease: 'anticipate', duration: 0.3 }}
                className="absolute inset-0 px-6 py-4"
              >
                <h3 className="mb-4 font-serif text-lg text-foreground">Select Date & Time</h3>
                <div className="grid gap-4">
                  <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
                    {['Today', 'Tomorrow', 'Wed 14', 'Thu 15'].map((d, i) => (
                      <button
                        key={d}
                        onClick={() => setFormData({ ...formData, date: d })}
                        className={`min-w-[80px] rounded-xl border p-3 text-center transition-colors ${
                          formData.date === d ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-muted text-foreground'
                        }`}
                      >
                        <span className="block font-sans text-sm font-medium">{d}</span>
                      </button>
                    ))}
                  </div>
                  
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {['09:00 AM', '10:30 AM', '02:00 PM', '03:15 PM', '04:30 PM'].map((t) => (
                      <button
                        key={t}
                        onClick={() => setFormData({ ...formData, time: t })}
                        className={`rounded-lg border p-2 text-center font-sans text-sm transition-colors ${
                          formData.time === t ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:bg-muted text-foreground'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial="enter" animate="center" exit="exit" variants={slideVariants}
                transition={{ type: 'tween', ease: 'anticipate', duration: 0.3 }}
                className="absolute inset-0 px-6 py-4 flex flex-col gap-4"
              >
                <h3 className="font-serif text-lg text-foreground">Patient Details</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="mb-1 block font-sans text-sm font-medium text-foreground">Booking for</label>
                    <div className="flex gap-2">
                      <button className="flex-1 rounded-xl border border-primary bg-primary/10 px-4 py-3 text-left font-sans text-sm text-primary">
                        Self ({formData.patientName})
                      </button>
                      <button className="flex-1 rounded-xl border border-border px-4 py-3 text-left font-sans text-sm text-muted-foreground hover:bg-muted">
                        + Add Family Member
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block font-sans text-sm font-medium text-foreground">Reason for visit (Optional)</label>
                    <textarea
                      className="w-full rounded-xl border border-border bg-transparent p-3 font-sans text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
                      rows="3"
                      placeholder="e.g., Routine checkup, specific symptoms..."
                      value={formData.reason}
                      onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                    ></textarea>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial="enter" animate="center" exit="exit" variants={slideVariants}
                transition={{ type: 'tween', ease: 'anticipate', duration: 0.3 }}
                className="absolute inset-0 flex flex-col items-center justify-center px-6 py-4 text-center"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', bounce: 0.5, delay: 0.2 }}
                  className="mb-6 flex size-20 items-center justify-center rounded-full bg-brand-mint/20 text-brand-mint"
                >
                  <CheckCircle2 className="size-10 text-primary" />
                </motion.div>
                <h3 className="font-serif text-2xl text-foreground">Booking Confirmed!</h3>
                <p className="mt-2 font-sans text-sm text-muted-foreground">
                  Your appointment with {doctor.name} is confirmed for {formData.date} at {formData.time}.
                </p>
                
                <div className="mt-8 w-full rounded-2xl border border-border bg-muted/30 p-4 text-left">
                  <div className="flex items-center gap-3 border-b border-border pb-3">
                    <CalendarIcon className="size-5 text-primary" />
                    <div>
                      <p className="font-sans text-sm font-medium text-foreground">{formData.date}</p>
                      <p className="font-sans text-xs text-muted-foreground">{formData.time}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 pt-3">
                    <User className="size-5 text-primary" />
                    <p className="font-sans text-sm font-medium text-foreground">{formData.patientName}</p>
                  </div>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>

        {/* Footer Actions */}
        {step < 3 && (
          <div className="flex items-center justify-between border-t border-border bg-card px-6 py-4">
            <button
              onClick={step === 1 ? onClose : prevStep}
              className="flex items-center gap-1 rounded-full px-4 py-2 font-sans text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {step > 1 && <ChevronLeft className="size-4" />}
              {step === 1 ? 'Cancel' : 'Back'}
            </button>
            <button
              onClick={nextStep}
              disabled={step === 1 && (!formData.date || !formData.time)}
              className="flex items-center gap-1 rounded-full bg-primary px-6 py-2 font-sans text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {step === 2 ? 'Confirm Booking' : 'Continue'}
              {step < 2 && <ChevronRight className="size-4" />}
            </button>
          </div>
        )}
        
        {step === 3 && (
          <div className="border-t border-border bg-card px-6 py-4">
            <button
              onClick={onClose}
              className="w-full rounded-full bg-primary px-6 py-3 font-sans text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              View My Appointments
            </button>
          </div>
        )}

      </motion.div>
    </div>
  );
}
