import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import SwitchButton from './SwitchButton';
import { isSupabaseConfigured } from '../lib/supabase';

const NAV_LINKS = [
  { id: 'work', label: 'Work' },
  { id: 'additional-works', label: 'Archive' },
  { id: 'about', label: 'About' },
  { id: 'credentials', label: 'Credentials' },
  { id: 'contact', label: 'Contact' },
];

export default function Header({ profile, onToggleTheme }) {
  const [activeNav, setActiveNav] = useState('work');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pillStyle, setPillStyle] = useState({ width: 0, left: 0, opacity: 0 });
  const linkRefs = useRef({});
  const metricsRef = useRef({});
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 32, restDelta: 0.001 });

  const measure = () => {
    const next = {};
    NAV_LINKS.forEach(({ id }) => {
      const el = linkRefs.current[id];
      if (el) next[id] = { left: el.offsetLeft, width: el.offsetWidth };
    });
    metricsRef.current = next;
  };

  const movePill = (id) => {
    const m = metricsRef.current[id];
    if (m) setPillStyle({ width: m.width, left: m.left, opacity: 1 });
  };

  useEffect(() => {
    measure();
    movePill(activeNav);
    const onResize = () => {
      measure();
      movePill(activeNav);
      if (window.innerWidth >= 768) setMobileOpen(false);
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    movePill(activeNav);
  }, [activeNav]);

  useEffect(() => {
    const sections = NAV_LINKS.map((l) => document.getElementById(l.id)).filter(Boolean);
    if (!('IntersectionObserver' in window) || !sections.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveNav(entry.target.id);
        });
      },
      { rootMargin: '-30% 0px -55% 0px' }
    );
    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  return (
    <header className="sticky top-0 z-40 will-change-transform topbar-frosted">
      <motion.div
        aria-hidden="true"
        style={{ scaleX }}
        className="h-[2px] bg-accent origin-left w-full"
      />
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 h-16 sm:h-20 flex items-center justify-between gap-3">
        <a href="#" className="flex items-center gap-2.5 sm:gap-3 group rounded-full pr-2 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-surface-card flex items-center justify-center p-1.5 shadow-sm shrink-0">
            <img
              src="images/optimized/My_Logo.png"
              alt={`${profile.name} Logo`}
              width="28"
              height="28"
              decoding="async"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="type-title-md text-on-surface leading-tight truncate">{profile.name}</span>
            <span className="hidden xs:block sm:block type-label-sm text-on-surface-variant leading-tight truncate">{profile.role}</span>
          </div>
        </a>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center relative p-1 rounded-full bg-surface-low/80"
            onMouseLeave={() => movePill(activeNav)}
          >
            <div
              className="absolute top-1 bottom-1 left-0 rounded-full bg-surface-card shadow-sm pointer-events-none transition-[transform,width,opacity] duration-200 ease-editorial"
              style={{
                width: `${pillStyle.width}px`,
                transform: `translateX(${pillStyle.left}px)`,
                opacity: pillStyle.opacity,
              }}
            />
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                ref={(el) => {
                  linkRefs.current[link.id] = el;
                }}
                href={`#${link.id}`}
                onMouseEnter={() => movePill(link.id)}
                onClick={() => setActiveNav(link.id)}
                className={`relative z-10 px-3 lg:px-4 py-2 rounded-full type-label-lg transition-colors duration-200 ${
                  activeNav === link.id
                    ? 'text-on-surface'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {link.label}
              </a>
            ))}
            <Link
              to="/photography"
              className="relative z-10 inline-flex items-center gap-1.5 px-3 lg:px-4 py-2 rounded-full type-label-lg text-on-surface-variant hover:text-on-surface transition-colors duration-200"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                <circle cx="12" cy="13" r="3" />
              </svg>
              <span>Photography</span>
            </Link>
          </nav>

          <SwitchButton showLabel={false} />

          <a
            href="#contact"
            className="hidden sm:inline-flex items-center gap-2 px-4 lg:px-5 py-2.5 rounded-full bg-accent text-[#0A0A0C] type-label-lg btn-tactile"
          >
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="m22 2-7 20-4-9-9-4Z" />
              <path d="M22 2 11 13" />
            </svg>
            <span>Get in Touch</span>
          </a>

          {isSupabaseConfigured ? (
            <Link
              to="/admin"
              title="Admin Dashboard"
              aria-label="Admin Dashboard"
              className="btn-tactile w-10 h-10 rounded-full bg-surface-low hover:bg-surface-mid text-on-surface flex items-center justify-center"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <rect x="3" y="3" width="7" height="9" rx="1.5" />
                <rect x="14" y="3" width="7" height="5" rx="1.5" />
                <rect x="14" y="12" width="7" height="9" rx="1.5" />
                <rect x="3" y="16" width="7" height="5" rx="1.5" />
              </svg>
            </Link>
          ) : (
            <a
              href={import.meta.env.DEV ? 'http://localhost/DMC-Portfolio-main/admin/login.php' : 'admin/login.php'}
              title="Admin Login"
              aria-label="Admin Login"
              className="btn-tactile w-10 h-10 rounded-full bg-surface-low hover:bg-surface-mid text-on-surface flex items-center justify-center"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <rect x="3" y="3" width="7" height="9" rx="1.5" />
                <rect x="14" y="3" width="7" height="5" rx="1.5" />
                <rect x="14" y="12" width="7" height="9" rx="1.5" />
                <rect x="3" y="16" width="7" height="5" rx="1.5" />
              </svg>
            </a>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden btn-tactile w-10 h-10 rounded-full bg-surface-low hover:bg-surface-mid text-on-surface flex items-center justify-center"
          >
            {mobileOpen ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="md:hidden px-4 sm:px-6 pb-5 pt-1"
          >
            <div className="rounded-xl bg-surface-card border border-white/10 p-3 flex flex-col gap-1 shadow-xl">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={() => {
                    setActiveNav(link.id);
                    setMobileOpen(false);
                  }}
                  className={`flex items-center justify-between px-4 py-3 rounded-DEFAULT type-label-lg transition-colors ${
                    activeNav === link.id
                      ? 'bg-surface-low text-accent-text'
                      : 'text-on-surface hover:bg-surface-low'
                  }`}
                >
                  <span>{link.label}</span>
                  <svg className="w-4 h-4 opacity-50" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </a>
              ))}
              <Link
                to="/photography"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between px-4 py-3 rounded-DEFAULT type-label-lg text-on-surface hover:bg-surface-low transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <svg className="w-4 h-4 text-accent-text" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                    <circle cx="12" cy="13" r="3" />
                  </svg>
                  <span>Photography</span>
                </span>
                <svg className="w-4 h-4 opacity-50" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </Link>
              <a
                href="#contact"
                onClick={() => setMobileOpen(false)}
                className="sm:hidden mt-2 flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-accent text-[#0A0A0C] type-label-lg btn-tactile"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="m22 2-7 20-4-9-9-4Z" />
                  <path d="M22 2 11 13" />
                </svg>
                <span>Get in Touch</span>
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
