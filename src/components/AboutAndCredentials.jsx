import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';

export default function AboutAndCredentials({
  profile,
  experience,
  education,
  certifications,
  achievements,
}) {
  const [previewImg, setPreviewImg] = useState(null);
  const [expandedExp, setExpandedExp] = useState(null);
  const [expSlide, setExpSlide] = useState(0);
  const [credTab, setCredTab] = useState('experience');

  const credTabs = [
    { key: 'experience', label: 'Experience & Achievements', count: experience.length + achievements.length },
    { key: 'education', label: 'Education', count: education.length },
    { key: 'certifications', label: 'Certifications', count: certifications.length },
  ];

  useEffect(() => {
    setExpSlide(0);
    if (!expandedExp) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setExpandedExp(null);
      const imgs = expandedExp.images || [];
      if (imgs.length > 1) {
        if (e.key === 'ArrowRight') setExpSlide((s) => (s + 1) % imgs.length);
        if (e.key === 'ArrowLeft') setExpSlide((s) => (s - 1 + imgs.length) % imgs.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [expandedExp]);
  return (
    <>
      {/* About Me */}
      <section id="about" className="py-16 lg:py-20 cv-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-5">
            <div className="rounded-xl bg-surface-card overflow-hidden aspect-[3/4]">
              <img
                src={profile.portrait}
                alt={`${profile.name} Portrait`}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover grayscale hover:grayscale-0 transition-[filter] duration-500"
              />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <span className="type-label-sm uppercase text-accent-text">Background</span>
              <h2 className="type-headline-lg text-on-surface">About Me</h2>
            </div>

            <div className="flex flex-col gap-4 max-w-prose">
              <p className="type-body-lg text-on-surface">{profile.about1}</p>
              <p className="type-body-lg text-on-surface-variant">{profile.about2}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              <div className="rounded-lg bg-surface-card p-6 flex flex-col gap-4">
                <h3 className="type-label-sm uppercase text-accent-text">Capabilities</h3>
                <ul className="flex flex-col gap-2.5 type-body-md text-on-surface font-medium">
                  {(profile.capabilities || []).map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg bg-surface-card p-6 flex flex-col gap-4">
                <h3 className="type-label-sm uppercase text-on-surface-variant">Tools</h3>
                <ul className="flex flex-col gap-2.5 type-body-md text-on-surface font-medium">
                  {(profile.tools || []).map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-on-surface" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Experience, Education, Certifications & Achievements (Focused Tabbed Layout) */}
      <section id="credentials" className="py-16 lg:py-24 cv-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="flex flex-col gap-2">
            <span className="type-label-sm uppercase text-accent-text">Background &amp; Recognition</span>
            <h2 className="type-headline-lg text-on-surface">Experience &amp; Credentials</h2>
          </div>

          {/* Morphing Pill Tab Switcher */}
          <div
            className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex gap-1.5 p-1.5 rounded-2xl sm:rounded-full bg-surface-low self-start lg:self-auto"
            role="tablist"
          >
            {credTabs.map((t) => {
              const active = credTab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCredTab(t.key)}
                  className={`relative px-3.5 sm:px-4 py-2.5 sm:py-2 rounded-xl sm:rounded-full type-label-lg inline-flex items-center justify-center gap-2 transition-colors duration-200 ${
                    t.key === 'experience' ? 'col-span-2 sm:col-span-1' : ''
                  } ${
                    active ? 'text-[#0A0A0C]' : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="credentials-tab-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-xl sm:rounded-full bg-accent"
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                  <span className={`relative z-10 type-mono-md ${active ? 'text-[#0A0A0C]/75' : 'text-on-surface-variant'}`}>
                    {String(t.count).padStart(2, '0')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {credTab === 'experience' && (
            <motion.div
              key="tab-experience"
              initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(6px)' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start"
            >
              {experience.map((item, i) => (
                <motion.div
                  key={i}
                  layoutId={`exp-card-${i}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => setExpandedExp({ ...item, _idx: i })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setExpandedExp({ ...item, _idx: i });
                    }
                  }}
                  className="rounded-xl bg-surface-card p-6 sm:p-7 flex flex-col justify-between gap-4 cursor-pointer card-tactile group"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="type-mono-md text-accent-text">{item.period}</span>
                      <span className="type-label-sm text-on-surface-variant group-hover:text-on-surface transition-colors">
                        {item.images?.length ? `${item.images.length} Photos →` : 'Details →'}
                      </span>
                    </div>
                    <h4 className="type-title-lg text-on-surface">{item.role}</h4>
                    <span className="type-label-sm text-on-surface-variant">{item.org}</span>
                    <p className="type-body-md text-on-surface-variant mt-1 line-clamp-3">{item.summary}</p>
                  </div>
                  {item.images?.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {item.images.slice(0, 4).map((imgSrc, imgIdx) => (
                        <div key={imgIdx} className="w-16 h-12 rounded-DEFAULT overflow-hidden bg-surface-low shrink-0">
                          <img
                            src={imgSrc}
                            alt={`${item.role} preview ${imgIdx + 1}`}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              ))}
              {achievements.map((item, i) => (
                <div key={`ach-${i}`} className="rounded-xl bg-surface-card overflow-hidden flex flex-col justify-between card-tactile">
                  {item.image && (
                    <button
                      type="button"
                      onClick={() => setPreviewImg({ src: item.image, title: item.title })}
                      className="w-full bg-surface-low overflow-hidden text-left group"
                    >
                      <img
                        src={item.image}
                        alt={item.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-auto block group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    </button>
                  )}
                  <div className="p-6 sm:p-7 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-3">
                      <span className="type-mono-md text-accent-text">{item.year}</span>
                      <span className="type-label-sm uppercase text-on-surface-variant">{item.context}</span>
                    </div>
                    <h4 className="type-title-lg text-on-surface">{item.title}</h4>
                    <p className="type-body-md text-on-surface-variant mt-1">{item.summary}</p>
                  </div>
                </div>
              ))}
            </motion.div>
          )}

          {credTab === 'education' && (
            <motion.div
              key="tab-education"
              initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(6px)' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start"
            >
              {education.map((item, i) => (
                <div key={i} className="rounded-xl bg-surface-card p-6 sm:p-8 flex flex-col gap-2">
                  <span className="type-mono-md text-accent-text">{item.period}</span>
                  <h4 className="type-title-lg text-on-surface">{item.degree}</h4>
                  <span className="type-label-sm text-on-surface-variant">{item.school}</span>
                  <p className="type-body-md text-on-surface-variant mt-2 max-w-prose">{item.summary}</p>
                </div>
              ))}
            </motion.div>
          )}

          {credTab === 'certifications' && (
            <motion.div
              key="tab-certifications"
              initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(6px)' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start"
            >
              {certifications.map((item, i) => (
                <div key={i} className="rounded-xl bg-surface-card overflow-hidden flex flex-col justify-between card-tactile">
                  {item.image && (
                    <button
                      type="button"
                      onClick={() => setPreviewImg({ src: item.image, title: item.title })}
                      className="w-full bg-surface-low overflow-hidden text-left group"
                    >
                      <img
                        src={item.image}
                        alt={item.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-auto block group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    </button>
                  )}
                  <div className="p-6 flex items-start justify-between gap-4">
                    <div className="flex flex-col gap-1">
                      <h4 className="type-title-md text-on-surface">{item.title}</h4>
                      <span className="type-body-md text-on-surface-variant">{item.issuer}</span>
                    </div>
                    <span className="type-mono-md text-accent-text shrink-0 px-3 py-1 rounded-full bg-surface-low">
                      {item.year}
                    </span>
                  </div>
                </div>
              ))}
            </motion.div>
          )}

        </AnimatePresence>
      </section>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {expandedExp && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setExpandedExp(null)}
                className="fixed inset-0 z-[115] backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
                style={{ backgroundColor: 'var(--modal-backdrop)' }}
              >
                <motion.div
                  layoutId={expandedExp._idx !== undefined ? `exp-card-${expandedExp._idx}` : undefined}
                  transition={{ type: 'spring', stiffness: 280, damping: 30 }}
                  onClick={(e) => e.stopPropagation()}
                  className="max-w-4xl w-full max-h-[90vh] overflow-y-auto rounded-xl bg-surface-card p-6 sm:p-8 shadow-2xl flex flex-col gap-6"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="type-mono-md text-accent-text">{expandedExp.period}</span>
                      <h3 className="type-headline-md text-on-surface mt-1">{expandedExp.role}</h3>
                      <p className="type-label-sm text-on-surface-variant mt-0.5">{expandedExp.org}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpandedExp(null)}
                      className="btn-tactile px-4 py-1.5 rounded-full bg-surface-low hover:bg-surface-mid text-on-surface type-label-sm uppercase"
                    >
                      Close
                    </button>
                  </div>

                  {expandedExp.images?.length > 0 && (
                    <div className="flex flex-col gap-3">
                      <div className="relative bg-surface-low rounded-lg overflow-hidden flex items-center justify-center min-h-[260px] max-h-[60vh]">
                        <AnimatePresence mode="wait">
                          <motion.img
                            key={expandedExp.images[expSlide]}
                            src={expandedExp.images[expSlide]}
                            alt={`${expandedExp.role} ${expSlide + 1}`}
                            initial={{ opacity: 0, x: 24, filter: 'blur(6px)' }}
                            animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                            exit={{ opacity: 0, x: -24, filter: 'blur(6px)' }}
                            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                            className="max-h-[60vh] w-auto object-contain"
                          />
                        </AnimatePresence>
                        {expandedExp.images.length > 1 && (
                          <>
                            <button
                              type="button"
                              aria-label="Previous slide"
                              onClick={() =>
                                setExpSlide((s) => (s - 1 + expandedExp.images.length) % expandedExp.images.length)
                              }
                              className="btn-tactile absolute left-3 w-10 h-10 rounded-full bg-surface-card text-on-surface hover:bg-accent hover:text-[#0A0A0C] shadow-md flex items-center justify-center"
                            >
                              &larr;
                            </button>
                            <button
                              type="button"
                              aria-label="Next slide"
                              onClick={() => setExpSlide((s) => (s + 1) % expandedExp.images.length)}
                              className="btn-tactile absolute right-3 w-10 h-10 rounded-full bg-surface-card text-on-surface hover:bg-accent hover:text-[#0A0A0C] shadow-md flex items-center justify-center"
                            >
                              &rarr;
                            </button>
                          </>
                        )}
                      </div>
                      {expandedExp.images.length > 1 && (
                        <div className="flex items-center justify-center gap-2">
                          {expandedExp.images.map((_, idx) => (
                            <button
                              key={idx}
                              type="button"
                              aria-label={`Slide ${idx + 1}`}
                              onClick={() => setExpSlide(idx)}
                              className={`h-2 rounded-full transition-all ${
                                expSlide === idx ? 'w-6 bg-accent' : 'w-2 bg-surface-mid'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <p className="type-body-lg text-on-surface-variant leading-relaxed">{expandedExp.summary}</p>
                </motion.div>
              </motion.div>
            )}

            {previewImg && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setPreviewImg(null)}
                className="fixed inset-0 z-[115] backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
                style={{ backgroundColor: 'var(--modal-backdrop)' }}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, filter: 'blur(8px)' }}
                  animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  onClick={(e) => e.stopPropagation()}
                  className="max-w-4xl w-full rounded-xl bg-surface-card p-5 sm:p-6 shadow-2xl flex flex-col gap-4"
                >
                  <div className="flex items-center justify-between gap-4">
                    <h4 className="type-title-md text-on-surface">{previewImg.title}</h4>
                    <button
                      type="button"
                      onClick={() => setPreviewImg(null)}
                      className="btn-tactile px-4 py-1.5 rounded-full bg-surface-low hover:bg-surface-mid text-on-surface type-label-sm uppercase"
                    >
                      Close
                    </button>
                  </div>
                  <div className="bg-surface-low p-3 flex items-center justify-center">
                    <img src={previewImg.src} alt={previewImg.title} className="max-h-[75vh] w-auto object-contain" />
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
