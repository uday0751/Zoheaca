import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function AuthShowcase() {
  return (
    <div className="relative flex h-full min-h-[640px] w-full flex-col justify-between overflow-hidden bg-gradient-to-b from-[#3d2f7a] via-[#241a45] to-[#0a0714] p-6">
      {/* dusk sky glow */}
      <div className="pointer-events-none absolute left-1/2 top-[28%] h-64 w-64 -translate-x-1/2 rounded-full bg-primary/40 blur-[90px]" />
      <div className="pointer-events-none absolute right-0 top-0 h-72 w-72 rounded-full bg-secondary-container/20 blur-[100px]" />

      {/* rolling hill silhouette */}
      <svg
        className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 w-full"
        viewBox="0 0 800 500"
        preserveAspectRatio="none"
      >
        <path
          d="M0,300 C120,230 220,340 340,270 C460,200 540,320 650,250 C720,205 760,230 800,210 L800,500 L0,500 Z"
          fill="url(#hillGradient)"
        />
        <path
          d="M0,360 C140,300 260,400 400,340 C540,280 620,380 800,320 L800,500 L0,500 Z"
          fill="url(#hillGradientLow)"
        />
        <defs>
          <linearGradient id="hillGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#241a45" />
            <stop offset="100%" stopColor="#0d0a1c" />
          </linearGradient>
          <linearGradient id="hillGradientLow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#120d24" />
            <stop offset="100%" stopColor="#050308" />
          </linearGradient>
        </defs>
      </svg>

      {/* heartbeat pulse line over the horizon */}
      <svg
        className="pointer-events-none absolute inset-x-8 bottom-[38%] h-16 w-[calc(100%-4rem)] opacity-80"
        viewBox="0 0 400 60"
        fill="none"
      >
        <path
          d="M0 32 H130 L150 8 L170 54 L188 24 L204 32 H400"
          stroke="#4ade80"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {/* stars */}
      <div className="pointer-events-none absolute inset-0">
        {[
          [12, 14],
          [78, 10],
          [40, 22],
          [64, 30],
          [22, 34],
          [90, 26],
        ].map(([x, y], i) => (
          <span
            key={i}
            className="absolute h-1 w-1 rounded-full bg-white/70"
            style={{ left: `${x}%`, top: `${y}%` }}
          />
        ))}
      </div>

      <div className="relative z-10 flex items-center justify-between">
        <span className="text-lg font-bold tracking-tight text-white">Zoheaca</span>
        <Link
          to="/"
          className="flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-body-sm text-white backdrop-blur-md transition hover:bg-white/20"
        >
          Back to website
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="relative z-10">
        <p className="text-h2 font-semibold leading-tight text-white">
          Compassionate care,
          <br />
          anytime, anywhere.
        </p>
        <div className="mt-6 flex gap-2">
          <span className="h-1 w-6 rounded-full bg-white/30" />
          <span className="h-1 w-6 rounded-full bg-white/30" />
          <span className="h-1 w-8 rounded-full bg-white" />
        </div>
      </div>
    </div>
  );
}
