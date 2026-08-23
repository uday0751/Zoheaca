import { motion } from 'framer-motion';
import { FileText, Activity, Stethoscope, Pill } from 'lucide-react';

const timelineEvents = [
  {
    id: 1,
    date: 'Oct 24, 2024',
    title: 'Cardiology Follow-up',
    doctor: 'Dr. Sarah Jenkins',
    type: 'appointment',
    icon: Stethoscope,
    color: 'text-brand-lake',
    bg: 'bg-brand-lake/10',
    border: 'border-brand-lake/20',
  },
  {
    id: 2,
    date: 'Oct 20, 2024',
    title: 'Lipid Panel Results',
    lab: 'CityHealth Labs',
    type: 'report',
    icon: Activity,
    color: 'text-brand-mint',
    bg: 'bg-brand-mint/20',
    border: 'border-brand-mint/30',
  },
  {
    id: 3,
    date: 'Sep 15, 2024',
    title: 'Prescription Renewed',
    doctor: 'Dr. Michael Chen',
    type: 'prescription',
    icon: Pill,
    color: 'text-brand-sky',
    bg: 'bg-brand-sky/20',
    border: 'border-brand-sky/30',
  },
];

export default function HealthTimeline() {
  return (
    <div className="relative w-full py-4">
      {/* Vertical Line */}
      <div className="absolute left-6 top-8 h-[calc(100%-4rem)] w-px bg-border"></div>

      <div className="flex flex-col gap-8">
        {timelineEvents.map((event, i) => (
          <motion.div
            key={event.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: i * 0.15 }}
            className="group relative flex gap-6"
          >
            {/* Node */}
            <div className={`relative z-10 flex size-12 shrink-0 items-center justify-center rounded-full border ${event.border} ${event.bg} shadow-sm transition-transform duration-300 group-hover:scale-110`}>
              <event.icon className={`size-5 ${event.color}`} />
            </div>

            {/* Content Card */}
            <div className="flex-1 rounded-2xl border border-border bg-card p-5 shadow-sm transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-md">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="font-serif text-lg font-medium text-foreground">{event.title}</h4>
                  <p className="font-sans text-sm text-muted-foreground mt-0.5">
                    {event.doctor || event.lab}
                  </p>
                </div>
                <div className="rounded bg-muted px-2 py-1 font-sans text-xs font-medium text-muted-foreground">
                  {event.date}
                </div>
              </div>
              
              <div className="mt-4 flex gap-3">
                <button className="font-sans text-sm font-medium text-primary hover:underline">
                  View Details
                </button>
                {event.type === 'report' && (
                  <button className="font-sans text-sm font-medium text-muted-foreground hover:text-foreground">
                    Download PDF
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
