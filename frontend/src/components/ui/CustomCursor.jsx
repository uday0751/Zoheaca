import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useReducedMotion } from 'framer-motion';

export default function CustomCursor() {
  const cursorRef = useRef(null);
  const followerRef = useRef(null);
  const textRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const [isHovering, setIsHovering] = useState(false);
  const [hoverText, setHoverText] = useState('');

  useEffect(() => {
    // Hide cursor on touch devices or if reduced motion is on
    if (shouldReduceMotion || window.matchMedia("(pointer: coarse)").matches) {
      if (cursorRef.current) cursorRef.current.style.display = 'none';
      if (followerRef.current) followerRef.current.style.display = 'none';
      return;
    }

    // Set GSAP quicksetters for performance
    const cursorSetX = gsap.quickSetter(cursorRef.current, "x", "px");
    const cursorSetY = gsap.quickSetter(cursorRef.current, "y", "px");
    
    const followerSetX = gsap.quickSetter(followerRef.current, "x", "px");
    const followerSetY = gsap.quickSetter(followerRef.current, "y", "px");

    // Track mouse coordinates
    let mouseX = 0;
    let mouseY = 0;
    
    // Track follower coordinates (for lerping)
    let followerX = 0;
    let followerY = 0;

    const onMouseMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      
      // Instantly update the small dot
      cursorSetX(mouseX);
      cursorSetY(mouseY);
    };

    // Animation loop for the lagging follower
    gsap.ticker.add(() => {
      const dt = 1.0 - Math.pow(1.0 - 0.2, gsap.ticker.deltaRatio()); 
      followerX += (mouseX - followerX) * 0.15;
      followerY += (mouseY - followerY) * 0.15;
      
      followerSetX(followerX);
      followerSetY(followerY);
    });

    window.addEventListener('mousemove', onMouseMove);

    // Add global event delegation for hover states
    const handleMouseOver = (e) => {
      const target = e.target;
      const clickable = target.closest('a, button, input, [role="button"], .interactive');
      const card = target.closest('.doctor-card'); // example specific hover

      if (card) {
        setIsHovering(true);
        setHoverText('View');
      } else if (clickable) {
        setIsHovering(true);
        setHoverText('');
      } else {
        setIsHovering(false);
        setHoverText('');
      }
    };

    window.addEventListener('mouseover', handleMouseOver);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseover', handleMouseOver);
    };
  }, [shouldReduceMotion]);

  if (shouldReduceMotion) return null;

  return (
    <>
      <style>{`
        body { cursor: none; }
        a, button, input, [role="button"] { cursor: none !important; }
      `}</style>
      
      {/* Small instant dot */}
      <div 
        ref={cursorRef}
        className="fixed top-0 left-0 w-2 h-2 bg-primary rounded-full pointer-events-none z-[9999] mix-blend-difference transform -translate-x-1/2 -translate-y-1/2"
      />
      
      {/* Lagging follower circle */}
      <div 
        ref={followerRef}
        className="fixed top-0 left-0 flex items-center justify-center pointer-events-none z-[9998] transform -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ease-out"
        style={{
          width: isHovering ? (hoverText ? '60px' : '40px') : '32px',
          height: isHovering ? (hoverText ? '60px' : '40px') : '32px',
          backgroundColor: isHovering ? 'var(--color-primary)' : 'transparent',
          border: isHovering ? 'none' : '1px solid var(--color-primary)',
          borderRadius: '50%',
          opacity: 0.6,
          mixBlendMode: 'difference'
        }}
      >
        <span 
          ref={textRef}
          className={`text-[10px] font-mono font-bold tracking-widest text-primary-foreground uppercase transition-opacity duration-200 ${isHovering && hoverText ? 'opacity-100' : 'opacity-0'}`}
        >
          {hoverText}
        </span>
      </div>
    </>
  );
}
