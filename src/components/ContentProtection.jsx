import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

export default function ContentProtection({ ownerName = 'Daniel Cabanas' }) {
  const { pathname } = useLocation();
  const [notice, setNotice] = useState(false);
  const isAdmin = pathname.startsWith('/admin');

  useEffect(() => {
    if (isAdmin) {
      document.body.classList.remove('content-protected');
      return;
    }

    // Leaving /admin for any public site page locks admin access until a fresh login
    sessionStorage.removeItem('admin_session_verified');
    document.body.classList.add('content-protected');
    let timer;
    const flashNotice = () => {
      setNotice(true);
      clearTimeout(timer);
      timer = window.setTimeout(() => setNotice(false), 1800);
    };

    const onContextMenu = (e) => {
      e.preventDefault();
      flashNotice();
    };

    const onDragStart = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'img' || tag === 'video' || tag === 'canvas' || tag === 'svg') {
        e.preventDefault();
      }
    };

    const onCopy = (e) => {
      const sel = window.getSelection()?.toString();
      if (!sel) {
        e.preventDefault();
        flashNotice();
      }
    };

    const onKeyDown = (e) => {
      const key = e.key?.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;

      const blocked =
        e.key === 'F12' ||
        e.key === 'PrintScreen' ||
        (mod && e.shiftKey && ['i', 'j', 'c', 'k'].includes(key)) ||
        (mod && ['u', 's', 'p'].includes(key));

      if (blocked) {
        e.preventDefault();
        e.stopPropagation();
        flashNotice();
      }
    };

    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('dragstart', onDragStart);
    document.addEventListener('copy', onCopy);
    window.addEventListener('keydown', onKeyDown, true);

    return () => {
      document.body.classList.remove('content-protected');
      clearTimeout(timer);
      document.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('dragstart', onDragStart);
      document.removeEventListener('copy', onCopy);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [isAdmin]);

  if (isAdmin || !notice) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] px-4 py-2 rounded-full bg-surface-card border border-white/15 shadow-2xl text-xs font-semibold text-on-surface flex items-center gap-2 pointer-events-none select-none"
    >
      <svg className="w-3.5 h-3.5 text-accent-text shrink-0" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
        <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
      <span>Protected work &copy; {new Date().getFullYear()} {ownerName}</span>
    </div>
  );
}
