import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const SPRING_CONFIG = {
  type: 'spring',
  stiffness: 200,
  damping: 22,
  mass: 1.2,
};

function ExpandDetails({ item, active }) {
  const [isOpen, setIsOpen] = useState(false);
  const contentRef = useRef(null);
  const [measuredHeight, setMeasuredHeight] = useState(0);

  useEffect(() => {
    if (!active) setIsOpen(false);
  }, [active]);

  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const update = () => setMeasuredHeight(el.offsetHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isOpen, item]);

  return (
    <motion.div
      onClick={(e) => e.stopPropagation()}
      initial={{ borderRadius: 24 }}
      animate={{
        width: isOpen ? 290 : 112,
        height: measuredHeight > 0 ? measuredHeight : 'auto',
        borderRadius: isOpen ? 20 : 24,
      }}
      transition={{
        height: {
          ...SPRING_CONFIG,
          delay: isOpen ? 0.2 : 0,
        },
        width: {
          ...SPRING_CONFIG,
          delay: isOpen ? 0 : 0.25,
        },
        borderRadius: SPRING_CONFIG,
      }}
      className="max-w-full overflow-hidden bg-surface-card/90 backdrop-blur-md border border-white/10 shadow-lg self-start"
    >
      <div ref={contentRef} className="relative px-3.5 py-2">
        <motion.button
          type="button"
          layout="position"
          onClick={() => setIsOpen((prev) => !prev)}
          className="flex w-full items-center gap-1.5 text-on-surface-variant transition-colors hover:text-on-surface focus:outline-none"
        >
          <motion.div
            animate={{ rotate: isOpen ? 0 : -90 }}
            transition={{ duration: 0.2, ease: 'easeOut', delay: 0.2 }}
            className="flex items-center justify-center shrink-0"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
            </svg>
          </motion.div>

          <span className="text-sm font-semibold tracking-tight text-on-surface whitespace-nowrap">
            Details
          </span>
        </motion.button>

        <AnimatePresence initial={false} mode="popLayout">
          {isOpen && (
            <motion.div
              initial={{
                opacity: 0,
                filter: 'blur(8px)',
                y: 28,
              }}
              animate={{
                opacity: 1,
                filter: 'blur(0px)',
                y: 0,
                transition: {
                  type: 'spring',
                  duration: 0.4,
                  bounce: 0,
                  delay: 0.25,
                },
              }}
              exit={{
                opacity: 0,
                filter: 'blur(8px)',
                y: 12,
              }}
              transition={{
                type: 'spring',
                duration: 0.35,
                bounce: 0,
              }}
              className="w-[260px] max-w-full overflow-hidden"
            >
              <div className="mt-2.5 pl-1 pb-1.5 grid grid-cols-2 gap-x-3 gap-y-3">
                <div className="col-span-2">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                    Title
                  </div>
                  <div className="mt-0.5 text-sm font-bold tracking-tight text-on-surface">
                    {item.title}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                    Label
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-accent-text">
                    {item.category || '—'}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                    {item.engine ? 'Spec' : 'Slot'}
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-on-surface">
                    {item.engine || `#${item.slot}`}
                  </div>
                </div>

                {item.description && (
                  <div className="col-span-2">
                    <div className="text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                      Description
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-on-surface-variant">
                      {item.description}
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

const CATEGORIES = {
  blender: {
    label: 'Blender',
    badge: 'Blender 3D Lab',
    items: [
      { slot: '01', title: 'Clay Model & Geometry', category: 'Hard Surface', engine: 'Cycles / Eevee', description: 'Non-destructive modifier topology, bevel profiles, and edge flow.' },
      { slot: '02', title: 'Atmospheric Volumetrics', category: 'Environment', engine: 'Cycles Engine', description: 'Cinematic density fog, god rays, and volumetric light scattering.' },
      { slot: '03', title: 'Procedural Shaders', category: 'Material Study', engine: 'Shader Nodes', description: 'Micro-displacement, complex roughness maps, and procedural texturing.' },
      { slot: '04', title: 'Architectural Visuals', category: 'ArchViz', engine: 'Blender 4.x', description: 'Photorealistic daylight bounce, realistic glass dispersion, and spatial framing.' },
      { slot: '05', title: 'Character & Rigging', category: 'Character Concept', engine: 'Sculpt & Rig', description: 'Digital sculpting, clean retopology, and armature weight painting.' },
    ],
  },
  animation: {
    label: 'Animation',
    badge: 'Motion & Animation Vault',
    items: [
      { slot: '01', title: 'Keyframe Dynamics & Timing', category: 'Motion Study', engine: '24 FPS · 3D', description: 'Spacing, anticipation, squash & stretch in character animation.' },
      { slot: '02', title: 'Walk Cycle & Weight', category: 'Character Anim', engine: 'Rigged Keyframes', description: 'Bipedal locomotion kinematics, weight transfer, and pendulum balance.' },
      { slot: '03', title: 'Cinematic Camera Tracking', category: 'Camera Motion', engine: '60 FPS · Cinema', description: 'Drone sweeping movements, depth-of-field pulls, and parallax framing.' },
      { slot: '04', title: 'FX Particle Simulation', category: 'VFX / Dynamics', engine: 'Sim Cache', description: 'Fluid splashes, rigid-body collision arrays, and smoke turbulence.' },
      { slot: '05', title: 'Storyboard Sequence', category: 'Narrative Beat', engine: 'Animatic · 1080p', description: 'Rough narrative boards, scene pacing, and shot transition keys.' },
    ],
  },
  photography: {
    label: 'Photography',
    badge: 'Photography & Optics Vault',
    items: [
      { slot: '01', title: 'Urban Geometry & Lines', category: 'Street Framing', engine: '35mm · f/2.8', description: 'Monolithic building geometry, intersecting shadows, and clean diagonals.' },
      { slot: '02', title: 'Nocturnal City Glow', category: 'Night Exposure', engine: '50mm · ISO 800', description: 'Long-exposure neon reflections, wet pavement, and moody ambient tone.' },
      { slot: '03', title: 'Natural Light Portrait', category: 'Editorial Portrait', engine: '85mm · f/1.8', description: 'Soft window falloff, high eye contact focus, and shallow depth.' },
      { slot: '04', title: 'Macro Symmetry & Form', category: 'Abstract Macro', engine: '100mm · Macro', description: 'Botanical contours, organic textures, and microscopic focal planes.' },
      { slot: '05', title: 'High-Contrast Monochrome', category: 'B&W Film Grain', engine: '28mm · Contrast', description: 'Harsh midday shadows, silhouetted human figures, and silver halide grain.' },
    ],
  },
  graphic: {
    label: 'Graphic Design',
    badge: 'Graphic & Editorial Studio',
    items: [
      { slot: '01', title: 'Swiss Style Poster Series', category: 'Typography Grid', engine: 'Vector · A2', description: 'Asymmetrical grid systems, grotesque typography, and deliberate negative space.' },
      { slot: '02', title: 'Brand Identity & Mark', category: 'Identity System', engine: 'Logomark & Guide', description: 'Geometric symbol construction, color palettes, and responsive mark variations.' },
      { slot: '03', title: 'Magazine Editorial Layout', category: 'Print Layout', engine: 'Multi-Column Grid', description: 'Editorial pacing, pull quotes, baseline grid alignment, and caption styling.' },
      { slot: '04', title: 'Packaging & Label Dieline', category: 'Physical Mockup', engine: 'Dieline & CMYK', description: 'Fold tolerances, foil stamp placements, and tactile matte finishes.' },
      { slot: '05', title: 'Experimental Album Art', category: 'Cover Art', engine: 'Mixed Media · 3000px', description: 'Collage textures, distorted letterforms, and editorial compositions.' },
    ],
  },
};

export default function AdditionalWorks({ additionalWorks }) {
  const [catKey, setCatKey] = useState('blender');
  const [hoverIdx, setHoverIdx] = useState(-1);
  const base = CATEGORIES[catKey];
  const customItems = additionalWorks?.[catKey];
  const items = Array.isArray(customItems) && customItems.length > 0 ? customItems : base.items;
  const current = { ...base, items };
  const open = 50;
  const reach = 35;

  const getWeight = (idx, total) => {
    if (hoverIdx === -1 || total <= 1) return 1;
    if (idx === hoverIdx) return open;
    const factors = Array.from({ length: total }, (_, j) =>
      j === hoverIdx ? 0 : Math.pow(reach / 100, Math.abs(j - hoverIdx) - 1)
    );
    const sum = factors.reduce((a, b) => a + b, 0);
    return sum > 0 ? (100 - open) * (factors[idx] / sum) : (100 - open) / (total - 1);
  };

  return (
    <section id="additional-works" className="py-16 lg:py-20 cv-auto">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div className="flex flex-col gap-2">
          <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-surface-low">
            <span className="w-1.5 h-1.5 rounded-full bg-accent" />
            <span className="type-label-sm uppercase text-on-surface-variant">{current.badge}</span>
          </div>
          <h2 className="type-headline-lg text-on-surface">Additional Works</h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {Object.entries(CATEGORIES).map(([key, val]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setCatKey(key);
                setHoverIdx(-1);
              }}
              className={`btn-tactile px-4 py-2 rounded-full type-label-lg ${
                catKey === key
                  ? 'bg-accent text-[#0A0A0C]'
                  : 'bg-surface-low text-on-surface-variant hover:bg-surface-mid hover:text-on-surface'
              }`}
            >
              {val.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl bg-surface-card p-3 sm:p-4">
        <div
          className="w-full h-[420px] sm:h-[480px] md:h-[520px] flex gap-2.5 overflow-hidden select-none"
          onMouseLeave={() => setHoverIdx(-1)}
        >
          {current.items.map((item, idx) => {
            const w = getWeight(idx, current.items.length);
            const isExpanded = hoverIdx === idx || (hoverIdx !== -1 && w > 25);
            return (
              <div
                key={item.slot}
                onMouseEnter={() => setHoverIdx(idx)}
                onClick={() => setHoverIdx(idx)}
                style={{
                  flex: `${w} 1 0%`,
                  transition: 'flex 460ms cubic-bezier(0.25, 1.15, 0.45, 1), background-color 200ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className={`relative h-full overflow-hidden cursor-pointer rounded-lg ${
                  hoverIdx === idx ? 'bg-surface-mid' : 'bg-surface-low'
                }`}
              >
                {item.image && (
                  <>
                    {isExpanded && (
                      <img
                        src={item.image}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-30 pointer-events-none"
                      />
                    )}
                    <img
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className={`absolute inset-0 w-full h-full transition-all duration-300 ${
                        isExpanded ? 'object-contain p-2' : 'object-cover'
                      }`}
                    />
                  </>
                )}
                {item.image && (
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20 pointer-events-none" />
                )}
                <div className="absolute inset-0 p-5 sm:p-6 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`type-mono-md px-2.5 py-1 rounded-full transition-colors ${
                        hoverIdx === idx
                          ? 'bg-accent text-[#0A0A0C]'
                          : 'bg-surface-card text-on-surface-variant'
                      }`}
                    >
                      {item.slot}
                    </span>
                    <span className="type-label-sm text-on-surface-variant hidden sm:inline-block truncate">
                      {item.engine}
                    </span>
                  </div>

                  {!isExpanded ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span
                        className="type-label-sm uppercase tracking-wider text-on-surface-variant whitespace-nowrap"
                        style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                      >
                        {item.category}
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2.5">
                      <ExpandDetails item={item} active={isExpanded} />
                      <div className="flex flex-col gap-0.5">
                        <span className="type-label-sm uppercase text-accent-text">{item.category}</span>
                        <h4 className="type-title-lg text-on-surface">{item.title}</h4>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
