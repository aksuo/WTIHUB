/**
 * WTI SMP - Design Tokens (Persona 5 x Minimalist High-Contrast Noir)
 */

export const DESIGN_TOKENS = {
  colors: {
    background: {
      void: '#050505',
      canvas: '#0D0D0D',
      surface: '#171717',
      surfaceRaised: '#222222',
      border: '#2E2E2E',
    },
    foreground: {
      primary: '#FFFFFF',
      secondary: '#E4E4E7',
      muted: '#A1A1AA',
      subtle: '#52525B',
    },
    persona: {
      red: '#E60012',        // Phantom Crimson Red
      redHover: '#FF1A2B',
      redDark: '#8A000B',
      redGlow: 'rgba(230, 0, 18, 0.45)',
    },
    status: {
      open: '#00FF66',       // Neon Acid Green
      locked: '#71717A',     // Charcoal Muted
      active: '#E60012',     // Persona Red
      finished: '#EAB308',   // Trophy Gold
    }
  },
  typography: {
    fontFamilies: {
      sans: 'var(--font-geist-sans), system-ui, sans-serif',
      mono: 'var(--font-geist-mono), monospace',
      display: '"Impact", "Bebas Neue", "Montserrat", sans-serif',
    },
    scale: {
      hero: 'text-5xl md:text-7xl lg:text-8xl font-black tracking-tighter uppercase italic',
      h1: 'text-4xl md:text-5xl font-black tracking-tight uppercase italic',
      h2: 'text-2xl md:text-3xl font-extrabold tracking-tight uppercase',
      h3: 'text-xl md:text-2xl font-bold uppercase',
      body: 'text-sm md:text-base font-normal leading-relaxed',
      caption: 'text-xs md:text-sm font-medium uppercase tracking-wider',
      tag: 'text-xs font-mono font-bold uppercase tracking-widest',
    }
  },
  shapes: {
    skewAngle: '-skew-x-6',
    skewSlight: '-skew-x-2',
    cutCorner: 'clip-path-polygon',
    borderThick: 'border-2 border-white',
    borderPersona: 'border-2 border-[#E60012]',
  },
  transitions: {
    snappy: 'transition-all duration-200 ease-out',
    spring: {
      type: 'spring',
      stiffness: 400,
      damping: 25,
    }
  }
} as const;
