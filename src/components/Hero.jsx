import { motion } from 'framer-motion';

const HERO_PHOTOS = [
  { src: 'images/optimized/The_Gallery_cover.jpg', alt: 'Editorial Photography 01' },
  { src: 'images/optimized/pf.jpg', alt: 'Daniel Cabanas Portrait' },
  { src: 'images/optimized/VS_cover.jpg', alt: 'Virtual Campus 3D' },
  { src: 'images/optimized/MURTO_poster.jpg', alt: 'Murto Animation' },
];

const APPLE_EASE = [0.22, 1, 0.36, 1];

function BlurText({ text, className = '' }) {
  const words = String(text || '').split(' ');
  return (
    <h1 className={className} aria-label={text}>
      {words.map((word, i) => (
        <motion.span
          key={`${word}-${i}`}
          initial={{ opacity: 0, y: 14, filter: 'blur(10px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.55, delay: 0.06 + i * 0.045, ease: APPLE_EASE }}
          className="inline-block mr-[0.26em] last:mr-0"
        >
          {word}
        </motion.span>
      ))}
    </h1>
  );
}

export default function Hero({ profile, projects, heroPhotos, heroCutout }) {
  const photos = heroPhotos?.length === 4 ? heroPhotos : HERO_PHOTOS.map((p) => p.src);
  const cutoutSrc = heroCutout || '';

  return (
    <section id="hero" className="relative min-h-0 lg:min-h-[calc(100vh-5rem)] flex items-center pt-6 sm:pt-8 lg:pt-4 pb-12 lg:pb-0 overflow-hidden">
      {/* Foreground Self-Portrait Cutout anchored flush to the bottom of the Hero screen */}
      {cutoutSrc && (
        <motion.img
          key={cutoutSrc}
          src={cutoutSrc}
          alt={profile.name}
          decoding="async"
          initial={{ opacity: 0, y: 28, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.7, delay: 0.2, ease: APPLE_EASE }}
          className="hidden lg:block pointer-events-none select-none absolute left-[43%] xl:left-[45%] bottom-0 z-20 h-[82vh] max-h-[760px] w-auto max-w-none object-contain object-bottom drop-shadow-[0_24px_48px_rgba(0,0,0,0.35)]"
        />
      )}

      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Column (6 cols) */}
        <div className="lg:col-span-6 flex flex-col gap-6">
          <motion.div
            initial={{ opacity: 0, y: 10, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.45, ease: APPLE_EASE }}
            className="inline-flex items-center gap-2.5 self-start px-3.5 py-1.5 rounded-full bg-surface-low"
          >
            <span className="w-2 h-2 rounded-full bg-accent" />
            <span className="type-label-sm uppercase text-on-surface-variant">{profile.status}</span>
          </motion.div>

          <BlurText text={profile.headline} className="type-display-lg text-on-surface" />

          <motion.p
            initial={{ opacity: 0, y: 12, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.55, delay: 0.35, ease: APPLE_EASE }}
            className="type-body-lg text-on-surface-variant max-w-prose"
          >
            {profile.heroBio}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.5, delay: 0.45, ease: APPLE_EASE }}
            className="flex flex-wrap items-center gap-3 pt-2"
          >
            <a
              href="#work"
              className="inline-flex items-center gap-2.5 px-5 sm:px-6 py-3 sm:py-3.5 rounded-full bg-accent text-[#0A0A0C] type-label-lg btn-tactile"
            >
              <span>Explore Selected Work</span>
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M12 5v14" />
                <path d="m19 12-7 7-7-7" />
              </svg>
            </a>
            <a
              href="#about"
              className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 rounded-full bg-action-inverse text-on-action-inverse type-label-lg btn-tactile"
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <circle cx="12" cy="8" r="4" />
                <path d="M20 21a8 8 0 0 0-16 0" />
              </svg>
              <span>About Me</span>
            </a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.5, delay: 0.55, ease: APPLE_EASE }}
            className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-4 max-w-lg"
          >
            <div className="rounded-lg bg-surface-card p-3 sm:p-4">
              <div className="type-title-lg text-on-surface tabular-nums">
                {String(projects.length).padStart(2, '0')}
              </div>
              <div className="type-label-sm text-on-surface-variant mt-0.5">Featured Works</div>
            </div>
            <div className="rounded-lg bg-surface-card p-3 sm:p-4">
              <div className="type-title-lg text-on-surface tabular-nums">04</div>
              <div className="type-label-sm text-on-surface-variant mt-0.5">Disciplines</div>
            </div>
            <div className="rounded-lg bg-surface-card p-3 sm:p-4">
              <div className="type-title-lg text-on-surface tabular-nums">2026</div>
              <div className="type-label-sm text-on-surface-variant mt-0.5">Portfolio Ed.</div>
            </div>
          </motion.div>
        </div>

        {/* Right Column (6 cols): Exact Staggered 2-Row Collage */}
        <motion.div
          initial={{ opacity: 0, y: 18, filter: 'blur(10px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.65, delay: 0.15, ease: APPLE_EASE }}
          className="lg:col-span-6 relative flex flex-col gap-3 w-full"
        >
          {/* Top Pair: shifted right, bottom-aligned */}
          <div className="grid grid-cols-12 gap-2.5 sm:gap-3 w-[88%] sm:w-[76%] lg:w-[70%] self-end items-end">
            <div className="col-span-6 overflow-hidden bg-surface-low">
              <img
                src={photos[0]}
                alt={HERO_PHOTOS[0].alt}
                decoding="async"
                fetchPriority="high"
                className="w-full h-auto block rounded-none hover:scale-[1.03] transition-transform duration-500 ease-editorial"
              />
            </div>
            <div className="col-span-6 overflow-hidden bg-surface-low">
              <img
                src={photos[1]}
                alt={HERO_PHOTOS[1].alt}
                decoding="async"
                fetchPriority="high"
                className="w-full h-auto block rounded-none hover:scale-[1.03] transition-transform duration-500 ease-editorial"
              />
            </div>
          </div>

          {/* Bottom Pair: shifted left, top-aligned */}
          <div className="grid grid-cols-12 gap-2.5 sm:gap-3 w-[92%] sm:w-[82%] lg:w-[78%] self-start items-start">
            <div className="col-span-7 overflow-hidden bg-surface-low">
              <img
                src={photos[2]}
                alt={HERO_PHOTOS[2].alt}
                decoding="async"
                className="w-full h-auto block rounded-none hover:scale-[1.03] transition-transform duration-500 ease-editorial"
              />
            </div>
            <div className="col-span-5 overflow-hidden bg-surface-low">
              <img
                src={photos[3]}
                alt={HERO_PHOTOS[3].alt}
                decoding="async"
                className="w-full h-auto block rounded-none hover:scale-[1.03] transition-transform duration-500 ease-editorial"
              />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Subtle Blur Gradient Divider at Bottom Edge of Hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 z-30"
        style={{
          background: 'linear-gradient(to top, var(--surface) 18%, color-mix(in srgb, var(--surface) 65%, transparent) 52%, transparent 100%)',
          backdropFilter: 'blur(3px)',
          WebkitBackdropFilter: 'blur(3px)',
          maskImage: 'linear-gradient(to top, black 45%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to top, black 45%, transparent 100%)',
        }}
      />
    </section>
  );
}
