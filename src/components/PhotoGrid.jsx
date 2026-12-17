import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const EASE = [0.23, 1, 0.32, 1];
const OPEN = { type: 'spring', duration: 0.5, bounce: 0.12 };
const CLOSE = { type: 'spring', duration: 0.42, bounce: 0.08 };
const SETTLE = { type: 'spring', duration: 0.35, bounce: 0.2 };
const MARGIN = 48;
const MARGIN_SMALL = 12;
const CAPTION_ROOM = 56;
const OPEN_RADIUS = 10;
const DISMISS_DISTANCE = 110;
const DISMISS_SPEED = 0.55;
const SWIPE_SPEED = 0.45;
const AXIS_LOCK = 6;

function fitRect(image) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = vw < 640 ? MARGIN_SMALL : MARGIN;
  const maxW = vw - margin * 2;
  const maxH = vh - margin * 2 - CAPTION_ROOM;
  const w = image.width || 1600;
  const h = image.height || 1200;
  const s = Math.min(maxW / w, maxH / h);
  const width = w * s;
  const height = h * s;
  return {
    left: (vw - width) / 2,
    top: (vh - CAPTION_ROOM - height) / 2,
    width,
    height,
  };
}

const openClip = () => `inset(0px 0px 0px 0px round ${OPEN_RADIUS}px)`;

function thumbFrame(open, thumb, image, radius) {
  const w = image.width || 1600;
  const h = image.height || 1200;
  const imageRatio = w / h;
  const thumbRatio = thumb.width / thumb.height;
  const coverWidth = imageRatio > thumbRatio ? thumb.height * imageRatio : thumb.width;
  const scale = coverWidth / open.width;
  const insetX = (open.width - thumb.width / scale) / 2;
  const insetY = (open.height - thumb.height / scale) / 2;
  return {
    x: thumb.left + thumb.width / 2 - (open.left + open.width / 2),
    y: thumb.top + thumb.height / 2 - (open.top + open.height / 2),
    scale,
    clip: `inset(${insetY}px ${insetX}px ${insetY}px ${insetX}px round ${radius / scale}px)`,
  };
}

function isVisible(rect) {
  return rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
}

function IconButton({ label, onClick, className = '', children, buttonRef, unavailable }) {
  return (
    <button
      aria-disabled={unavailable || undefined}
      aria-label={label}
      className={`flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition-[background-color,opacity] duration-150 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white/70 aria-disabled:cursor-default aria-disabled:opacity-30 ${className}`}
      onClick={onClick}
      ref={buttonRef}
      type="button"
    >
      {children}
    </button>
  );
}

function Chevron({ flip }) {
  return (
    <svg aria-hidden="true" className={`size-4 ${flip ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 16 16">
      <path d="m6 3.5 4.5 4.5L6 12.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}

function Viewer({ images, index, rect, x, y, scale, clip, alpha, fade, settled, onClose, onStep }) {
  const closeRef = useRef(null);
  const dialogRef = useRef(null);
  const drag = useRef(null);
  const backdrop = useTransform(fade, (v) => v * 0.92);
  const image = images[index];
  const hasPrev = index > 0;
  const hasNext = index < images.length - 1;

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, []);

  const handlePointerDown = (event) => {
    if (!settled || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      axis: null,
      samples: [{ x: event.clientX, y: event.clientY, t: event.timeStamp }],
    };
  };

  const handlePointerMove = (event) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    const dx = event.clientX - d.startX;
    const dy = event.clientY - d.startY;
    if (!d.axis) {
      if (Math.hypot(dx, dy) < AXIS_LOCK) return;
      d.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    }
    d.samples.push({ x: event.clientX, y: event.clientY, t: event.timeStamp });
    if (d.samples.length > 5) d.samples.shift();
    if (d.axis === 'y') {
      const pull = Math.min(Math.abs(dy) / window.innerHeight, 1);
      x.set(dx);
      y.set(dy);
      scale.set(1 - pull * 0.45);
      fade.set(1 - Math.min(Math.abs(dy) / 360, 1) * 0.85);
    } else {
      const blocked = (dx > 0 && !hasPrev) || (dx < 0 && !hasNext);
      x.set(blocked ? dx * 0.25 : dx);
    }
  };

  const handlePointerUp = (event) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    drag.current = null;
    const first = d.samples[0];
    const last = d.samples[d.samples.length - 1] ?? first;
    const dt = Math.max(1, last.t - first.t);
    const velocity = { x: (last.x - first.x) / dt, y: (last.y - first.y) / dt };
    if (d.axis === 'y') {
      const dy = event.clientY - d.startY;
      if (Math.abs(dy) > DISMISS_DISTANCE || Math.abs(velocity.y) > DISMISS_SPEED) {
        onClose(velocity);
        return;
      }
      animate(x, 0, SETTLE);
      animate(y, 0, SETTLE);
      animate(scale, 1, SETTLE);
      animate(fade, 1, { duration: 0.2, ease: EASE });
    } else if (d.axis === 'x') {
      const dx = event.clientX - d.startX;
      const far = Math.abs(dx) > rect.width * 0.22 || Math.abs(velocity.x) > SWIPE_SPEED;
      if (far && dx < 0 && hasNext) onStep(1);
      else if (far && dx > 0 && hasPrev) onStep(-1);
      else animate(x, 0, SETTLE);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    } else if (event.key === 'ArrowRight' && hasNext) {
      onStep(1);
    } else if (event.key === 'ArrowLeft' && hasPrev) {
      onStep(-1);
    }
  };

  return (
    <div
      aria-label={image.caption || image.alt}
      aria-modal="true"
      className="fixed inset-0 z-[120]"
      onKeyDown={handleKeyDown}
      ref={dialogRef}
      role="dialog"
    >
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 bg-zinc-950"
        onClick={() => onClose()}
        style={{ opacity: backdrop }}
      />

      <motion.div
        className="absolute cursor-grab touch-none select-none overflow-hidden active:cursor-grabbing"
        onLostPointerCapture={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        style={{
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
          x,
          y,
          scale,
          clipPath: clip,
          opacity: alpha,
          willChange: 'transform, clip-path',
        }}
      >
        <img
          alt={image.alt}
          className="pointer-events-none h-full w-full object-cover"
          draggable={false}
          src={image.src}
        />
      </motion.div>

      <motion.div className="pointer-events-none absolute inset-0" style={{ opacity: fade }}>
        <div className="pointer-events-auto absolute top-3 right-3 flex items-center gap-3 sm:top-4 sm:right-4">
          <span className="text-sm text-white/60 tabular-nums">
            {index + 1} / {images.length}
          </span>
          <IconButton buttonRef={closeRef} label="Close" onClick={() => onClose()}>
            <svg aria-hidden="true" className="size-4" fill="none" viewBox="0 0 16 16">
              <path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
            </svg>
          </IconButton>
        </div>
        <IconButton
          className="pointer-events-auto absolute top-1/2 left-4 hidden -translate-y-1/2 sm:flex"
          label="Previous photo"
          onClick={() => hasPrev && onStep(-1)}
          unavailable={!hasPrev}
        >
          <Chevron flip />
        </IconButton>
        <IconButton
          className="pointer-events-auto absolute top-1/2 right-4 hidden -translate-y-1/2 sm:flex"
          label="Next photo"
          onClick={() => hasNext && onStep(1)}
          unavailable={!hasNext}
        >
          <Chevron />
        </IconButton>
        {(image.caption || image.camera_meta) && (
          <p
            className="absolute inset-x-4 text-center text-sm text-white/80"
            style={{ top: rect.top + rect.height + 18 }}
          >
            {[image.caption || image.title, image.camera_meta].filter(Boolean).join(' · ')}
          </p>
        )}
      </motion.div>
    </div>
  );
}

export default function PhotoGrid({ photos = [], className = '' }) {
  const [dims, setDims] = useState({});
  const images = photos.map((p, i) => ({
    src: p.image_url || p.src,
    alt: p.title || p.alt || `Photo ${i + 1}`,
    title: p.title || '',
    caption: p.caption || p.title || '',
    camera_meta: p.camera_meta || '',
    width: dims[p.image_url || p.src]?.w || p.width || 1600,
    height: dims[p.image_url || p.src]?.h || p.height || 1200,
  }));

  const [active, setActive] = useState(null);
  const [rect, setRect] = useState(null);
  const [settled, setSettled] = useState(false);
  const [closing, setClosing] = useState(false);
  const thumbs = useRef([]);
  const closeTimer = useRef(0);
  const reduceMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const clip = useMotionValue(openClip());
  const alpha = useMotionValue(1);
  const fade = useMotionValue(0);

  const frameFor = useCallback(
    (index, openRect) => {
      const thumb = thumbs.current[index];
      if (!thumb) return null;
      const box = thumb.getBoundingClientRect();
      if (!isVisible(box)) return null;
      const radius = Number.parseFloat(getComputedStyle(thumb).borderTopLeftRadius) || 0;
      return thumbFrame(openRect, box, images[index], radius);
    },
    [images]
  );

  const open = useCallback(
    (index) => {
      const target = fitRect(images[index]);
      const from = frameFor(index, target);
      setActive(index);
      setRect(target);
      setClosing(false);
      setSettled(false);
      alpha.set(1);
      if (!from || reduceMotion) {
        x.set(0); y.set(0); scale.set(1); clip.set(openClip()); fade.set(0); alpha.set(0);
        animate(alpha, 1, { duration: 0.18 });
        animate(fade, 1, { duration: 0.18 }).then(() => setSettled(true));
        return;
      }
      x.set(from.x); y.set(from.y); scale.set(from.scale); clip.set(from.clip); fade.set(0);
      animate(x, 0, OPEN);
      animate(y, 0, OPEN);
      animate(scale, 1, OPEN);
      animate(clip, openClip(), OPEN);
      animate(fade, 1, { duration: 0.3, ease: EASE }).then(() => setSettled(true));
    },
    [alpha, clip, fade, frameFor, images, reduceMotion, scale, x, y]
  );

  const close = useCallback(
    (velocity) => {
      if (active === null || !rect || closing) return;
      setClosing(true);
      const index = active;
      thumbs.current[index]?.scrollIntoView({ behavior: 'instant', block: 'nearest', inline: 'nearest' });
      const to = frameFor(index, rect);
      const finish = () => {
        setActive(null);
        setRect(null);
        setClosing(false);
        thumbs.current[index]?.focus({ preventScroll: true });
      };
      if (!to || reduceMotion) {
        animate(alpha, 0, { duration: 0.16 });
        animate(fade, 0, { duration: 0.16 }).then(finish);
        return;
      }
      const vx = (velocity?.x ?? 0) * 1000;
      const vy = (velocity?.y ?? 0) * 1000;
      animate(x, to.x, { ...CLOSE, velocity: vx });
      animate(y, to.y, { ...CLOSE, velocity: vy });
      animate(scale, to.scale, CLOSE);
      animate(clip, to.clip, CLOSE);
      animate(fade, 0, { duration: 0.28, ease: EASE });
      closeTimer.current = window.setTimeout(finish, 420);
    },
    [active, alpha, clip, closing, fade, frameFor, rect, reduceMotion, scale, x, y]
  );

  const step = useCallback(
    (direction) => {
      if (active === null || closing) return;
      const next = active + direction;
      if (next < 0 || next >= images.length) return;
      setActive(next);
      setRect(fitRect(images[next]));
      y.set(0); scale.set(1); clip.set(openClip()); fade.set(1);
      if (reduceMotion) {
        x.set(0); alpha.set(1);
        return;
      }
      x.set(direction * 72);
      alpha.set(0);
      animate(x, 0, { duration: 0.32, ease: EASE });
      animate(alpha, 1, { duration: 0.22, ease: EASE });
    },
    [active, alpha, clip, closing, fade, images, reduceMotion, scale, x, y]
  );

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  useEffect(() => {
    if (active === null) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = 'hidden';
    const onResize = () => setRect(fitRect(images[active]));
    window.addEventListener('resize', onResize);
    return () => {
      root.style.overflow = prev;
      window.removeEventListener('resize', onResize);
    };
  }, [active, images]);

  return (
    <div className={`w-full ${className}`}>
      <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {images.map((image, index) => (
          <li className={index === 0 ? 'col-span-2 row-span-2' : ''} key={image.src + index}>
            <button
              aria-label={`Open ${image.alt}`}
              className="relative block aspect-square w-full overflow-hidden rounded-lg bg-surface-low outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
              onClick={() => open(index)}
              ref={(node) => {
                thumbs.current[index] = node;
              }}
              style={{ opacity: active === index ? 0 : 1 }}
              type="button"
            >
              <img
                alt={image.alt}
                className="h-full w-full object-cover transition-[filter,transform] duration-300 hover:brightness-95 hover:scale-[1.02]"
                draggable={false}
                loading="lazy"
                decoding="async"
                src={image.src}
                onLoad={(e) => {
                  const { naturalWidth, naturalHeight } = e.currentTarget;
                  if (naturalWidth && naturalHeight) {
                    setDims((prev) =>
                      prev[image.src] ? prev : { ...prev, [image.src]: { w: naturalWidth, h: naturalHeight } }
                    );
                  }
                }}
              />
            </button>
          </li>
        ))}
      </ul>

      {active !== null && rect
        ? createPortal(
            <Viewer
              alpha={alpha}
              clip={clip}
              fade={fade}
              images={images}
              index={active}
              onClose={close}
              onStep={step}
              rect={rect}
              scale={scale}
              settled={settled && !closing}
              x={x}
              y={y}
            />,
            document.body
          )
        : null}
    </div>
  );
}
