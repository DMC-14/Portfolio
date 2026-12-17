import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import SwitchButton from '../components/SwitchButton';
import {
  deletePhoto,
  fetchPhotography,
  isSupabaseConfigured,
  savePortfolioToSupabase,
  supabase,
  uploadAsset,
  uploadPhotoBatch,
  uploadPhotoSingle,
} from '../lib/supabase';

const TABS = [
  { key: 'photography', label: 'Photography' },
  { key: 'projects', label: 'Projects' },
  { key: 'profile', label: 'Profile & Sync' },
];

export default function AdminDashboard({ data, onDataSaved }) {
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState('photography');
  const [flash, setFlash] = useState('');
  const [error, setError] = useState('');

  // Photography state
  const [photos, setPhotos] = useState([]);
  const [uploadMode, setUploadMode] = useState('batch'); // 'single' | 'batch'
  const [singleFile, setSingleFile] = useState(null);
  const [singleTitle, setSingleTitle] = useState('');
  const [singleCategory, setSingleCategory] = useState('Street');
  const [singleCamera, setSingleCamera] = useState('');
  const [singleCaption, setSingleCaption] = useState('');

  const [batchFiles, setBatchFiles] = useState([]);
  const [batchCategory, setBatchCategory] = useState('Street');
  const [batchCamera, setBatchCamera] = useState('');
  const [batchProgress, setBatchProgress] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Quick Project Add state
  const [projTitle, setProjTitle] = useState('');
  const [projCat, setProjCat] = useState('blender');
  const [projDesc, setProjDesc] = useState('');
  const [projDetails, setProjDetails] = useState('');
  const [projLink, setProjLink] = useState('');
  const [projFile, setProjFile] = useState(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setChecking(false);
      return;
    }
    supabase.auth.getSession().then(({ data: res }) => {
      if (!res.session) {
        navigate('/admin/login');
      } else {
        setSession(res.session);
        fetchPhotography().then(setPhotos);
      }
      setChecking(false);
    });
  }, [navigate]);

  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut();
    navigate('/admin/login');
  };

  const handleSingleUpload = async (e) => {
    e.preventDefault();
    if (!singleFile) return;
    setError('');
    setFlash('');
    setUploading(true);
    try {
      const created = await uploadPhotoSingle(singleFile, {
        title: singleTitle,
        category: singleCategory,
        camera_meta: singleCamera,
        caption: singleCaption,
      });
      setPhotos((prev) => [created, ...prev]);
      setSingleFile(null);
      setSingleTitle('');
      setSingleCaption('');
      setFlash('Photo uploaded to Photography gallery.');
    } catch (err) {
      setError(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleBatchUpload = async (e) => {
    e.preventDefault();
    if (!batchFiles.length) return;
    setError('');
    setFlash('');
    setUploading(true);
    setBatchProgress({ done: 0, total: batchFiles.length });
    try {
      const created = await uploadPhotoBatch(
        batchFiles,
        { category: batchCategory, camera_meta: batchCamera },
        (done, total) => setBatchProgress({ done, total })
      );
      setPhotos((prev) => [...created.reverse(), ...prev]);
      setBatchFiles([]);
      setFlash(`Uploaded ${created.length} photos to Photography gallery.`);
    } catch (err) {
      setError(err.message || 'Batch upload failed.');
    } finally {
      setUploading(false);
      setBatchProgress(null);
    }
  };

  const handleDeletePhoto = async (photo) => {
    if (!confirm('Delete this photo from Supabase?')) return;
    try {
      await deletePhoto(photo);
      setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      setFlash('Photo deleted.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddProject = async (e) => {
    e.preventDefault();
    setError('');
    setFlash('');
    setUploading(true);
    try {
      let imageUrl = '';
      if (projFile) {
        const up = await uploadAsset(projFile, 'projects');
        imageUrl = up.url;
      }
      const catLabels = {
        blender: '3D / Blender',
        animation: 'Animation',
        photography: 'Photography',
        graphic: 'Graphic Design',
      };
      const nextProjects = [
        ...(data.projects || []),
        {
          id: Date.now(),
          index: String((data.projects?.length || 0) + 1).padStart(2, '0'),
          title: projTitle,
          category: projCat,
          categoryLabel: catLabels[projCat] || 'Design',
          image: imageUrl || 'images/optimized/VS_cover.jpg',
          description: projDesc,
          details: projDetails,
          link: projLink,
          tags: [catLabels[projCat] || 'Design'],
        },
      ];
      const nextData = { ...data, projects: nextProjects };
      await savePortfolioToSupabase(nextData);
      onDataSaved?.(nextData);
      setProjTitle('');
      setProjDesc('');
      setProjDetails('');
      setProjLink('');
      setProjFile(null);
      setFlash('Project saved to Supabase.');
    } catch (err) {
      setError(err.message || 'Could not save project.');
    } finally {
      setUploading(false);
    }
  };

  const handleSyncLocalToSupabase = async () => {
    setError('');
    setFlash('');
    setUploading(true);
    try {
      await savePortfolioToSupabase(data);
      setFlash('Current portfolio data synced to Supabase!');
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center text-on-surface-variant type-body-lg">
        Loading Portfolio Studio...
      </div>
    );
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-lg w-full rounded-xl bg-surface-card p-8 flex flex-col gap-4">
          <span className="type-label-sm uppercase text-accent-text">Setup Required</span>
          <h1 className="type-headline-lg text-on-surface">Connect Supabase</h1>
          <p className="type-body-md text-on-surface-variant">
            Add <code className="font-semibold">VITE_SUPABASE_URL</code> and{' '}
            <code className="font-semibold">VITE_SUPABASE_ANON_KEY</code> to your <code>.env.local</code> (or Vercel Environment Variables) and run{' '}
            <code>supabase/schema.sql</code> in your Supabase SQL Editor.
          </p>
          <div className="flex gap-3 pt-2">
            <Link to="/" className="btn-tactile px-5 py-2.5 rounded-full bg-accent text-[#0A0A0C] type-label-lg">
              Back to Portfolio
            </Link>
            <Link to="/photography" className="btn-tactile px-5 py-2.5 rounded-full bg-surface-low text-on-surface type-label-lg">
              View Photography Page
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!session) return null;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40" style={{ backgroundColor: 'var(--surface-header)' }}>
        <div className="max-w-[1600px] mx-auto px-6 lg:px-10 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/images/optimized/My_Logo.png" alt="Logo" className="w-8 h-8 object-contain" />
            <span className="type-title-md text-on-surface">Portfolio Studio</span>
          </div>

          <div className="flex items-center gap-2 p-1 rounded-full bg-surface-low">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`relative px-4 py-2 rounded-full type-label-lg transition-colors ${
                  tab === t.key ? 'text-[#0A0A0C]' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {tab === t.key && (
                  <motion.span
                    layoutId="cloud-admin-tab"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-accent"
                  />
                )}
                <span className="relative z-10">{t.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <SwitchButton showLabel={false} />
            <Link to="/photography" className="px-4 py-2 rounded-full bg-surface-low hover:bg-surface-mid text-on-surface type-label-sm">
              Photography &nearr;
            </Link>
            <Link to="/" className="px-4 py-2 rounded-full bg-surface-low hover:bg-surface-mid text-on-surface type-label-sm">
              Live Site &nearr;
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-4 py-2 rounded-full bg-surface-low hover:bg-red-500/15 hover:text-red-500 text-on-surface-variant type-label-sm transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1400px] mx-auto px-6 lg:px-10 py-10 flex flex-col gap-8">
        {flash && (
          <div className="rounded-DEFAULT bg-surface-card px-5 py-3.5 text-sm font-semibold text-on-surface flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-accent" />
            <span>{flash}</span>
          </div>
        )}
        {error && (
          <div className="rounded-DEFAULT bg-red-500/10 px-5 py-3.5 text-sm font-semibold text-red-500">
            {error}
          </div>
        )}

        {/* PHOTOGRAPHY TAB: Single & Batch Upload */}
        {tab === 'photography' && (
          <div className="flex flex-col gap-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="type-label-sm uppercase text-accent-text">Supabase Storage</span>
                <h1 className="type-headline-lg text-on-surface mt-1">Photography Manager</h1>
              </div>

              <div className="inline-flex p-1 rounded-full bg-surface-low self-start">
                <button
                  type="button"
                  onClick={() => setUploadMode('batch')}
                  className={`px-4 py-2 rounded-full type-label-sm transition-colors ${
                    uploadMode === 'batch' ? 'bg-accent text-[#0A0A0C]' : 'text-on-surface-variant'
                  }`}
                >
                  Batch Upload
                </button>
                <button
                  type="button"
                  onClick={() => setUploadMode('single')}
                  className={`px-4 py-2 rounded-full type-label-sm transition-colors ${
                    uploadMode === 'single' ? 'bg-accent text-[#0A0A0C]' : 'text-on-surface-variant'
                  }`}
                >
                  Single Upload
                </button>
              </div>
            </div>

            {uploadMode === 'batch' ? (
              <form onSubmit={handleBatchUpload} className="rounded-xl bg-surface-card p-6 sm:p-8 flex flex-col gap-5">
                <h2 className="type-title-lg text-on-surface">Batch Upload Photos</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    value={batchCategory}
                    onChange={(e) => setBatchCategory(e.target.value)}
                    placeholder="Category (e.g. Street, Portrait, Editorial)"
                    className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"
                  />
                  <input
                    value={batchCamera}
                    onChange={(e) => setBatchCamera(e.target.value)}
                    placeholder="Camera / Lens (optional, e.g. 35mm · f/2.8)"
                    className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"
                  />
                </div>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => setBatchFiles(Array.from(e.target.files || []))}
                  className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"
                />
                {batchFiles.length > 0 && (
                  <p className="type-mono-md text-accent-text">{batchFiles.length} photo(s) selected for batch upload</p>
                )}
                {batchProgress && (
                  <div className="w-full bg-surface-low rounded-full h-2 overflow-hidden">
                    <div
                      className="h-full bg-accent transition-all duration-200"
                      style={{ width: `${(batchProgress.done / batchProgress.total) * 100}%` }}
                    />
                  </div>
                )}
                <div>
                  <button
                    type="submit"
                    disabled={uploading || !batchFiles.length}
                    className="btn-tactile px-6 py-3 rounded-full bg-accent text-[#0A0A0C] type-label-lg disabled:opacity-50"
                  >
                    {uploading && batchProgress
                      ? `Uploading ${batchProgress.done} / ${batchProgress.total}...`
                      : `Upload ${batchFiles.length || ''} Photo(s)`}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSingleUpload} className="rounded-xl bg-surface-card p-6 sm:p-8 flex flex-col gap-4">
                <h2 className="type-title-lg text-on-surface">Single Photo Upload</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    value={singleTitle}
                    onChange={(e) => setSingleTitle(e.target.value)}
                    required
                    placeholder="Photo Title"
                    className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"
                  />
                  <input
                    value={singleCategory}
                    onChange={(e) => setSingleCategory(e.target.value)}
                    placeholder="Category (e.g. Street, Portrait)"
                    className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"
                  />
                  <input
                    value={singleCamera}
                    onChange={(e) => setSingleCamera(e.target.value)}
                    placeholder="Camera / Lens (e.g. 50mm · f/1.8)"
                    className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"
                  />
                  <input
                    type="file"
                    accept="image/*"
                    required
                    onChange={(e) => setSingleFile(e.target.files?.[0] || null)}
                    className="px-4 py-2.5 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"
                  />
                </div>
                <textarea
                  rows="2"
                  value={singleCaption}
                  onChange={(e) => setSingleCaption(e.target.value)}
                  placeholder="Caption or story (optional)"
                  className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"
                />
                <div>
                  <button
                    type="submit"
                    disabled={uploading || !singleFile}
                    className="btn-tactile px-6 py-3 rounded-full bg-accent text-[#0A0A0C] type-label-lg disabled:opacity-50"
                  >
                    {uploading ? 'Uploading...' : '+ Upload Photo'}
                  </button>
                </div>
              </form>
            )}

            {/* Uploaded Photos Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 items-start">
              {photos.map((photo) => (
                <div key={photo.id} className="rounded-xl bg-surface-card overflow-hidden flex flex-col">
                  <img src={photo.image_url} alt={photo.title} className="w-full h-auto block bg-surface-low" />
                  <div className="p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="type-label-sm uppercase text-accent-text">{photo.category}</span>
                      <div className="type-title-md text-on-surface truncate">{photo.title}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePhoto(photo)}
                      className="text-xs font-semibold text-on-surface-variant hover:text-red-500 shrink-0"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PROJECTS TAB */}
        {tab === 'projects' && (
          <form onSubmit={handleAddProject} className="rounded-xl bg-surface-card p-6 sm:p-8 flex flex-col gap-4">
            <h2 className="type-title-lg text-on-surface">Add Project to Supabase</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                value={projTitle}
                onChange={(e) => setProjTitle(e.target.value)}
                required
                placeholder="Project Title"
                className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"
              />
              <select
                value={projCat}
                onChange={(e) => setProjCat(e.target.value)}
                className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"
              >
                <option value="blender">3D / Blender</option>
                <option value="animation">Animation</option>
                <option value="photography">Photography</option>
                <option value="graphic">Graphic Design</option>
              </select>
              <input
                value={projLink}
                onChange={(e) => setProjLink(e.target.value)}
                placeholder="External Link URL (optional)"
                className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"
              />
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setProjFile(e.target.files?.[0] || null)}
                className="px-4 py-2.5 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"
              />
            </div>
            <input
              value={projDesc}
              onChange={(e) => setProjDesc(e.target.value)}
              required
              placeholder="Short summary"
              className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"
            />
            <textarea
              rows="3"
              value={projDetails}
              onChange={(e) => setProjDetails(e.target.value)}
              placeholder="Full story / synopsis"
              className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"
            />
            <div>
              <button
                type="submit"
                disabled={uploading}
                className="btn-tactile px-6 py-3 rounded-full bg-accent text-[#0A0A0C] type-label-lg"
              >
                {uploading ? 'Saving...' : '+ Add Project'}
              </button>
            </div>
          </form>
        )}

        {/* PROFILE & SYNC TAB */}
        {tab === 'profile' && (
          <div className="rounded-xl bg-surface-card p-6 sm:p-8 flex flex-col gap-4 max-w-2xl">
            <h2 className="type-title-lg text-on-surface">Sync Local Portfolio Data to Supabase</h2>
            <p className="type-body-md text-on-surface-variant">
              Push your current profile, projects, experience, education, certifications, and achievements into the{' '}
              <code>portfolio_state</code> table in Supabase with one click.
            </p>
            <div>
              <button
                type="button"
                disabled={uploading}
                onClick={handleSyncLocalToSupabase}
                className="btn-tactile px-6 py-3 rounded-full bg-accent text-[#0A0A0C] type-label-lg"
              >
                {uploading ? 'Syncing...' : 'Sync Portfolio Data Now'}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
