import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'blender', label: 'Blender' },
  { key: 'animation', label: 'Animation' },
  { key: 'photography', label: 'Photography' },
  { key: 'graphic', label: 'Graphic Design' },
];

const APPLE_EASE = [0.22, 1, 0.36, 1];

function getProjectCta(project) {
  if (project?.glb) return 'View 3D Model';
  if (project?.gallery?.length) return 'View Gallery';
  if (project?.video) return 'Watch Video';
  if (project?.link) return 'Open Project';
  return null;
}

export default function SelectedWork({ projects, onOpenProject }) {
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState(null);
  const filtered = filter === 'all' ? projects : projects.filter((p) => p.category === filter);

  const countStr = String(filtered.length).padStart(2, '0');
  const totalStr = String(projects.length).padStart(2, '0');

  useEffect(() => {
    if (!expanded) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setExpanded(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [expanded]);

  return (
    <section id="work" className="py-16 lg:py-20 cv-auto">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div className="flex flex-col gap-2">
          <span className="type-label-sm uppercase text-accent-text">Selected Index</span>
          <div className="flex items-baseline gap-4">
            <h2 className="type-headline-lg text-on-surface">Selected Work</h2>
            <span className="type-mono-md text-on-surface-variant">
              {countStr} / {totalStr}
            </span>
          </div>
        </div>

        {/* Morphing Filter Pills with layoutId */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter projects">
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={`relative px-4 py-2 rounded-full type-label-lg transition-colors duration-200 ${
                  active ? 'text-[#0A0A0C]' : 'bg-surface-low text-on-surface-variant hover:bg-surface-mid hover:text-on-surface'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="work-filter-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-accent"
                  />
                )}
                <span className="relative z-10">{f.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* True Natural Aspect Ratio Project Grid (Zero Cropping) */}
      <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6 items-start">
        <AnimatePresence mode="popLayout">
          {filtered.map((project, idx) => (
            <motion.article
              key={project.id}
              layout
              layoutId={`project-card-${project.id}`}
              initial={{ opacity: 0, y: 18, scale: 0.96, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.94, filter: 'blur(8px)' }}
              transition={{ duration: 0.42, delay: idx * 0.04, ease: APPLE_EASE }}
              tabIndex={0}
              role="button"
              aria-label={`Expand ${project.title}`}
              onClick={() => setExpanded(project)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setExpanded(project);
                }
              }}
              className="rounded-xl bg-surface-card overflow-hidden flex flex-col justify-between card-tactile cursor-pointer group"
            >
              <motion.div layoutId={`project-img-${project.id}`} className="artwork-well w-full bg-surface-low overflow-hidden">
                <img
                  src={project.image}
                  alt={project.title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-auto block"
                />
              </motion.div>
              <div className="flex flex-col gap-2 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="type-mono-md text-accent-text">
                    {project.index} · {project.categoryLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 type-label-sm text-on-surface-variant group-hover:text-on-surface transition-colors">
                    <span>Details</span>
                    <svg className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                      <path d="M7 17 17 7" />
                      <path d="M7 7h10v10" />
                    </svg>
                  </span>
                </div>
                <h3 className="type-headline-md text-on-surface">{project.title}</h3>
                <p className="type-body-md text-on-surface-variant">{project.description}</p>
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
      </motion.div>

      {/* Morphing Expanded Project Card Modal (Portaled to document.body for true viewport centering) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {expanded && (
              <motion.div
                key="expanded-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24, ease: APPLE_EASE }}
                onClick={(e) => {
                  if (e.target === e.currentTarget) setExpanded(null);
                }}
                className="fixed inset-0 z-[105] backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
                style={{ backgroundColor: 'var(--modal-backdrop)' }}
              >
                <motion.div
                  layoutId={`project-card-${expanded.id}`}
                  transition={{ type: 'spring', stiffness: 280, damping: 30 }}
                  className="w-full max-w-5xl max-h-[90vh] overflow-y-auto rounded-xl bg-surface-card shadow-2xl grid grid-cols-1 md:grid-cols-12 items-stretch"
                >
                  {/* Left: Full Uncropped Poster / Cover */}
                  <motion.div
                    layoutId={`project-img-${expanded.id}`}
                    className="md:col-span-5 bg-surface-low flex items-center justify-center overflow-hidden"
                  >
                    <img
                      src={expanded.image}
                      alt={expanded.title}
                      className="w-full h-auto max-h-[82vh] object-contain block"
                    />
                  </motion.div>

                  {/* Right: Editorial Details & Actions */}
                  <motion.div
                    initial={{ opacity: 0, filter: 'blur(8px)', y: 10 }}
                    animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
                    exit={{ opacity: 0, filter: 'blur(6px)' }}
                    transition={{ duration: 0.35, delay: 0.08, ease: APPLE_EASE }}
                    className="md:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-6"
                  >
                    <div className="flex flex-col gap-5">
                      <div className="flex items-center justify-between gap-4">
                        <span className="type-mono-md text-accent-text uppercase">
                          {expanded.index} · {expanded.categoryLabel}
                          {expanded.year ? ` · ${expanded.year}` : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => setExpanded(null)}
                          className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface-low hover:bg-surface-mid text-on-surface type-label-sm uppercase"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                            <path d="M18 6 6 18M6 6l12 12" />
                          </svg>
                          <span>Close</span>
                        </button>
                      </div>

                      <div>
                        <h3 className="type-display-lg text-on-surface">{expanded.title}</h3>
                        {expanded.credits && (
                          <p className="type-label-sm uppercase tracking-wider text-on-surface-variant mt-2">
                            {expanded.credits}
                          </p>
                        )}
                      </div>

                      <p className="type-body-lg text-on-surface-variant leading-relaxed whitespace-pre-line max-w-prose">
                        {expanded.details || expanded.description}
                      </p>

                      {expanded.tags?.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {expanded.tags.map((tag) => (
                            <span
                              key={tag}
                              className="px-3.5 py-1.5 rounded-full bg-surface-low type-label-sm text-on-surface-variant"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Action CTAs */}
                    <div className="flex flex-wrap items-center gap-3 pt-4">
                      {getProjectCta(expanded) && (
                        <button
                          type="button"
                          onClick={() => {
                            const proj = expanded;
                            setExpanded(null);
                            onOpenProject(proj);
                          }}
                          className="btn-tactile inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-accent text-[#0A0A0C] type-label-lg"
                        >
                          <span>{getProjectCta(expanded)}</span>
                          <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                            <path d="M7 17 17 7" />
                            <path d="M7 7h10v10" />
                          </svg>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setExpanded(null)}
                        className="btn-tactile inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-surface-low hover:bg-surface-mid text-on-surface type-label-lg"
                      >
                        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                          <path d="m12 19-7-7 7-7" />
                          <path d="M19 12H5" />
                        </svg>
                        <span>Back to Work</span>
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
}
