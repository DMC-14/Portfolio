import React, { useState } from "react";

export type ImageAccordionItem = {
  id?: string | number;
  slot?: string;
  title?: string;
  subtitle?: string;
  category?: string;
  image?: string;
  description?: string;
  link?: string;
  engine?: string;
};

export type AccordionCategoryKey = "blender" | "animation" | "photography" | "graphic";

/* every prop is optional, and the
   block keeps its own default for
   each — which is how it draws on
   the wall, with none of them set */
export type ImageAccordionProps = {
  /* how much the one you point at
     takes — 0 to 100 */
  open?: number;
  /* how far the swell carries into
     the neighbours — 0 to 100 */
  reach?: number;
  /* bounce — 0 to 100 */
  bounce?: number;
  /* the air between pictures — the
     corner follows it — 0 to 20px */
  gap?: number;
  category?: AccordionCategoryKey;
  items?: ImageAccordionItem[];
  className?: string;
};

export const DEFAULT_BLENDER_ITEMS: ImageAccordionItem[] = [
  {
    id: "blender-01",
    slot: "01",
    title: "Clay Model & Geometry",
    category: "Hard Surface",
    engine: "Cycles / Eevee",
    description: "Hard surface topology and edge flow experimentation in Blender.",
  },
  {
    id: "blender-02",
    slot: "02",
    title: "Volumetric & Atmosphere",
    category: "Environment",
    engine: "Cycles Engine",
    description: "Atmospheric depth, fog, and cinematic lighting setups.",
  },
  {
    id: "blender-03",
    slot: "03",
    title: "Procedural Shaders",
    category: "Material Study",
    engine: "Shader Nodes",
    description: "Procedural textures, micro-displacement, and PBR surfaces.",
  },
  {
    id: "blender-04",
    slot: "04",
    title: "Architectural Visuals",
    category: "ArchViz",
    engine: "Blender 4.x",
    description: "Spatial proportions and architectural lighting studies.",
  },
  {
    id: "blender-05",
    slot: "05",
    title: "Character & Rigging",
    category: "Character Concept",
    engine: "Sculpt & Rig",
    description: "Organic sculpting, topology retopology, and armature poses.",
  },
];

export const DEFAULT_ANIMATION_ITEMS: ImageAccordionItem[] = [
  {
    id: "anim-01",
    slot: "01",
    title: "Keyframe Dynamics & Timing",
    category: "Motion Study",
    engine: "24 FPS // 3D",
    description: "Spacing, anticipation, squash & stretch in character animation.",
  },
  {
    id: "anim-02",
    slot: "02",
    title: "Walk Cycle & Weight",
    category: "Character Anim",
    engine: "Rigged Keyframes",
    description: "Bipedal locomotion kinematics, weight transfer, and pendulum balance.",
  },
  {
    id: "anim-03",
    slot: "03",
    title: "Cinematic Camera Tracking",
    category: "Camera Motion",
    engine: "60 FPS // Cinema",
    description: "Drone sweeping movements, depth-of-field pulls, and parallax framing.",
  },
  {
    id: "anim-04",
    slot: "04",
    title: "FX Particle Simulation",
    category: "VFX / Dynamics",
    engine: "Sim Cache",
    description: "Fluid splashes, rigid-body collision arrays, and smoke turbulence.",
  },
  {
    id: "anim-05",
    slot: "05",
    title: "Storyboard Sequence",
    category: "Narrative Beat",
    engine: "Animatic // 1080p",
    description: "Rough narrative boards, scene pacing, and shot transition keys.",
  },
];

export const DEFAULT_PHOTOGRAPHY_ITEMS: ImageAccordionItem[] = [
  {
    id: "photo-01",
    slot: "01",
    title: "Urban Geometry & Lines",
    category: "Street Framing",
    engine: "35mm // f/2.8",
    description: "Monolithic building geometry, intersecting shadows, and clean diagonals.",
  },
  {
    id: "photo-02",
    slot: "02",
    title: "Nocturnal City Glow",
    category: "Night Exposure",
    engine: "50mm // ISO 800",
    description: "Long-exposure neon reflections, wet pavement, and moody ambient tone.",
  },
  {
    id: "photo-03",
    slot: "03",
    title: "Natural Light Portrait",
    category: "Editorial Portrait",
    engine: "85mm // f/1.8",
    description: "Soft window falloff, high eye contact focus, and shallow depth.",
  },
  {
    id: "photo-04",
    slot: "04",
    title: "Macro Symmetry & Form",
    category: "Abstract Macro",
    engine: "100mm // Macro",
    description: "Botanical contours, organic textures, and microscopic focal planes.",
  },
  {
    id: "photo-05",
    slot: "05",
    title: "High-Contrast Monochrome",
    category: "B&W Film Grain",
    engine: "28mm // Contrast",
    description: "Harsh midday shadows, silhouetted human figures, and silver halide grain.",
  },
];

export const DEFAULT_GRAPHIC_ITEMS: ImageAccordionItem[] = [
  {
    id: "design-01",
    slot: "01",
    title: "Swiss Style Poster Series",
    category: "Typography Grid",
    engine: "Vector // A2 Format",
    description: "Asymmetrical grid systems, grotesque typography, and deliberate negative space.",
  },
  {
    id: "design-02",
    slot: "02",
    title: "Brand Identity & Mark",
    category: "Identity System",
    engine: "Logomark & Guide",
    description: "Geometric symbol construction, color palettes, and responsive mark variations.",
  },
  {
    id: "design-03",
    slot: "03",
    title: "Magazine Editorial Layout",
    category: "Print Layout",
    engine: "Multi-Column Grid",
    description: "Editorial pacing, pull quotes, baseline grid alignment, and caption styling.",
  },
  {
    id: "design-04",
    slot: "04",
    title: "Packaging & Label Dieline",
    category: "Physical Mockup",
    engine: "Dieline & CMYK",
    description: "Fold tolerances, foil stamp placements, and tactile matte finishes.",
  },
  {
    id: "design-05",
    slot: "05",
    title: "Experimental Album Art",
    category: "Cover Art",
    engine: "Mixed Media // 3000px",
    description: "Collage textures, distorted letterforms, and cyber-aesthetic compositions.",
  },
];

export const CATEGORIES_DATA: Record<
  AccordionCategoryKey,
  { label: string; items: ImageAccordionItem[] }
> = {
  blender: { label: "Blender 3D", items: DEFAULT_BLENDER_ITEMS },
  animation: { label: "Animation", items: DEFAULT_ANIMATION_ITEMS },
  photography: { label: "Photography", items: DEFAULT_PHOTOGRAPHY_ITEMS },
  graphic: { label: "Graphic Design", items: DEFAULT_GRAPHIC_ITEMS },
};

export const ImageAccordion: React.FC<ImageAccordionProps> = ({
  open = 50,
  reach = 35,
  bounce = 10,
  gap = 8,
  category = "blender",
  items,
  className = "",
}) => {
  const activeItems = items || CATEGORIES_DATA[category]?.items || DEFAULT_BLENDER_ITEMS;
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  // Clamp props safely
  const clampedOpen = Math.min(Math.max(open, 10), 95);
  const clampedReach = Math.min(Math.max(reach, 0), 100);
  const clampedBounce = Math.min(Math.max(bounce, 0), 100);
  const clampedGap = Math.min(Math.max(gap, 0), 20);

  // Derive cubic-bezier easing with overshoot based on bounce
  const overshoot = 1 + (clampedBounce / 100) * 1.5;
  const springEasing = `cubic-bezier(0.25, ${overshoot.toFixed(2)}, 0.45, 1)`;

  // Compute flex distribution
  const total = activeItems.length;
  const remaining = 100 - clampedOpen;

  const getFlexWidth = (idx: number): number => {
    if (activeIndex === null || total <= 1) {
      return 100 / total;
    }
    if (idx === activeIndex) {
      return clampedOpen;
    }

    let totalOtherWeight = 0;
    const weights: number[] = [];

    for (let j = 0; j < total; j++) {
      if (j === activeIndex) {
        weights.push(0);
      } else {
        const dist = Math.abs(j - activeIndex);
        const w = Math.pow(clampedReach / 100, dist - 1);
        weights.push(w);
        totalOtherWeight += w;
      }
    }

    return totalOtherWeight > 0
      ? remaining * (weights[idx] / totalOtherWeight)
      : remaining / (total - 1);
  };

  return (
    <div
      className={`w-full h-[460px] sm:h-[500px] md:h-[540px] flex overflow-hidden select-none ${className}`}
      style={{
        gap: `${clampedGap}px`,
      }}
      onMouseLeave={() => setActiveIndex(null)}
    >
      {activeItems.map((item, idx) => {
        const isActive = activeIndex === idx;
        const flexWidth = getFlexWidth(idx);
        const isNeighbor =
          activeIndex !== null && Math.abs(idx - activeIndex) === 1;

        return (
          <div
            key={item.id || idx}
            onMouseEnter={() => setActiveIndex(idx)}
            onClick={() => setActiveIndex(idx)}
            className="relative h-full overflow-hidden cursor-pointer transition-all duration-500 ease-out group"
            style={{
              flex: `0 0 ${flexWidth}%`,
              transition: `flex 520ms ${springEasing}, border-color 300ms ease, box-shadow 300ms ease`,
              borderRadius: `${clampedGap}px`,
              borderWidth: "1px",
              borderColor: isActive
                ? "rgba(249, 115, 22, 0.5)"
                : isNeighbor
                ? "rgba(255, 255, 255, 0.16)"
                : "rgba(255, 255, 255, 0.08)",
              backgroundColor: "#0A0C11",
              boxShadow: isActive
                ? "0 14px 30px -8px rgba(249, 115, 22, 0.25)"
                : "none",
            }}
          >
            {item.image ? (
              // Populated Image View
              <div className="absolute inset-0 w-full h-full">
                <img
                  src={item.image}
                  alt={item.title || `Work ${idx + 1}`}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent pointer-events-none" />
              </div>
            ) : (
              // Empty Slot / Placeholder View
              <div className="absolute inset-0 w-full h-full flex flex-col justify-between p-4 sm:p-6 bg-gradient-to-b from-[#0D1017] to-[#07080B]">
                {/* Background Tech Grid */}
                <div
                  className="absolute inset-0 opacity-15 pointer-events-none"
                  style={{
                    backgroundImage:
                      "radial-gradient(rgba(249, 115, 22, 0.25) 1px, transparent 1px)",
                    backgroundSize: "20px 20px",
                  }}
                />

                {/* Top Bar */}
                <div className="relative z-10 flex items-center justify-between">
                  <span
                    className={`font-mono text-xs font-semibold px-2 py-0.5 rounded transition-colors ${
                      isActive
                        ? "bg-orange-500/20 text-orange-400 border border-orange-500/30"
                        : "bg-white/[0.04] text-gray-500 border border-white/5"
                    }`}
                  >
                    SLOT // {item.slot || `0${idx + 1}`}
                  </span>
                  {item.engine && (
                    <span className="text-[10px] font-mono tracking-wider uppercase text-gray-500 hidden sm:inline-block">
                      {item.engine}
                    </span>
                  )}
                </div>

                {/* Collapsed State Minimal Indicator (when narrow) */}
                {!isActive && flexWidth < 20 && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10 opacity-70 group-hover:opacity-100 transition-opacity">
                    <div className="w-8 h-8 rounded-lg bg-white/[0.03] border border-white/10 flex items-center justify-center text-orange-400 mb-3">
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.5"
                          d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                        />
                      </svg>
                    </div>
                    <span
                      className="text-[11px] font-semibold tracking-widest text-gray-400 whitespace-nowrap"
                      style={{
                        writingMode: "vertical-rl",
                        transform: "rotate(180deg)",
                      }}
                    >
                      {item.category || `WORK 0${idx + 1}`}
                    </span>
                  </div>
                )}

                {/* Expanded State Content */}
                <div
                  className={`relative z-10 space-y-3 transition-opacity duration-300 ${
                    isActive ? "opacity-100" : flexWidth > 22 ? "opacity-80" : "opacity-0"
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/30 flex items-center justify-center text-orange-400">
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.75"
                        d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                      />
                    </svg>
                  </div>

                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-orange-400">
                      {item.category || "Creative Work"}
                    </span>
                    <h4 className="text-lg sm:text-xl font-bold text-white tracking-tight mt-0.5">
                      {item.title}
                    </h4>
                    {item.description && (
                      <p className="text-xs sm:text-sm text-gray-400 line-clamp-2 mt-1">
                        {item.description}
                      </p>
                    )}
                  </div>

                  {/* Empty Slot Call-To-Action Box */}
                  <div className="pt-2">
                    <div className="px-3 py-2 rounded-lg border border-dashed border-white/20 bg-white/[0.02] flex items-center gap-2 text-xs text-gray-400 hover:border-orange-500/40 hover:text-gray-300 transition-colors">
                      <span className="text-orange-400 font-bold">+</span>
                      <span>Empty Slot — Add asset to view</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default ImageAccordion;
