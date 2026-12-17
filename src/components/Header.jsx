import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useSpring } from 'framer-motion';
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
    <header
      className="sticky top-0 z-40 will-change-transform"
      style={{ backgroundColor: 'var(--surface-header)' }}
    >
      <motion.div
        aria-hidden="true"
        style={{ scaleX }}
        className="h-[2px] bg-accent origin-left w-full"
      />
      <div className="max-w-[1600px] mx-auto px-6 lg:px-10 h-20 flex items-center justify-between gap-4">
        <a href="#" className="flex items-center gap-3 group rounded-full pr-2">
          <div className="w-10 h-10 rounded-full bg-surface-card flex items-center justify-center p-1.5 shadow-sm">
            <img
              src="images/optimized/My_Logo.png"
              alt={`${profile.name} Logo`}
              width="28"
              height="28"
              decoding="async"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex flex-col">
            <span className="type-title-md text-on-surface leading-tight">{profile.name}</span>
            <span className="type-label-sm text-on-surface-variant leading-tight">{profile.role}</span>
          </div>
        </a>

        <div className="flex items-center gap-2 sm:gap-3">
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center relative p-1 rounded-full bg-surface-low"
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
                className={`relative z-10 px-4 py-2 rounded-full type-label-lg transition-colors duration-200 ${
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
              className="relative z-10 px-4 py-2 rounded-full type-label-lg text-on-surface-variant hover:text-on-surface transition-colors duration-200"
            >
              Photography
            </Link>
          </nav>

          <SwitchButton showLabel={false} />

          <a
            href="#contact"
            className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-accent text-[#0A0A0C] type-label-lg btn-tactile"
          >
            <span>Get in Touch</span>
          </a>

          {isSupabaseConfigured ? (
            <Link
              to="/admin"
              title="Admin Dashboard"
              aria-label="Admin Dashboard"
              className="btn-tactile w-10 h-10 rounded-full bg-surface-low hover:bg-surface-mid text-on-surface flex items-center justify-center"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l7 4v5c0 5-3.5 8.5-7 9.5-3.5-1-7-4.5-7-9.5V7l7-4z" />
              </svg>
            </Link>
          ) : (
            <a
              href={import.meta.env.DEV ? 'http://localhost/DMC-Portfolio-main/admin/login.php' : 'admin/login.php'}
              title="Admin Login"
              aria-label="Admin Login"
              className="btn-tactile w-10 h-10 rounded-full bg-surface-low hover:bg-surface-mid text-on-surface flex items-center justify-center"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l7 4v5c0 5-3.5 8.5-7 9.5-3.5-1-7-4.5-7-9.5V7l7-4z" />
              </svg>
            </a>
          )}

          <button
            type="button"
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden btn-tactile w-10 h-10 rounded-full bg-surface-low hover:bg-surface-mid text-on-surface flex items-center justify-center"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden px-6 pb-6">
          <div className="rounded-lg bg-surface-card p-3 flex flex-col gap-1 shadow-md">
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={() => setMobileOpen(false)}
                className="px-4 py-3 rounded-DEFAULT type-label-lg text-on-surface hover:bg-surface-low transition-colors"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
