import React, { useEffect, useRef, useState } from 'react';
import { Bubble, Decoration } from '../types';

// --- SVG Components ---

const RockSVG = ({ color }: { color: string }) => (
  <svg viewBox="0 0 100 60" className="w-full h-full drop-shadow-2xl">
    {/* Highlight */}
    <path d="M5,60 L20,20 L50,5 L80,25 L95,60 Z" fill={color} />
    {/* Detailed faceting for a more realistic low-poly look */}
    <path d="M20,20 L50,5 L50,60" fill="rgba(0,0,0,0.2)" />
    <path d="M50,5 L80,25 L95,60 L50,60" fill="rgba(0,0,0,0.1)" />
    <path d="M20,20 L40,10 L70,25" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
  </svg>
);

const ShellSVG = ({ color }: { color: string }) => (
  <svg viewBox="0 0 40 40" className="w-full h-full drop-shadow-md">
    <path d="M5,35 Q20,0 35,35 Z" fill={color} />
    <path d="M5,35 Q20,10 35,35" fill="none" stroke="rgba(0,0,0,0.1)" strokeWidth="1" />
    <path d="M10,34 Q20,15 30,34" fill="none" stroke="rgba(0,0,0,0.1)" strokeWidth="1" />
  </svg>
);

const SeaweedSVG = ({ delay, color, height }: { delay: number; color: string; height: number }) => (
  <div 
    className="absolute bottom-0 origin-bottom"
    style={{ 
      height: `${height}px`, 
      width: '60px',
      transformOrigin: 'bottom center',
      animation: `sway 8s ease-in-out infinite alternate ${delay}s`
    }}
  >
    <svg viewBox="0 0 60 200" className="w-full h-full" preserveAspectRatio="none">
      <path
        d="M30,200 Q10,150 30,100 T30,0"
        fill="none"
        stroke={color}
        strokeWidth="12"
        strokeLinecap="round"
        opacity="0.8"
      />
      <path
        d="M30,200 Q50,160 30,110 T40,20"
        fill="none"
        stroke={color}
        strokeWidth="6"
        strokeLinecap="round"
        opacity="0.5"
        style={{ transformOrigin: 'bottom center', transform: 'scale(0.9)' }}
      />
    </svg>
  </div>
);

// --- Main Component ---

const OceanBackground: React.FC = () => {
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [decorations, setDecorations] = useState<Decoration[]>([]);
  const requestRef = useRef<number>(0);

  useEffect(() => {
    // --- Initialize Decorations (Seaweed, Large Rocks, Shells) ---
    const newDecorations: Decoration[] = [];
    
    // Seaweed (Dense and tall for atmosphere)
    for (let i = 0; i < 35; i++) {
      newDecorations.push({
        id: i,
        type: 'seaweed',
        x: (i / 35) * 100 + Math.random() * 5, 
        y: 0,
        scale: 0.9 + Math.random() * 0.8,
        color: Math.random() > 0.5 ? '#0f766e' : '#115e59', // Deep teal
      });
    }

    // Majestic Boulders
    for (let i = 0; i < 5; i++) {
      newDecorations.push({
        id: 100 + i,
        type: 'rock',
        // Carefully placed
        x: 5 + (i * 22) + (Math.random() * 5),
        y: -1, // Firmly planted
        scale: 3.0 + Math.random() * 2.0, // Large
        color: '#1e293b', // slate-800
      });
    }

    // Scattered Shells
    for (let i = 0; i < 10; i++) {
      newDecorations.push({
        id: 200 + i,
        type: 'shell',
        x: Math.random() * 100,
        y: Math.random() * 5,
        scale: 0.6 + Math.random() * 0.4,
        color: Math.random() > 0.5 ? '#e2e8f0' : '#cbd5e1', 
        rotation: Math.random() * 30 - 15,
      });
    }
    
    setDecorations(newDecorations);

    // Initial Bubbles
    const initialBubbles: Bubble[] = [];
    for(let i=0; i<40; i++) {
        initialBubbles.push({
            id: i,
            x: Math.random() * 100,
            y: Math.random() * 100,
            size: Math.random() * 4 + 1, // Smaller, more elegant bubbles
            speed: Math.random() * 0.2 + 0.05
        });
    }
    setBubbles(initialBubbles);

    const animate = () => {
      updatePhysics();
      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, []);

  const updatePhysics = () => {
    // Bubbles Logic
    setBubbles(prev => prev.map(b => ({
        ...b,
        y: b.y - b.speed < -5 ? 105 : b.y - b.speed,
        x: b.x + Math.sin(Date.now() / 3000 + b.id) * 0.02
    })));
  };

  return (
    <div className="fixed inset-0 z-0 overflow-hidden bg-[#020617] pointer-events-none">
      <style>{`
        @keyframes sway {
          0% { transform: rotate(3deg) translate(0,0); }
          100% { transform: rotate(-5deg) translate(8px, 0); }
        }
        @keyframes caustic {
          0% { opacity: 0.15; transform: scale(1.05); }
          50% { opacity: 0.08; transform: scale(1.1) translateX(15px); }
          100% { opacity: 0.15; transform: scale(1.05); }
        }
      `}</style>
      
      {/* Main Gradient: Deep Abyss */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0f172a] via-[#020617] to-black opacity-90"></div>
      
      {/* Subtle Glow from top */}
      <div className="absolute top-0 left-0 right-0 h-[40vh] bg-gradient-to-b from-[#1e3a8a]/20 to-transparent"></div>

      {/* Caustics / Sun Rays (Very subtle now) */}
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] mix-blend-overlay"></div>
      <div className="absolute inset-0 opacity-20 mix-blend-plus-lighter bg-[radial-gradient(circle_at_50%_-30%,_rgba(56,189,248,0.3),_transparent_70%)] animate-[caustic_12s_ease-in-out_infinite]"></div>

      {/* Seaweed Layer (Back) */}
      {decorations.filter(d => d.type === 'seaweed' && d.id % 2 === 0).map(d => (
        <div key={d.id} className="absolute bottom-0 blur-[1px]" style={{ left: `${d.x}%`, zIndex: 5 }}>
           <SeaweedSVG delay={Math.random() * 5} color={d.color} height={180 * d.scale} />
        </div>
      ))}

      {/* Rocks & Shells */}
      {decorations.filter(d => d.type !== 'seaweed').map(d => (
         <div 
           key={d.id} 
           className="absolute bottom-0"
           style={{ 
             left: `${d.x}%`, 
             bottom: `${d.y}%`, 
             width: d.type === 'rock' ? '140px' : '30px',
             height: d.type === 'rock' ? '100px' : '30px',
             transform: `scale(${d.scale}) rotate(${d.rotation || 0}deg)`,
             zIndex: 6
           }}
         >
            {d.type === 'rock' ? <RockSVG color={d.color} /> : <ShellSVG color={d.color} />}
         </div>
      ))}

      {/* Bubbles */}
      {bubbles.map(b => (
          <div 
            key={b.id}
            className="absolute rounded-full bg-slate-200/5 backdrop-blur-[1px]"
            style={{
                left: `${b.x}%`,
                top: `${b.y}%`,
                width: `${b.size}px`,
                height: `${b.size}px`,
                zIndex: 8,
                boxShadow: '0 0 2px rgba(255,255,255,0.1)'
            }}
          />
      ))}

      {/* Seaweed Layer (Front) */}
      {decorations.filter(d => d.type === 'seaweed' && d.id % 2 !== 0).map(d => (
        <div key={d.id} className="absolute bottom-0 blur-[0.5px]" style={{ left: `${d.x}%`, zIndex: 15 }}>
           <SeaweedSVG delay={Math.random() * 5} color={d.color} height={150 * d.scale} />
        </div>
      ))}

      {/* Vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_transparent_0%,_#020617_100%)] pointer-events-none z-20 opacity-80"></div>
    </div>
  );
};

export default OceanBackground;