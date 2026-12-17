import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';

const APPLE_EASE = [0.22, 1, 0.36, 1];

// Modular PhotoGrid — ready to swap with your custom UI component code anytime!
export default function PhotoGrid({ photos = [] }) {
  const [activeIdx, setActiveIdx] = useState(null);

  useEffect(() => {
    if (activeIdx === null) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setActiveIdx(null);
      if (e.key === 'ArrowRight') setActiveIdx((i) => (i + 1) % photos.length);
      if (e.key === 'ArrowLeft') setActiveIdx((i) => (i - 1 + photos.length) % photos.length);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [activeIdx, photos.length]);

  const activePhoto = activeIdx !== null ? photos[activeIdx] : null;

  return (
    <>
      {/* True-Ratio Editorial Masonry Columns */}
      <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
        {photos.map((photo, idx) => (
          <motion.figure
            key={photo.id || photo.image_url || idx}
            initial={{ opacity: 0, y: 16, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.4, delay: Math.min(idx * 0.04, 0.3), ease: APPLE_EASE }}
            onClick={() => setActiveIdx(idx)}
            className="break-inside-avoid rounded-xl bg-surface-card overflow-hidden cursor-pointer card-tactile group"
          >
            <div className="artwork-well bg-surface-low overflow-hidden">
              <img
                src={photo.image_url}
                alt={photo.title || `Photo ${idx + 1}`}
                loading="lazy"
                decoding="async"
                className="w-full h-auto block"
              />
            </div>
            {(photo.title || photo.camera_meta || photo.category) && (
              <figcaption className="p-4 sm:p-5 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  {photo.category && (
                    <span className="type-label-sm uppercase text-accent-text block">{photo.category}</span>
                  )}
                  {photo.title && (
                    <div className="type-title-md text-on-surface truncate mt-0.5">{photo.title}</div>
                  )}
                  {photo.caption && (
                    <p className="type-body-md text-on-surface-variant line-clamp-2 mt-0.5">{photo.caption}</p>
                  )}
                </div>
                {photo.camera_meta && (
                  <span className="type-mono-md text-on-surface-variant shrink-0">{photo.camera_meta}</span>
                )}
              </figcaption>
            )}
          </motion.figure>
        ))}
      </div>

      {/* Centered Blur-Morph Lightbox */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {activePhoto && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setActiveIdx(null)}
                className="fixed inset-0 z-[115] backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
                style={{ backgroundColor: 'var(--modal-backdrop)' }}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, filter: 'blur(8px)' }}
                  animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  onClick={(e) => e.stopPropagation()}
                  className="max-w-5xl w-full rounded-xl bg-surface-card p-5 sm:p-8 shadow-2xl flex flex-col gap-5 max-h-[92vh]"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-baseline gap-3 min-w-0">
                      <h3 className="type-title-lg text-on-surface truncate">{activePhoto.title || 'Untitled'}</h3>
                      <span className="type-mono-md text-accent-text shrink-0">
                        {String(activeIdx + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveIdx(null)}
                      className="btn-tactile px-4 py-1.5 rounded-full bg-surface-low hover:bg-surface-mid text-on-surface type-label-sm uppercase"
                    >
                      Close
                    </button>
                  </div>

                  <div className="relative bg-surface-low p-3 sm:p-5 flex items-center justify-center min-h-[50vh] max-h-[70vh]">
                    {photos.length > 1 && (
                      <button
                        type="button"
                        aria-label="Previous photo"
                        onClick={() => setActiveIdx((i) => (i - 1 + photos.length) % photos.length)}
                        className="btn-tactile absolute left-3 z-10 w-10 h-10 rounded-full bg-surface-card text-on-surface hover:bg-accent hover:text-[#0A0A0C] shadow-md flex items-center justify-center"
                      >
                        &larr;
                      </button>
                    )}
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={activePhoto.image_url}
                        src={activePhoto.image_url}
                        alt={activePhoto.title || 'Photo'}
                        initial={{ opacity: 0, x: 20, filter: 'blur(6px)' }}
                        animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                        exit={{ opacity: 0, x: -20, filter: 'blur(6px)' }}
                        transition={{ duration: 0.25, ease: APPLE_EASE }}
                        className="max-h-[66vh] max-w-full object-contain"
                      />
                    </AnimatePresence>
                    {photos.length > 1 && (
                      <button
                        type="button"
                        aria-label="Next photo"
                        onClick={() => setActiveIdx((i) => (i + 1) % photos.length)}
                        className="btn-tactile absolute right-3 z-10 w-10 h-10 rounded-full bg-surface-card text-on-surface hover:bg-accent hover:text-[#0A0A0C] shadow-md flex items-center justify-center"
                      >
                        &rarr;
                      </button>
                    )}
                  </div>

                  {(activePhoto.caption || activePhoto.camera_meta) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-on-surface-variant type-body-md">
                      <span>{activePhoto.caption}</span>
                      {activePhoto.camera_meta && <span className="type-mono-md">{activePhoto.camera_meta}</span>}
                    </div>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
