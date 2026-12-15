// Motion token system for BTL Design System
// Philosophy: "Figma-level" motion - functional with occasional delight

export const motion = {
  // ─────────────────────────────────────────────────
  // DURATION (in milliseconds for JS, exported as CSS vars too)
  // ─────────────────────────────────────────────────
  duration: {
    instant: 50, // Press feedback
    micro: 100, // Hover states, small changes
    swift: 150, // Quick transitions, block insert
    standard: 200, // Standard interactions
    entrance: 200, // Elements entering
    exit: 150, // Elements leaving (faster than entrance)
    emphasis: 300, // Drawing attention
  },

  // ─────────────────────────────────────────────────
  // EASING (CSS cubic-bezier values)
  // ─────────────────────────────────────────────────
  easing: {
    standard: 'cubic-bezier(0.4, 0, 0.2, 1)',
    entrance: 'cubic-bezier(0, 0, 0.2, 1)',
    exit: 'cubic-bezier(0.4, 0, 1, 1)',
    overshoot: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    snappy: 'cubic-bezier(0.25, 0.1, 0.25, 1)',
  },

  // ─────────────────────────────────────────────────
  // SPRING CONFIGS (for Framer Motion)
  // ─────────────────────────────────────────────────
  spring: {
    snappy: { type: 'spring' as const, stiffness: 400, damping: 30, mass: 1 },
    gentle: { type: 'spring' as const, stiffness: 200, damping: 20, mass: 1 },
    pop: { type: 'spring' as const, stiffness: 300, damping: 20, mass: 1 },
    shift: { type: 'spring' as const, stiffness: 250, damping: 25, mass: 1 },
    // A slick, well-damped "glide" for travelling elements (e.g. a segmented
    // control's sliding active pill). Softer than `snappy` (400/30 reads stiff
    // and robotic) but quicker to settle than `shift`: it eases off the start,
    // carries a touch of natural follow-through, and lands without a visible
    // bounce. Tuned for the FixtureFilterBar pill slide.
    glide: { type: 'spring' as const, stiffness: 340, damping: 32, mass: 1 },
    // First Touch motion system (PAPER-FLIP.md section 6). Mass 1, so the
    // framer-motion form is `stiffness: k, damping: c`.
    /** 1 frame behind. Glued to the finger: a leaf under the finger, a photo pan. */
    follow: { type: 'spring' as const, stiffness: 900, damping: 60, mass: 1 },
    /** Settles in 570ms, no wobble. The book following the pointer. */
    tilt: { type: 'spring' as const, stiffness: 170, damping: 26, mass: 1 },
    /** Settles in 1180ms with one soft overshoot. The book let go; squaring up. */
    rest: { type: 'spring' as const, stiffness: 60, damping: 9, mass: 1 },
    /** Settles in 780ms. Lands, gives, settles. The book's drop onto the desk. */
    arrive: { type: 'spring' as const, stiffness: 120, damping: 14, mass: 1 },
    /** Settles in 510ms, no overshoot. Hand-off flight; chip to sheet; chip to reveal. */
    carry: { type: 'spring' as const, stiffness: 140, damping: 22, mass: 1 },
    /** Settles in 250ms. A leaf's curl and apex easing between held and free. */
    shape: { type: 'spring' as const, stiffness: 260, damping: 32, mass: 1 },
    /** Settles in 570ms. The corner lifting under a hovering pointer. */
    hint: { type: 'spring' as const, stiffness: 170, damping: 26, mass: 1 },
  },

  // One-shot springs baked to CSS `linear()` so they run on the compositor
  // (WAAPI or a keyframe), not in a JS loop. Pair each with its duration.
  // Fallback for browsers without `linear()`: `cubic-bezier(0.2, 0.8, 0.2, 1)`.
  springEasing: {
    carry: {
      duration: 510,
      easing:
        'linear(0, 0.028, 0.096, 0.185, 0.282, 0.377, 0.469, 0.554, 0.63, 0.696, 0.752, 0.8, 0.84, 0.873, 0.901, 0.922, 0.94, 0.954, 0.965, 0.974, 0.981, 0.986, 0.99, 0.993, 1)',
    },
    arrive: {
      duration: 780,
      easing:
        'linear(0, 0.055, 0.186, 0.35, 0.521, 0.677, 0.808, 0.911, 0.985, 1.034, 1.061, 1.072, 1.072, 1.064, 1.053, 1.041, 1.029, 1.018, 1.01, 1.003, 0.999, 0.996, 0.995, 0.995, 1)',
    },
    pop: {
      duration: 530,
      easing:
        'linear(0, 0.067, 0.218, 0.406, 0.597, 0.766, 0.902, 1.001, 1.064, 1.098, 1.108, 1.101, 1.086, 1.066, 1.045, 1.027, 1.012, 1.001, 0.994, 0.99, 0.988, 0.989, 0.991, 0.993, 1)',
    },
    rest: {
      duration: 1180,
      easing:
        'linear(0, 0.064, 0.214, 0.401, 0.592, 0.76, 0.898, 0.997, 1.061, 1.095, 1.106, 1.1, 1.085, 1.065, 1.045, 1.027, 1.012, 1.001, 0.994, 0.99, 0.989, 0.989, 0.991, 0.993, 1)',
    },
  },

  // ─────────────────────────────────────────────────
  // TIER 3: CEREMONY (per ADR-013 — theatrical, the 1%)
  //
  // Reserved for genuine moments: the onboarding magazine
  // page-curl and the Issue #1 reveal. These can exceed the
  // everyday-UI limits (300-800ms). Everything else stays
  // Tier 1/2. Keep this set small on purpose.
  // ─────────────────────────────────────────────────
  ceremony: {
    // Staggered text/element reveal (e.g. a spread settling in
    // after a turn, or the Issue #1 standfirst arriving). The
    // values mirror ADR-013's reveal tokens.
    reveal: {
      stagger: 30, // ms between successive elements/characters
      duration: 400, // total reveal envelope
      delay: 80, // lead-in before the first element appears
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)', // expo-out — soft, decisive landing
    },

    // The paper page-curl turn (hero flips: reveal + opening an
    // issue). Single-quad fragment-shader curl driven by uProgress
    // 0→1. Duration sits in the theatrical band; the easing front-
    // loads the peel then eases the lay-down so paper "settles".
    pageCurl: {
      duration: 620, // a deliberate, felt turn (300-800ms band)
      easing: 'cubic-bezier(0.33, 0.0, 0.15, 1)', // quick lift, gentle settle
      radius: 0.18, // cylinder radius in normalised page units
      shadowStrength: 0.55, // 0..1 — depth of the curl's cast shadow
    },

    // The rigid rotateY turn used for fast multi-page skimming.
    // Cheaper, snappier — closer to a real page being flicked.
    pageSkim: {
      duration: 320,
      easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
    },

    // Spring shapes (tension/friction/mass) describing the *feel* of each turn.
    // The page-flip engine animates by duration (`flippingTime`), so these are
    // retained as descriptive design tokens for any spring-driven ceremony work
    // (and historical parity): `turn` is the hero curl; `skim` the rigid flick;
    // `snap` the release-momentum settle; `coverOpen` the heaviest — the Issue #1
    // reveal swinging a near-180° magazine *cover* open on its spine (low
    // tension, heavy mass for a deliberate arc that lands without overshoot).
    spring: {
      turn: { tension: 210, friction: 28, mass: 1 },
      skim: { tension: 320, friction: 30, mass: 0.9 },
      snap: { tension: 260, friction: 24, mass: 0.8 },
      coverOpen: { tension: 120, friction: 30, mass: 1.8 },
    },
  },

  // ─────────────────────────────────────────────────
  // COMPONENT-SPECIFIC PRESETS (for Framer Motion)
  // ─────────────────────────────────────────────────
  presets: {
    avatar: {
      hover: { y: -3, scale: 1.08 },
      tap: { scale: 0.95 },
      initial: { y: 0, scale: 1 },
    },
    avatarEnter: {
      initial: { opacity: 0, scale: 0.8, x: 20 },
      animate: { opacity: 1, scale: 1, x: 0 },
    },
    avatarExit: {
      exit: { opacity: 0, scale: 0.8 },
    },
    iconButton: {
      hover: { scale: 1.05 },
      tap: { scale: 0.92 },
    },
    userPill: {
      hover: { y: -2, scale: 1.02 },
      tap: { scale: 0.98 },
    },
    tooltip: {
      initial: { opacity: 0, y: 4, scale: 0.96 },
      animate: { opacity: 1, y: 0, scale: 1 },
      exit: { opacity: 0, y: 2, scale: 0.98 },
    },
    dropdown: {
      initial: { opacity: 0, y: -8, scale: 0.96 },
      animate: { opacity: 1, y: 0, scale: 1 },
      exit: { opacity: 0, y: -4, scale: 0.98 },
    },
    contentCard: {
      hover: { y: -8, scale: 1.02 },
      tap: { scale: 0.98 },
      initial: { opacity: 0, y: 12 },
      animate: { opacity: 1, y: 0 },
    },
    heroCard: {
      hover: { scale: 1.008 },
      imageHover: { scale: 1.05 },
      initial: { opacity: 0, y: 20 },
      animate: { opacity: 1, y: 0 },
    },
    engagementAction: {
      hover: { scale: 1.15 },
      tap: { scale: 0.85 },
    },
  },
} as const;

// Type exports
export type MotionDuration = keyof typeof motion.duration;
export type MotionEasing = keyof typeof motion.easing;
export type MotionSpring = keyof typeof motion.spring;
export type MotionSpringEasing = keyof typeof motion.springEasing;
export type MotionPreset = keyof typeof motion.presets;
export type MotionCeremony = keyof typeof motion.ceremony;
export type MotionCeremonySpring = keyof typeof motion.ceremony.spring;

// CSS custom properties string for injection
export const motionCSSVars = `
  --motion-duration-instant: 50ms;
  --motion-duration-micro: 100ms;
  --motion-duration-swift: 150ms;
  --motion-duration-standard: 200ms;
  --motion-duration-entrance: 200ms;
  --motion-duration-exit: 150ms;
  --motion-duration-emphasis: 300ms;

  --motion-ease-standard: cubic-bezier(0.4, 0, 0.2, 1);
  --motion-ease-entrance: cubic-bezier(0, 0, 0.2, 1);
  --motion-ease-exit: cubic-bezier(0.4, 0, 1, 1);
  --motion-ease-overshoot: cubic-bezier(0.34, 1.56, 0.64, 1);
  --motion-ease-snappy: cubic-bezier(0.25, 0.1, 0.25, 1);

  /* Tier 3: ceremony (page-flip + reveal) */
  --motion-duration-reveal: 400ms;
  --motion-duration-page-curl: 620ms;
  --motion-duration-page-skim: 320ms;
  --motion-ease-reveal: cubic-bezier(0.22, 1, 0.36, 1);
  --motion-ease-page-curl: cubic-bezier(0.33, 0, 0.15, 1);
  --motion-ease-page-skim: cubic-bezier(0.4, 0, 0.2, 1);
`;
