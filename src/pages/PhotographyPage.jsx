import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import PhotoGrid from '../components/PhotoGrid';
import SwitchButton from '../components/SwitchButton';
import { fetchPhotography, isSupabaseConfigured } from '../lib/supabase';

const FALLBACK_PHOTOS = [
  {
    id: 'local-1',
    title: 'The Gallery Series',
    category: 'Editorial',
    camera_meta: '35mm · f/2.8',
    caption: 'Exploring shapes and light in the city.',
    image_url: 'images/optimized/The_Gallery_cover.jpg',
  },
  {
    id: 'local-2',
    title: 'Portrait Study',
    category: 'Portrait',
    camera_meta: '50mm · f/1.8',
    caption: 'Natural light studio portrait.',
    image_url: 'images/optimized/pf.jpg',
  },
];

export default function PhotographyPage({ profile }) {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');

  useEffect(() => {
    let active = true;
    (async () => {
      if (isSupabaseConfigured) {
        const rows = await fetchPhotography();
        if (active) setPhotos(rows.length ? rows : FALLBACK_PHOTOS);
      } else {
        if (active) setPhotos(FALLBACK_PHOTOS);
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set(['All']);
    photos.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [photos]);

  const filtered = category === 'All' ? photos : photos.filter((p) => p.category === category);

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <header
        className="sticky top-0 z-40 will-change-transform"
        style={{ backgroundColor: 'var(--surface-header)' }}
      >
        <div className="max-w-[1600px] mx-auto px-6 lg:px-10 h-20 flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-surface-low hover:bg-surface-mid text-on-surface type-label-lg btn-tactile">
            <span>&larr; Portfolio</span>
          </Link>
          <div className="flex items-center gap-2.5">
            <SwitchButton showLabel={false} />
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
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1600px] mx-auto px-6 lg:px-10 py-10 lg:py-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="flex flex-col gap-2">
            <span className="type-label-sm uppercase text-accent-text">Photography Archive</span>
            <div className="flex items-baseline gap-4">
              <h1 className="type-display-lg text-on-surface">Photography</h1>
              <span className="type-mono-md text-on-surface-variant">
                {String(filtered.length).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}
              </span>
            </div>
            <p className="type-body-lg text-on-surface-variant max-w-prose mt-1">
              Curated street framing, editorial portraits, and light studies by {profile?.name || 'Daniel Cabanas'}.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`relative px-4 py-2 rounded-full type-label-lg transition-colors ${
                    active ? 'text-[#0A0A0C]' : 'bg-surface-low text-on-surface-variant hover:bg-surface-mid hover:text-on-surface'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="photo-filter-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-accent"
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2].map((n) => (
              <div key={n} className="rounded-xl bg-surface-card h-80 animate-pulse" />
            ))}
          </div>
        ) : (
          <PhotoGrid photos={filtered} />
        )}
      </main>

      <footer className="w-full max-w-[1600px] mx-auto px-6 lg:px-10 py-8 flex items-center justify-between text-on-surface-variant type-body-md">
        <p className="tabular-nums">&copy; 2026 {profile?.name || 'Daniel Cabanas'}</p>
        <Link to="/" className="type-label-sm hover:text-accent-text transition-colors">
          Back to Home
        </Link>
      </footer>
    </div>
  );
}
