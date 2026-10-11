import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Star,
  Building2,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  Video,
  MapPin,
  Users,
  Clock,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play
} from 'lucide-react';

export default function Doctor3DFlowCarousel({ doctors }) {
  const containerRef = useRef(null);
  const trackRef = useRef(null);
  const cardRefs = useRef([]);
  const animFrameId = useRef(null);

  const [isHovered, setIsHovered] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);

  // Track continuous position (in px)
  const posRef = useRef(0);
  const isInteractingRef = useRef(false);
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartPosRef = useRef(0);
  const hasMovedRef = useRef(false);
  const singleSetWidthRef = useRef(0);

  // Triple set of doctors for seamless infinite 3D wrap-around
  const allDoctors = [...doctors, ...doctors, ...doctors];

  // Measure card and set dimensions
  useEffect(() => {
    const updateDimensions = () => {
      if (!cardRefs.current[0] || !trackRef.current) return;
      const firstCard = cardRefs.current[0];
      const secondCard = cardRefs.current[1];
      if (firstCard && secondCard) {
        const gap = secondCard.offsetLeft - (firstCard.offsetLeft + firstCard.offsetWidth);
        const cardWithGap = firstCard.offsetWidth + gap;
        singleSetWidthRef.current = cardWithGap * doctors.length;

        // Center initial position so user starts in the middle set
        if (posRef.current === 0) {
          posRef.current = -singleSetWidthRef.current;
        }
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, [doctors.length]);

  // Main 3D Flow Animation Loop (60-120fps hardware-accelerated)
  useEffect(() => {
    let lastTime = performance.now();

    const animate = (currentTime) => {
      const delta = (currentTime - lastTime) / 1000;
      lastTime = currentTime;

      const container = containerRef.current;
      const track = trackRef.current;
      const singleSetWidth = singleSetWidthRef.current;

      if (container && track && singleSetWidth > 0) {
        // Continuous flow from left to right (positive velocity) when playing & not hovered/dragging
        if (isPlaying && !isInteractingRef.current && !isDraggingRef.current) {
          const speed = 55; // pixels per second for a smooth, elegant flow
          posRef.current += speed * delta;
        }

        // Infinite loop wrap-around
        if (posRef.current >= 0) {
          posRef.current -= singleSetWidth;
        } else if (posRef.current <= -2 * singleSetWidth) {
          posRef.current += singleSetWidth;
        }

        // Apply track movement
        track.style.transform = `translate3d(${posRef.current}px, 0, 0)`;

        // Calculate 3D zoom & perspective for each card based on distance from center
        const containerRect = container.getBoundingClientRect();
        const centerX = containerRect.left + containerRect.width / 2;
        const focusRadius = Math.max(containerRect.width * 0.42, 380);

        for (let i = 0; i < cardRefs.current.length; i++) {
          const card = cardRefs.current[i];
          if (!card) continue;

          const cardRect = card.getBoundingClientRect();
          const cardCenter = cardRect.left + cardRect.width / 2;
          const diff = cardCenter - centerX; // distance from center
          const distRatio = Math.min(Math.abs(diff) / focusRadius, 1); // 0 at center, 1 at edge

          // 1. Zoom (Scale): Zoom in at center (1.12), zoom out at sides (0.86)
          const scale = (1.12 - 0.26 * distRatio).toFixed(3);

          // 2. 3D Rotation (rotateY): Cards on left face right, cards on right face left
          const normalizedDiff = Math.max(-1, Math.min(1, diff / focusRadius));
          const rotateY = (-normalizedDiff * 14).toFixed(2);

          // 3. 3D Depth (translateZ): Center card pops out towards viewer
          const translateZ = Math.round((1 - distRatio) * 65);

          // 4. Vertical elevation: Center card lifts up slightly
          const translateY = Math.round(-(1 - distRatio) * 14);

          // 5. Opacity & Z-Index
          const opacity = (0.65 + 0.35 * (1 - distRatio)).toFixed(2);
          const zIndex = Math.round((1 - distRatio) * 40);

          // Apply 3D transform directly to card DOM for maximum performance
          card.style.transform = `perspective(1200px) translate3d(0, ${translateY}px, ${translateZ}px) scale(${scale}) rotateY(${rotateY}deg)`;
          card.style.opacity = opacity;
          card.style.zIndex = zIndex;

          // Activate center luminous glow aura
          const glow = card.querySelector('.card-spotlight-aura');
          if (glow) {
            const glowOpacity = Math.max(0, 1 - distRatio * 2.2).toFixed(2);
            glow.style.opacity = glowOpacity;
          }

          // Specular border on center card
          const rim = card.querySelector('.card-spotlight-rim');
          if (rim) {
            const rimOpacity = Math.max(0, 1 - distRatio * 2.5).toFixed(2);
            rim.style.opacity = rimOpacity;
          }
        }
      }

      animFrameId.current = requestAnimationFrame(animate);
    };

    animFrameId.current = requestAnimationFrame(animate);
    return () => {
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
    };
  }, [isPlaying]);

  // Mouse & Touch Dragging Handlers
  const handlePointerDown = (e) => {
    isDraggingRef.current = true;
    isInteractingRef.current = true;
    dragStartXRef.current = e.clientX || (e.touches && e.touches[0].clientX) || 0;
    dragStartPosRef.current = posRef.current;
    hasMovedRef.current = false;
  };

  const handlePointerMove = (e) => {
    if (!isDraggingRef.current) return;
    const currentX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
    const deltaX = currentX - dragStartXRef.current;
    if (Math.abs(deltaX) > 4) {
      hasMovedRef.current = true;
    }
    posRef.current = dragStartPosRef.current + deltaX;
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
    setTimeout(() => {
      isInteractingRef.current = false;
    }, 400);
  };

  // Nudge controls (Left / Right arrows)
  const nudge = useCallback((direction) => {
    const cardStep = 320;
    posRef.current += direction === 'left' ? -cardStep : cardStep;
  }, []);

  return (
    <div className="relative w-full select-none py-6 sm:py-8">
      {/* 3D Flow Controls Bar */}
      <div className="max-w-[1420px] mx-auto px-4 sm:px-6 lg:px-10 mb-4 flex items-center justify-between">
        {/* Live 3D Status Indicator */}
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/90 border border-slate-200/90 shadow-2xs text-xs font-semibold text-slate-700">
            <span className={`w-2 h-2 rounded-full ${isPlaying && !isHovered ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`} />
            <span>{isPlaying && !isHovered ? '3D Flow Active' : 'Flow Paused'}</span>
          </div>
          <span className="text-xs text-slate-400 hidden sm:inline">• Moving left to right (Zooming in at center)</span>
        </div>

        {/* Action Controls: Pause/Play + Arrow Step Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            aria-label={isPlaying ? 'Pause 3D flow' : 'Play 3D flow'}
            className="p-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 hover:text-slate-900 transition-all shadow-2xs cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          </button>
          <button
            onClick={() => nudge('right')}
            aria-label="Previous doctor"
            className="p-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 hover:text-slate-900 transition-all shadow-2xs cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => nudge('left')}
            aria-label="Next doctor"
            className="p-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 hover:text-slate-900 transition-all shadow-2xs cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ── 3D Viewport with Depth Perspective & Fade Masks ── */}
      <div
        ref={containerRef}
        onMouseEnter={() => {
          setIsHovered(true);
          isInteractingRef.current = true;
        }}
        onMouseLeave={() => {
          setIsHovered(false);
          isInteractingRef.current = false;
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="relative w-full overflow-hidden py-8 cursor-grab active:cursor-grabbing [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]"
        style={{ perspective: '1400px', transformStyle: 'preserve-3d' }}
      >
        {/* Continuous Track */}
        <div
          ref={trackRef}
          className="flex gap-6 sm:gap-7 items-center will-change-transform"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {allDoctors.map((doctor, index) => (
            <div
              key={`${doctor.id}-${index}`}
              ref={(el) => (cardRefs.current[index] = el)}
              className="w-[285px] sm:w-[305px] shrink-0 bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-3.5 border border-slate-200/80 hover:border-slate-400 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] hover:shadow-[0_20px_40px_rgba(0,0,0,0.08)] flex flex-col justify-between group text-left relative will-change-transform transition-all duration-300"
              style={{ transformOrigin: 'center center' }}
            >
              {/* Luminous Ambient Spotlight Aura (Activated when at Center) */}
              <div className="card-spotlight-aura absolute -inset-1.5 rounded-[28px] bg-gradient-to-tr from-slate-300/30 via-emerald-300/15 to-slate-200/20 blur-xl pointer-events-none -z-10 transition-opacity duration-200 opacity-0" />

              {/* Specular Rim Light on Center Card */}
              <div className="card-spotlight-rim absolute inset-0 rounded-2xl sm:rounded-3xl border-2 border-slate-900/40 pointer-events-none z-20 transition-opacity duration-200 opacity-0" />

              <div>
                {/* Studio Portrait Container with Inset Schematic Card */}
                <div className="relative w-full h-[155px] rounded-xl sm:rounded-2xl overflow-hidden bg-[#F4F4F6] mb-3">
                  <img
                    src={doctor.image}
                    alt={doctor.name}
                    className="w-full h-full object-cover object-[center_18%] group-hover:scale-105 transition-transform duration-500 ease-out"
                    draggable={false}
                  />

                  {/* Top-Left: Verified Badge */}
                  <div className="absolute top-2.5 left-2.5 bg-white/95 backdrop-blur-md px-2.5 py-0.5 rounded-md shadow-2xs flex items-center gap-1.5 border border-white/80">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span className="text-[9px] font-bold text-slate-900 tracking-widest uppercase">Verified</span>
                  </div>

                  {/* Top-Right: Rating Pill */}
                  <div className="absolute top-2.5 right-2.5 bg-white/95 backdrop-blur-md px-2 py-0.5 rounded-md shadow-2xs flex items-center gap-1 border border-white/80">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    <span className="text-[10px] font-bold text-slate-900">{doctor.rating}</span>
                  </div>

                  {/* Inset Schematic Schedule Card (Horizon Estate Blueprint Inset Style) */}
                  <div className="absolute bottom-2 right-2 bg-white/95 backdrop-blur-md rounded-lg p-1.5 px-2 shadow-md border border-white/90 flex items-center gap-1.5 pointer-events-none">
                    <div className="w-5 h-5 rounded-md bg-slate-100 flex items-center justify-center text-slate-700">
                      <Clock className="w-3 h-3 text-slate-800" />
                    </div>
                    <div className="text-left">
                      <span className="text-[7px] font-bold text-slate-400 block uppercase tracking-wider leading-none">
                        Next
                      </span>
                      <span className="text-[9px] font-bold text-slate-900 block leading-tight">
                        {doctor.nextSlot || 'Today 2 PM'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Doctor Info Section (Exact Azura Villa $470,000 Typography & Grid) */}
                <div className="px-1">
                  {/* Title & Price Top Row */}
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-bold text-[15px] text-slate-900 tracking-tight group-hover:text-emerald-700 transition-colors truncate">
                      {doctor.name}
                    </h3>
                    <div className="text-sm font-bold text-slate-900 shrink-0 tracking-tight">
                      {doctor.fee}
                    </div>
                  </div>

                  {/* Speciality & Hospital Subline */}
                  <div className="flex items-center justify-between text-xs text-slate-400 font-medium mt-0.5">
                    <span className="truncate">
                      {doctor.specialty} • {doctor.hospital}
                    </span>
                    <span className="text-[10px] text-slate-400 shrink-0 ml-1">/consult</span>
                  </div>

                  {/* Horizontal Minimalist Specs Row */}
                  <div className="mt-2.5 pt-2.5 border-t border-slate-100 grid grid-cols-3 gap-1 text-[11px] text-slate-600 font-medium">
                    <span className="truncate text-slate-700">{doctor.degree || 'MD'}</span>
                    <span className="text-center text-slate-700">{doctor.experience} Exp</span>
                    <span className="text-right text-slate-700">In-Clinic</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="pt-3 px-1">
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/find-doctors"
                    onClick={(e) => {
                      if (hasMovedRef.current) e.preventDefault();
                    }}
                    className="py-2 px-2 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold text-center transition-all flex items-center justify-center shadow-2xs"
                  >
                    Profile
                  </Link>
                  <Link
                    to="/find-doctors"
                    onClick={(e) => {
                      if (hasMovedRef.current) e.preventDefault();
                    }}
                    className="py-2 px-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-semibold text-center shadow-sm transition-all flex items-center justify-center gap-1"
                  >
                    <span>Book visit</span>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
