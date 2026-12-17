import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const APPLE_EASE = [0.22, 1, 0.36, 1];

export default function Modals({ activeModal, onClose }) {
  const [galleryIdx, setGalleryIdx] = useState(0);

  useEffect(() => {
    setGalleryIdx(0);
    if (!activeModal) return;

    document.body.style.overflow = 'hidden';

    if (activeModal.type === 'glb' && !window.__modelViewerLoaded) {
      window.__modelViewerLoaded = true;
      const s = document.createElement('script');
      s.type = 'module';
      s.src = 'https://ajax.googleapis.com/ajax/libs/model-viewer/3.4.0/model-viewer.min.js';
      document.head.appendChild(s);
    }

    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (activeModal.type === 'gallery') {
        const len = activeModal.project.gallery.length;
        if (e.key === 'ArrowRight') setGalleryIdx((i) => (i + 1) % len);
        if (e.key === 'ArrowLeft') setGalleryIdx((i) => (i - 1 + len) % len);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [activeModal, onClose]);

  return (
    <AnimatePresence>
      {activeModal && (
        <motion.div
          key="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: APPLE_EASE }}
          className="fixed inset-0 z-[110] backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          style={{ backgroundColor: 'var(--modal-backdrop)' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          {activeModal.type === 'gallery' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.94, filter: 'blur(10px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.96, filter: 'blur(8px)' }}
              transition={{ duration: 0.34, ease: APPLE_EASE }}
              className="w-full max-w-6xl rounded-xl bg-surface-card p-5 sm:p-8 shadow-xl flex flex-col gap-5 max-h-[92vh]"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-baseline gap-3">
                  <h3 className="type-title-lg text-on-surface">{activeModal.project.title}</h3>
                  <span className="type-mono-md text-accent-text">
                    {String(galleryIdx + 1).padStart(2, '0')} /{' '}
                    {String(activeModal.project.gallery.length).padStart(2, '0')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-tactile inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-low hover:bg-surface-mid text-on-surface type-label-sm uppercase"
                >
                  <span>Close</span>
                </button>
              </div>
              <div className="relative flex-1 min-h-[55vh] max-h-[72vh] bg-surface-low p-4 sm:p-6 flex items-center justify-center">
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={() =>
                    setGalleryIdx((i) => (i - 1 + activeModal.project.gallery.length) % activeModal.project.gallery.length)
                  }
                  className="btn-tactile absolute left-4 z-10 w-11 h-11 rounded-full bg-surface-card text-on-surface hover:bg-accent hover:text-[#0A0A0C] shadow-md flex items-center justify-center"
                >
                  &larr;
                </button>
                <AnimatePresence mode="wait">
                  <motion.img
                    key={activeModal.project.gallery[galleryIdx]}
                    src={activeModal.project.gallery[galleryIdx]}
                    alt={`${activeModal.project.title} ${galleryIdx + 1}`}
                    initial={{ opacity: 0, x: 24, filter: 'blur(6px)' }}
                    animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, x: -24, filter: 'blur(6px)' }}
                    transition={{ duration: 0.28, ease: APPLE_EASE }}
                    className="max-w-full max-h-full object-contain rounded-none shadow-md"
                  />
                </AnimatePresence>
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={() => setGalleryIdx((i) => (i + 1) % activeModal.project.gallery.length)}
                  className="btn-tactile absolute right-4 z-10 w-11 h-11 rounded-full bg-surface-card text-on-surface hover:bg-accent hover:text-[#0A0A0C] shadow-md flex items-center justify-center"
                >
                  &rarr;
                </button>
              </div>
            </motion.div>
          )}

          {activeModal.type === 'video' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.94, filter: 'blur(10px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.96, filter: 'blur(8px)' }}
              transition={{ duration: 0.34, ease: APPLE_EASE }}
              className="w-full max-w-5xl rounded-xl bg-surface-card p-5 sm:p-8 shadow-xl flex flex-col gap-5 max-h-[92vh]"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <h3 className="type-title-lg text-on-surface">{activeModal.project.title}</h3>
                  {activeModal.project.credits && (
                    <p className="type-body-md text-on-surface-variant">{activeModal.project.credits}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-tactile shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-low hover:bg-surface-mid text-on-surface type-label-sm uppercase"
                >
                  <span>Close</span>
                </button>
              </div>
              <div className="w-full bg-[#0A0A0C] p-2 sm:p-3 flex items-center justify-center overflow-hidden">
                <video
                  src={activeModal.project.video}
                  controls
                  autoPlay
                  className="max-w-full max-h-[68vh] outline-none rounded-none"
                />
              </div>
            </motion.div>
          )}

          {activeModal.type === 'glb' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.94, filter: 'blur(10px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.96, filter: 'blur(8px)' }}
              transition={{ duration: 0.34, ease: APPLE_EASE }}
              className="w-full max-w-5xl h-[85vh] rounded-xl bg-surface-card p-5 sm:p-8 shadow-xl flex flex-col gap-4"
            >
              <div className="flex items-center justify-between gap-4">
                <h3 className="type-title-lg text-on-surface">{activeModal.project.title}</h3>
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-tactile inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-low hover:bg-surface-mid text-on-surface type-label-sm uppercase"
                >
                  <span>Close</span>
                </button>
              </div>
              <div className="flex-1 bg-surface-low relative overflow-hidden">
                <model-viewer
                  src={activeModal.project.glb}
                  alt={activeModal.project.title}
                  auto-rotate
                  camera-controls
                  shadow-intensity="1"
                  exposure="1"
                  class="w-full h-full outline-none"
                />
              </div>
              <p className="type-label-sm uppercase text-on-surface-variant text-center">
                Use mouse or touch to rotate and zoom
              </p>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
