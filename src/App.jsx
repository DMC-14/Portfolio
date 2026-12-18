import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Header from './components/Header';
import Hero from './components/Hero';
import SelectedWork from './components/SelectedWork';
import AdditionalWorks from './components/AdditionalWorks';
import AboutAndCredentials from './components/AboutAndCredentials';
import Modals from './components/Modals';
import Crosshair from './components/Crosshair';
import ContentProtection from './components/ContentProtection';
import PhotographyPage from './pages/PhotographyPage';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import { fetchPortfolioFromSupabase, isSupabaseConfigured } from './lib/supabase';

const DEFAULT_DATA = {
  profile: {
    name: 'Daniel Cabanas',
    role: 'Multidisciplinary Creative',
    status: 'Available for creative opportunities',
    headline: 'Crafting visual stories through Blender, Animation, Photography, & Design.',
    heroBio:
      "I'm Daniel Cabanas — a multidisciplinary visual artist bridging digital dimensions and physical realities with a minimalist focus on composition, lighting, and texture.",
    about1:
      "Hi! My name is Daniel. I am a visual artist bridging the gap between digital dimensions and physical realities. With a foundation in traditional photography and graphic design, I've expanded my toolkit to include 3D modeling in Blender and animation.",
    about2:
      'My approach is deeply rooted in minimalism—stripping away the unnecessary to let the core message shine. Whether framing a photograph or rendering a 3D scene, I focus on composition, lighting, and texture.',
    email: 'cabanasdaniel395@gmail.com',
    portrait: 'images/optimized/pf.jpg',
    capabilities: ['3D Modeling & Rendering', 'Editorial Photography', 'UI/UX Prototyping'],
    tools: ['Blender', 'Adobe Lightroom', 'GitHub'],
  },
  projects: [
    {
      id: 1,
      index: '01',
      title: 'Virtual Campus',
      category: 'blender',
      categoryLabel: '3D / Blender',
      image: 'images/optimized/VS_cover.jpg',
      description: 'Minimalist architectural visualization.',
      tags: ['Blender', 'ArchViz', 'Lighting'],
      link: 'https://dmc-14.github.io/Virtual_Campus/',
    },
    {
      id: 2,
      index: '02',
      title: 'Murto',
      category: 'animation',
      categoryLabel: 'Animation',
      image: 'images/optimized/MURTO_poster.jpg',
      description: 'Story in motion.',
      tags: ['Direction', 'Animation', 'Short Film'],
      video: 'videos/MURTO.mp4',
      credits: 'Director: Daniel Cabanas | Production: Jennilyn Araez, Neil Tupas, Joshua Castrosanto, & Jun Ray Dela Torre',
    },
    {
      id: 3,
      index: '03',
      title: 'The Gallery',
      category: 'photography',
      categoryLabel: 'Photography',
      image: 'images/optimized/The_Gallery_cover.jpg',
      description: 'Exploring shapes in the city.',
      tags: ['Editorial', 'Urban', 'Lightroom'],
      link: 'https://dmc-14.github.io/The-Gallery/',
    },
    {
      id: 6,
      index: '04',
      title: 'Editorial Spread',
      category: 'graphic',
      categoryLabel: 'Graphic Design',
      image: 'images/optimized/Spread_cover.jpg',
      description: 'Magazine layout focused on typography.',
      tags: ['Typography', 'Editorial', '7 Spreads'],
      gallery: [
        'images/1.png',
        'images/2.png',
        'images/3.png',
        'images/4.png',
        'images/5.png',
        'images/6.png',
        'images/7.png',
      ],
    },
  ],
  experience: [
    {
      period: '2024',
      role: 'Director & 3D Lead — Murto',
      org: 'Short Film Production',
      summary: 'Directed visual storytelling, scene composition, and lighting in collaboration with a 5-person production team.',
    },
  ],
  education: [
    {
      period: '2022 — 2026',
      degree: 'Bachelor of Science in Information Technology / Multimedia',
      school: 'Your University / Institution',
      summary: 'Focused on 3D modeling, digital media production, and interactive web design.',
    },
  ],
  certifications: [
    { year: '2025', title: 'Blender 3D & Architectural Visualization', issuer: 'Issuer / Organization Name' },
    { year: '2024', title: 'Digital Photography & Post-Processing', issuer: 'Issuer / Organization Name' },
  ],
  achievements: [
    {
      year: '2025',
      title: 'Featured Creative Project — Virtual Campus',
      context: 'Award / Exhibition / Recognition',
      summary: 'Recognized for minimalist 3D architectural visualization and interactive web presentation.',
    },
    {
      year: '2024',
      title: 'Official Selection / Award — Murto',
      context: 'Festival / Competition / Showcase',
      summary: 'Short animated film directed and produced with collaborative team.',
    },
  ],
};

export default function App() {
  const [data, setData] = useState(DEFAULT_DATA);
  const [activeModal, setActiveModal] = useState(null);

  useEffect(() => {
    const mergeData = (cms) => {
      if (!cms) return;
      setData((prev) => ({
        profile: { ...prev.profile, ...(cms.profile || {}) },
        heroPhotos: Array.isArray(cms.heroPhotos) && cms.heroPhotos.length === 4 ? cms.heroPhotos : prev.heroPhotos,
        heroCutout: cms.heroCutout || prev.heroCutout,
        additionalWorks: cms.additionalWorks || prev.additionalWorks,
        projects: Array.isArray(cms.projects) && cms.projects.length ? cms.projects : prev.projects,
        experience: Array.isArray(cms.experience) ? cms.experience : prev.experience,
        education: Array.isArray(cms.education) ? cms.education : prev.education,
        certifications: Array.isArray(cms.certifications) ? cms.certifications : prev.certifications,
        achievements: Array.isArray(cms.achievements) ? cms.achievements : prev.achievements,
      }));
    };

    (async () => {
      if (isSupabaseConfigured) {
        const remote = await fetchPortfolioFromSupabase();
        if (remote) {
          mergeData(remote);
          return;
        }
      }
      try {
        const res = await fetch(`data/portfolio.json?t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) mergeData(await res.json());
      } catch {}
    })();
  }, []);

  const toggleTheme = () => {
    const isDark = document.documentElement.classList.toggle('dark');
    try {
      localStorage.setItem('portfolio-theme', isDark ? 'dark' : 'light');
    } catch (e) {}
  };

  const handleOpenProject = (project) => {
    if (!project) return;
    if (project.category === 'photography' && (!project.gallery || !project.gallery.length)) {
      window.location.href = '/photography';
    } else if (project.glb) {
      setActiveModal({ type: 'glb', project });
    } else if (project.gallery?.length) {
      setActiveModal({ type: 'gallery', project });
    } else if (project.video) {
      setActiveModal({ type: 'video', project });
    } else if (project.link) {
      window.open(project.link, '_blank', 'noopener,noreferrer');
    }
  };

  const homeView = (
    <div className="min-h-screen flex flex-col justify-between relative overflow-x-clip">
      <Crosshair
        color="var(--on-surface)"
        targetEffect="lock"
        thickness={1}
        opacity={0.85}
        smoothing={0.35}
        showCoordinates
      />
      <Header profile={data.profile} onToggleTheme={toggleTheme} />

      <main className="relative z-10 flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10">
        <Hero
          profile={data.profile}
          projects={data.projects}
          heroPhotos={data.heroPhotos}
          heroCutout={data.heroCutout}
          onOpenProject={handleOpenProject}
        />
        <SelectedWork projects={data.projects} onOpenProject={handleOpenProject} />
        <AdditionalWorks additionalWorks={data.additionalWorks} />
        <AboutAndCredentials
          profile={data.profile}
          experience={data.experience}
          education={data.education}
          certifications={data.certifications}
          achievements={data.achievements}
        />

        {/* Contact */}
        <section id="contact" className="py-16 lg:py-24 cv-auto">
          <div className="rounded-xl bg-surface-card p-8 sm:p-14 lg:p-16 text-center flex flex-col items-center gap-6">
            <span className="type-label-sm uppercase text-accent-text">Next Steps</span>
            <h2 className="type-display-lg text-on-surface max-w-2xl">Let&apos;s create something together.</h2>
            <p className="type-body-lg text-on-surface-variant max-w-prose">
              Available for opportunities. If you have an idea in mind, or just want to say hi, feel free to reach out.
            </p>
            <div className="pt-2 w-full sm:w-auto flex justify-center">
              <a
                href={`mailto:${data.profile.email}`}
                className="btn-tactile inline-flex items-center gap-2.5 sm:gap-3 px-6 sm:px-8 py-3.5 sm:py-4 rounded-full bg-accent text-[#0A0A0C] type-label-lg max-w-full"
              >
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <rect width="20" height="16" x="2" y="4" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
                <span className="truncate">{data.profile.email}</span>
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="M7 17 17 7" />
                  <path d="M7 7h10v10" />
                </svg>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-on-surface-variant type-body-md">
        <p className="tabular-nums">&copy; 2026 {data.profile.name}. All rights reserved.</p>
        <div className="flex items-center gap-5">
          <span>Designed with editorial intention.</span>
          <a
            href={import.meta.env.DEV ? 'http://localhost/DMC-Portfolio-main/admin/login.php' : 'admin/login.php'}
            className="type-label-sm text-on-surface-variant hover:text-accent-text transition-colors"
          >
            Admin
          </a>
        </div>
      </footer>

      <Modals activeModal={activeModal} onClose={() => setActiveModal(null)} />
    </div>
  );

  return (
    <BrowserRouter>
      <ContentProtection ownerName={data.profile?.name} />
      <Routes>
        <Route path="/" element={homeView} />
        <Route path="/photography" element={<PhotographyPage profile={data.profile} />} />
        <Route path="/admin/login" element={<AdminLogin profile={data.profile} />} />
        <Route path="/admin" element={<AdminDashboard data={data} onDataSaved={setData} />} />
        <Route path="*" element={homeView} />
      </Routes>
    </BrowserRouter>
  );
}
