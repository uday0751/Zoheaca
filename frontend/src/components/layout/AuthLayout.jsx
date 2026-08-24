import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import Logo from '../ui/Logo';

export default function AuthLayout({ children, imageSrc, imageAlt, floatingCard, headline, subheadline }) {
  const containerRef = useRef(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (prefersReducedMotion) return;
    
    let ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      
      // Layer 1: Mesh breathes in
      tl.fromTo('.ambient-mesh', 
        { scale: 1.1, opacity: 0 },
        { scale: 1, opacity: 1, duration: 1.2 }
      )
      // Layer 2: Image scale & fade
      .fromTo('.mid-layer-image', 
        { scale: 1.05, opacity: 0, filter: 'blur(10px)' },
        { scale: 1, opacity: 1, filter: 'blur(0px)', duration: 1 },
        0.1 // start early
      )
      // Layer 4: Glass panel slides in
      .fromTo('.glass-panel-bg',
        { opacity: 0, x: 20 },
        { opacity: 1, x: 0, duration: 0.8 },
        0.2
      )
      .fromTo('.glass-panel-content',
        { opacity: 0, y: 15 },
        { opacity: 1, y: 0, duration: 0.8 },
        0.3
      )
      // Layer 3: Floating UI cascades in
      .fromTo('.front-floating-ui',
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, stagger: 0.1, ease: 'back.out(1.2)' },
        0.4
      );
      
    }, containerRef);
    
    return () => ctx.revert();
  }, [prefersReducedMotion]);

  const handleMouseMove = (e) => {
    if (prefersReducedMotion) return;
    const { clientX, clientY } = e;
    const x = (clientX / window.innerWidth - 0.5) * 15;
    const y = (clientY / window.innerHeight - 0.5) * 15;
    setMousePos({ x, y });
  };

  return (
    <div 
      ref={containerRef} 
      onMouseMove={handleMouseMove}
      className="relative flex min-h-screen w-full bg-background overflow-hidden selection:bg-primary/20 selection:text-primary"
    >
      {/* LAYER 1: Ambient Mesh Background */}
      <div className="ambient-mesh absolute inset-0 z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-brand-lake/15 mix-blend-multiply blur-[100px] animate-[pulse_6s_ease-in-out_infinite]"></div>
        <div className="absolute bottom-[-10%] right-[20%] w-[60vw] h-[60vw] rounded-full bg-brand-mint/10 mix-blend-multiply blur-[120px] animate-[pulse_8s_ease-in-out_infinite]" style={{ animationDelay: '2s' }}></div>
      </div>

      {/* LAYER 2: Mid Layer Image (Asymmetric Left Panel) */}
      <div className="relative hidden lg:flex lg:w-[58%] z-10 h-screen pr-8 py-5 pl-5">
        <div className="relative h-full w-full overflow-hidden rounded-[2.5rem] shadow-2xl bg-muted border border-border/30">
          <motion.div 
            className="absolute inset-[-5%] w-[110%] h-[110%]"
            animate={{ x: mousePos.x, y: mousePos.y }}
            transition={{ type: 'spring', stiffness: 50, damping: 30 }}
          >
            <img 
              src={imageSrc} 
              alt={imageAlt} 
              className="mid-layer-image h-full w-full object-cover"
            />
          </motion.div>
          
          {/* Depth Gradients */}
          <div className="absolute inset-0 z-10 bg-gradient-to-tr from-brand-lake/80 via-brand-lake/30 to-transparent mix-blend-multiply"></div>
          <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-90"></div>
          
          {/* Focal Typographic Moment */}
          <div className="relative z-20 flex h-full flex-col justify-between p-12">
            <Logo className="front-floating-ui [&_span]:text-white" />
            
            <div className="w-full flex flex-col justify-end mt-auto max-w-lg">
              {headline && (
                <h2 className="front-floating-ui font-serif text-5xl font-medium tracking-tight text-white drop-shadow-lg leading-[1.1] mb-6">
                  {headline}
                </h2>
              )}
              {subheadline && (
                <p className="front-floating-ui font-sans text-lg text-white/80 drop-shadow-md">
                  {subheadline}
                </p>
              )}
            </div>
          </div>

          {/* LAYER 3: Front Floating UI Slot */}
          <div className="absolute right-12 top-[40%] -translate-y-1/2 z-30 pointer-events-none">
            {floatingCard && (
              <motion.div
                className="front-floating-ui pointer-events-auto"
                animate={prefersReducedMotion ? {} : { y: [0, -12, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              >
                {floatingCard}
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* LAYER 4: Glass Form Surface (Right Panel) */}
      <div className="relative z-20 flex w-full lg:w-[42%] flex-col justify-center px-6 py-12 sm:px-12 lg:px-16 h-screen overflow-y-auto">
        <div className="glass-panel-bg absolute inset-0 bg-background/80 backdrop-blur-3xl border-l border-border/20 lg:-ml-12 lg:rounded-l-[3rem] shadow-[-20px_0_40px_rgba(0,0,0,0.08)]"></div>
        <div className="glass-panel-content relative z-30 w-full max-w-md mx-auto">
          <div className="lg:hidden mb-12">
            <Logo />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
