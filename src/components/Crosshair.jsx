import { useEffect, useRef } from 'react';

export default function Crosshair({
  containerRef = null,
  color = 'var(--on-surface)',
  targetEffect = 'lock',
  thickness = 1,
  opacity = 0.85,
  smoothing = 0.35,
  showCoordinates = false,
}) {
  const overlayRef = useRef(null);
  const lineXRef = useRef(null);
  const lineYRef = useRef(null);
  const reticleRef = useRef(null);
  const coordsRef = useRef(null);

  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    if (
      window.matchMedia('(hover: none)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const isFullScreen = !containerRef?.current;
    const targetNode = isFullScreen ? window : containerRef.current;

    let curX = 0;
    let curY = 0;
    let targetX = 0;
    let targetY = 0;
    let inside = false;
    let rafId = null;
    let lockedEl = null;

    const animate = () => {
      curX += (targetX - curX) * smoothing;
      curY += (targetY - curY) * smoothing;

      if (lineXRef.current) {
        lineXRef.current.style.transform = `translate3d(0, ${curY}px, 0)`;
      }
      if (lineYRef.current) {
        lineYRef.current.style.transform = `translate3d(${curX}px, 0, 0)`;
      }
      if (showCoordinates && coordsRef.current) {
        coordsRef.current.style.transform = `translate3d(${curX + 12}px, ${curY + 12}px, 0)`;
        const rx = String(Math.round(curX)).padStart(4, '0');
        const ry = String(Math.round(curY)).padStart(4, '0');
        coordsRef.current.textContent = lockedEl ? `LOCK · ${rx}, ${ry}` : `X:${rx} Y:${ry}`;
      }

      if (inside || Math.abs(targetX - curX) > 0.25 || Math.abs(targetY - curY) > 0.25) {
        rafId = requestAnimationFrame(animate);
      } else {
        rafId = null;
      }
    };

    const startLoop = () => {
      if (!rafId) rafId = requestAnimationFrame(animate);
    };

    const onMouseMove = (e) => {
      const rect = isFullScreen ? { left: 0, top: 0 } : containerRef.current.getBoundingClientRect();
      const interactive = targetEffect === 'lock' ? e.target.closest('a, button') : null;

      if (interactive && (isFullScreen || containerRef.current.contains(interactive))) {
        const elRect = interactive.getBoundingClientRect();
        lockedEl = interactive;
        targetX = elRect.left - rect.left + elRect.width / 2;
        targetY = elRect.top - rect.top + elRect.height / 2;

        if (reticleRef.current) {
          const pad = 6;
          reticleRef.current.style.width = `${elRect.width + pad * 2}px`;
          reticleRef.current.style.height = `${elRect.height + pad * 2}px`;
          reticleRef.current.style.borderRadius = getComputedStyle(interactive).borderRadius || '16px';
          reticleRef.current.style.transform = `translate3d(${elRect.left - rect.left - pad}px, ${elRect.top - rect.top - pad}px, 0)`;
          reticleRef.current.style.opacity = '0.9';
        }
      } else {
        lockedEl = null;
        targetX = e.clientX - rect.left;
        targetY = e.clientY - rect.top;
        if (reticleRef.current) reticleRef.current.style.opacity = '0';
      }

      if (!inside) {
        inside = true;
        curX = targetX;
        curY = targetY;
        overlay.style.opacity = String(opacity);
      }
      startLoop();
    };

    const onMouseLeave = () => {
      inside = false;
      lockedEl = null;
      overlay.style.opacity = '0';
      if (reticleRef.current) reticleRef.current.style.opacity = '0';
    };

    targetNode.addEventListener('mousemove', onMouseMove, { passive: true });
    if (isFullScreen) {
      document.addEventListener('mouseleave', onMouseLeave);
    } else {
      targetNode.addEventListener('mouseleave', onMouseLeave);
    }

    return () => {
      targetNode.removeEventListener('mousemove', onMouseMove);
      if (isFullScreen) {
        document.removeEventListener('mouseleave', onMouseLeave);
      } else {
        targetNode.removeEventListener('mouseleave', onMouseLeave);
      }
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [containerRef, targetEffect, opacity, smoothing, showCoordinates]);

  const positionClass = containerRef ? 'absolute' : 'fixed';

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className={`pointer-events-none ${positionClass} inset-0 z-50 overflow-hidden opacity-0 transition-opacity duration-200`}
    >
      <div
        ref={lineXRef}
        className="absolute left-0 right-0 top-0 opacity-30 will-change-transform"
        style={{ height: `${thickness}px`, backgroundColor: color }}
      />
      <div
        ref={lineYRef}
        className="absolute top-0 bottom-0 left-0 opacity-30 will-change-transform"
        style={{ width: `${thickness}px`, backgroundColor: color }}
      />
      <div
        ref={reticleRef}
        className="absolute top-0 left-0 border border-[#FF7A00] opacity-0 transition-[opacity,width,height,border-radius] duration-200 will-change-transform"
      />
      {showCoordinates && (
        <div
          ref={coordsRef}
          className="absolute top-0 left-0 px-2 py-0.5 rounded-full bg-surface-card text-on-surface text-[11px] font-semibold tabular-nums tracking-wider whitespace-nowrap will-change-transform"
        >
          X:0000 Y:0000
        </div>
      )}
    </div>
  );
}
