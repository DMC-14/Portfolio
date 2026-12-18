import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import SwitchButton from '../components/SwitchButton';
import {
  deletePhoto,
  extractExifMeta,
  fetchPhotography,
  updatePhoto,
  isSupabaseConfigured,
  savePortfolioToSupabase,
  supabase,
  uploadAsset,
  uploadPhotoBatch,
  uploadPhotoSingle,
} from '../lib/supabase';

const APPLE_EASE = [0.22, 1, 0.36, 1];

const NAV_ITEMS = [
  { key: 'overview', label: 'Dashboard', icon: <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" /> },
  { key: 'profile', label: 'Profile & Hero', icon: <><circle cx="12" cy="8" r="4" /><path d="M5 20a7 7 0 0 1 14 0" /></> },
  { key: 'projects', label: 'Projects', icon: <><rect x="4" y="4" width="7" height="7" rx="2" /><rect x="13" y="4" width="7" height="7" rx="2" /><rect x="4" y="13" width="7" height="7" rx="2" /><rect x="13" y="13" width="7" height="7" rx="2" /></> },
  { key: 'photography', label: 'Photography', icon: <><path d="M3 9a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9z" /><circle cx="12" cy="13" r="3" /></> },
  { key: 'archive', label: 'Additional Works', icon: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M8 4v16M16 4v16" /></> },
  { key: 'experience', label: 'Experience & Edu', icon: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></> },
  { key: 'credentials', label: 'Certs & Awards', icon: <><circle cx="12" cy="9" r="5" /><path d="M8.5 13.5 7 21l5-2.5L17 21l-1.5-7.5" /></> },
];

const CAT_LABELS = {
  blender: '3D / Blender',
  animation: 'Animation',
  photography: 'Photography',
  graphic: 'Graphic Design',
};

export default function AdminDashboard({ data, onDataSaved }) {
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [tab, setTab] = useState('overview');
  const [flash, setFlash] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Photography state
  const [photos, setPhotos] = useState([]);
  const [uploadMode, setUploadMode] = useState('batch');
  const [singleFile, setSingleFile] = useState(null);
  const [singleTitle, setSingleTitle] = useState('');
  const [singleCategory, setSingleCategory] = useState('Street');
  const [singleCamera, setSingleCamera] = useState('');
  const [singleCaption, setSingleCaption] = useState('');
  const [batchFiles, setBatchFiles] = useState([]);
  const [batchCategory, setBatchCategory] = useState('Street');
  const [batchCamera, setBatchCamera] = useState('');
  const [batchProgress, setBatchProgress] = useState(null);
  const [hideNames, setHideNames] = useState(true);

  // Profile form state
  const [profileForm, setProfileForm] = useState(data.profile || {});
  const [heroPhotosForm, setHeroPhotosForm] = useState(data.heroPhotos || ['', '', '', '']);
  const [heroCutoutForm, setHeroCutoutForm] = useState(data.heroCutout || '');

  // Project form state (add / edit)
  const [editingProjId, setEditingProjId] = useState(null);
  const [projForm, setProjForm] = useState({
    title: '', category: 'blender', tags: '', image: '', description: '', details: '', year: '', link: '', video: '', credits: '', glb: '', gallery: ''
  });
  const [projFile, setProjFile] = useState(null);

  // Experience & Education form state
  const [editingExpIdx, setEditingExpIdx] = useState(null);
  const [expForm, setExpForm] = useState({ period: '', role: '', org: '', summary: '', images: [] });
  const [expFiles, setExpFiles] = useState([]);
  const [editingEduIdx, setEditingEduIdx] = useState(null);
  const [eduForm, setEduForm] = useState({ period: '', degree: '', school: '', summary: '' });

  // Certs & Achievements form state
  const [editingCertIdx, setEditingCertIdx] = useState(null);
  const [certForm, setCertForm] = useState({ year: '', title: '', issuer: '', image: '' });
  const [certFile, setCertFile] = useState(null);
  const [editingAchIdx, setEditingAchIdx] = useState(null);
  const [achForm, setAchForm] = useState({ year: '', title: '', context: '', summary: '', image: '' });
  const [achFile, setAchFile] = useState(null);

  // Archive (Additional Works) form state
  const [editingArc, setEditingArc] = useState(null); // { category, index }
  const [arcForm, setArcForm] = useState({ category: 'blender', title: '', sub_category: '', engine: '', description: '', image: '' });
  const [arcFile, setArcFile] = useState(null);

  useEffect(() => {
    setProfileForm(data.profile || {});
    if (Array.isArray(data.heroPhotos) && data.heroPhotos.length === 4) setHeroPhotosForm(data.heroPhotos);
    if (data.heroCutout) setHeroCutoutForm(data.heroCutout);
  }, [data]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setChecking(false);
      navigate('/admin/login', { replace: true });
      return;
    }
    const verified = sessionStorage.getItem('admin_session_verified') === '1';
    if (!verified) {
      setChecking(false);
      navigate('/admin/login', { replace: true });
      return;
    }
    let active = true;
    supabase.auth.getSession().then(({ data: res }) => {
      if (!active) return;
      if (!res.session) {
        sessionStorage.removeItem('admin_session_verified');
        navigate('/admin/login', { replace: true });
      } else {
        setSession(res.session);
        fetchPhotography().then((rows) => { if (active) setPhotos(rows); });
      }
      setChecking(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!nextSession) {
        sessionStorage.removeItem('admin_session_verified');
        setSession(null);
        navigate('/admin/login', { replace: true });
      }
    });
    return () => {
      active = false;
      sub?.subscription?.unsubscribe();
    };
  }, [navigate]);

  const persist = async (nextData, msg) => {
    setSaving(true);
    setError('');
    setFlash('');
    try {
      await savePortfolioToSupabase(nextData);
      onDataSaved?.(nextData);
      setFlash(msg);
    } catch (err) {
      setError(err.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    setConfirmSignOut(false);
    sessionStorage.removeItem('admin_session_verified');
    if (supabase) await supabase.auth.signOut();
    navigate('/admin/login', { replace: true });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const nextData = { ...data, profile: profileForm, heroPhotos: heroPhotosForm, heroCutout: heroCutoutForm };
    await persist(nextData, 'Profile & Hero settings saved to Supabase.');
  };

  const handleHeroFileUpload = async (idx, file) => {
    if (!file) return;
    setSaving(true);
    setError('');
    try {
      const up = await uploadAsset(file, 'hero');
      const next = [...heroPhotosForm];
      next[idx] = up.url;
      setHeroPhotosForm(next);
      await persist({ ...data, heroPhotos: next }, `Hero photo 0${idx + 1} uploaded.`);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  const handleCutoutUpload = async (file) => {
    if (!file) return;
    setSaving(true);
    setError('');
    try {
      const up = await uploadAsset(file, 'hero');
      setHeroCutoutForm(up.url);
      await persist({ ...data, heroCutout: up.url }, 'Hero cutout uploaded.');
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  const startEditProject = (p) => {
    setEditingProjId(p.id);
    setProjForm({
      title: p.title || '',
      category: p.category || 'blender',
      tags: (p.tags || []).join(', '),
      image: p.image || '',
      description: p.description || '',
      details: p.details || '',
      year: p.year || '',
      link: p.link || '',
      video: p.video || '',
      credits: p.credits || '',
      glb: p.glb || '',
      gallery: (p.gallery || []).join('\n'),
    });
    setTab('projects');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveProject = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      let imgUrl = projForm.image;
      if (projFile) {
        const up = await uploadAsset(projFile, 'projects');
        imgUrl = up.url;
      }
      const tags = projForm.tags.split(',').map((t) => t.trim()).filter(Boolean);
      const gallery = projForm.gallery.split('\n').map((g) => g.trim()).filter(Boolean);
      let nextProjects;
      if (editingProjId) {
        nextProjects = (data.projects || []).map((p) =>
          p.id === editingProjId
            ? { ...p, ...projForm, categoryLabel: CAT_LABELS[projForm.category] || 'Design', image: imgUrl, tags, gallery }
            : p
        );
      } else {
        nextProjects = [
          ...(data.projects || []),
          {
            id: Date.now(),
            index: String((data.projects?.length || 0) + 1).padStart(2, '0'),
            ...projForm,
            categoryLabel: CAT_LABELS[projForm.category] || 'Design',
            image: imgUrl || 'images/optimized/VS_cover.jpg',
            tags,
            gallery,
          },
        ];
      }
      await persist({ ...data, projects: nextProjects }, editingProjId ? 'Project updated.' : 'Project added.');
      setEditingProjId(null);
      setProjFile(null);
      setProjForm({ title: '', category: 'blender', tags: '', image: '', description: '', details: '', year: '', link: '', video: '', credits: '', glb: '', gallery: '' });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  const handleDeleteProject = async (id) => {
    if (!confirm('Delete this project?')) return;
    const nextProjects = (data.projects || [])
      .filter((p) => p.id !== id)
      .map((p, i) => ({ ...p, index: String(i + 1).padStart(2, '0') }));
    await persist({ ...data, projects: nextProjects }, 'Project removed.');
  };

  const handleSingleUpload = async (e) => {
    e.preventDefault();
    if (!singleFile) return;
    setSaving(true);
    setError('');
    try {
      const created = await uploadPhotoSingle(singleFile, {
        title: singleTitle, category: singleCategory, camera_meta: singleCamera, caption: singleCaption, hide_title: hideNames
      });
      setPhotos((prev) => [created, ...prev]);
      setSingleFile(null); setSingleTitle(''); setSingleCaption('');
      setFlash('Photo uploaded to Photography gallery.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleBatchUpload = async (e) => {
    e.preventDefault();
    if (!batchFiles.length) return;
    setSaving(true);
    setError('');
    setBatchProgress({ done: 0, total: batchFiles.length });
    try {
      const created = await uploadPhotoBatch(
        batchFiles,
        { category: batchCategory, camera_meta: batchCamera, hide_title: hideNames },
        (done, total) => setBatchProgress({ done, total })
      );
      setPhotos((prev) => [...created.reverse(), ...prev]);
      setBatchFiles([]);
      setFlash(`Uploaded ${created.length} photos to Photography gallery.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
      setBatchProgress(null);
    }
  };

  // --- EXPERIENCE ---
  const startEditExperience = (item, idx) => {
    setEditingExpIdx(idx);
    setExpForm({
      period: item.period || '',
      role: item.role || '',
      org: item.org || '',
      summary: item.summary || '',
      images: item.images || [],
    });
    setExpFiles([]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveExperience = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const uploadedUrls = [];
      for (const f of expFiles) {
        const up = await uploadAsset(f, 'experience');
        uploadedUrls.push(up.url);
      }
      const entry = {
        period: expForm.period,
        role: expForm.role,
        org: expForm.org,
        summary: expForm.summary,
        images: [...(expForm.images || []), ...uploadedUrls],
      };
      const prev = data.experience || [];
      const nextExp =
        editingExpIdx !== null
          ? prev.map((item, i) => (i === editingExpIdx ? entry : item))
          : [entry, ...prev];
      await persist({ ...data, experience: nextExp }, editingExpIdx !== null ? 'Experience updated.' : 'Experience added.');
      setEditingExpIdx(null);
      setExpForm({ period: '', role: '', org: '', summary: '', images: [] });
      setExpFiles([]);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  const handleDeleteExperience = async (idx) => {
    if (!confirm('Delete this experience entry?')) return;
    const nextExp = (data.experience || []).filter((_, i) => i !== idx);
    if (editingExpIdx === idx) {
      setEditingExpIdx(null);
      setExpForm({ period: '', role: '', org: '', summary: '', images: [] });
    }
    await persist({ ...data, experience: nextExp }, 'Experience removed.');
  };

  // --- EDUCATION ---
  const startEditEducation = (item, idx) => {
    setEditingEduIdx(idx);
    setEduForm({
      period: item.period || '',
      degree: item.degree || '',
      school: item.school || '',
      summary: item.summary || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveEducation = async (e) => {
    e.preventDefault();
    const prev = data.education || [];
    const nextEdu =
      editingEduIdx !== null
        ? prev.map((item, i) => (i === editingEduIdx ? { ...eduForm } : item))
        : [{ ...eduForm }, ...prev];
    await persist({ ...data, education: nextEdu }, editingEduIdx !== null ? 'Education updated.' : 'Education added.');
    setEditingEduIdx(null);
    setEduForm({ period: '', degree: '', school: '', summary: '' });
  };

  const handleDeleteEducation = async (idx) => {
    if (!confirm('Delete this education entry?')) return;
    const nextEdu = (data.education || []).filter((_, i) => i !== idx);
    if (editingEduIdx === idx) {
      setEditingEduIdx(null);
      setEduForm({ period: '', degree: '', school: '', summary: '' });
    }
    await persist({ ...data, education: nextEdu }, 'Education removed.');
  };

  // --- CERTIFICATIONS ---
  const startEditCert = (item, idx) => {
    setEditingCertIdx(idx);
    setCertForm({
      year: item.year || '',
      title: item.title || '',
      issuer: item.issuer || '',
      image: item.image || '',
    });
    setCertFile(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveCert = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let imgUrl = certForm.image;
      if (certFile) imgUrl = (await uploadAsset(certFile, 'credentials')).url;
      const entry = { ...certForm, image: imgUrl };
      const prev = data.certifications || [];
      const nextCerts =
        editingCertIdx !== null
          ? prev.map((item, i) => (i === editingCertIdx ? { ...item, ...entry } : item))
          : [entry, ...prev];
      await persist({ ...data, certifications: nextCerts }, editingCertIdx !== null ? 'Certification updated.' : 'Certification added.');
      setEditingCertIdx(null);
      setCertForm({ year: '', title: '', issuer: '', image: '' });
      setCertFile(null);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  const handleDeleteCert = async (idx) => {
    if (!confirm('Delete this certification?')) return;
    const nextCerts = (data.certifications || []).filter((_, i) => i !== idx);
    if (editingCertIdx === idx) {
      setEditingCertIdx(null);
      setCertForm({ year: '', title: '', issuer: '', image: '' });
    }
    await persist({ ...data, certifications: nextCerts }, 'Certification removed.');
  };

  // --- ACHIEVEMENTS ---
  const startEditAch = (item, idx) => {
    setEditingAchIdx(idx);
    setAchForm({
      year: item.year || '',
      title: item.title || '',
      context: item.context || '',
      summary: item.summary || '',
      image: item.image || '',
    });
    setAchFile(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveAch = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let imgUrl = achForm.image;
      if (achFile) imgUrl = (await uploadAsset(achFile, 'credentials')).url;
      const entry = { ...achForm, image: imgUrl };
      const prev = data.achievements || [];
      const nextAchs =
        editingAchIdx !== null
          ? prev.map((item, i) => (i === editingAchIdx ? { ...item, ...entry } : item))
          : [entry, ...prev];
      await persist({ ...data, achievements: nextAchs }, editingAchIdx !== null ? 'Achievement updated.' : 'Achievement added.');
      setEditingAchIdx(null);
      setAchForm({ year: '', title: '', context: '', summary: '', image: '' });
      setAchFile(null);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  const handleDeleteAch = async (idx) => {
    if (!confirm('Delete this achievement?')) return;
    const nextAchs = (data.achievements || []).filter((_, i) => i !== idx);
    if (editingAchIdx === idx) {
      setEditingAchIdx(null);
      setAchForm({ year: '', title: '', context: '', summary: '', image: '' });
    }
    await persist({ ...data, achievements: nextAchs }, 'Achievement removed.');
  };

  // --- ADDITIONAL WORKS (ARCHIVE) ---
  const startEditArchive = (category, item, idx) => {
    setEditingArc({ category, index: idx });
    setArcForm({
      category,
      title: item.title || '',
      sub_category: item.category || '',
      engine: item.engine || '',
      description: item.description || '',
      image: item.image || '',
    });
    setArcFile(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveArchive = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let imgUrl = arcForm.image;
      if (arcFile) imgUrl = (await uploadAsset(arcFile, 'archive')).url;

      const nextWorks = { ...(data.additionalWorks || {}) };
      const targetCat = arcForm.category;

      if (editingArc) {
        const oldCat = editingArc.category;
        const updatedItem = {
          title: arcForm.title,
          category: arcForm.sub_category,
          engine: arcForm.engine,
          description: arcForm.description,
          image: imgUrl,
        };

        if (oldCat === targetCat) {
          nextWorks[targetCat] = (nextWorks[targetCat] || []).map((item, i) =>
            i === editingArc.index ? { ...item, ...updatedItem } : item
          );
        } else {
          // Moved to a different category: remove from old & append to new
          nextWorks[oldCat] = (nextWorks[oldCat] || [])
            .filter((_, i) => i !== editingArc.index)
            .map((item, i) => ({ ...item, slot: String(i + 1).padStart(2, '0') }));
          const dest = nextWorks[targetCat] || [];
          nextWorks[targetCat] = [...dest, { slot: String(dest.length + 1).padStart(2, '0'), ...updatedItem }];
        }
      } else {
        const prevCat = nextWorks[targetCat] || [];
        nextWorks[targetCat] = [
          ...prevCat,
          {
            slot: String(prevCat.length + 1).padStart(2, '0'),
            title: arcForm.title,
            category: arcForm.sub_category,
            engine: arcForm.engine,
            description: arcForm.description,
            image: imgUrl,
          },
        ];
      }

      await persist({ ...data, additionalWorks: nextWorks }, editingArc ? 'Archive item updated.' : 'Archive item added.');
      setEditingArc(null);
      setArcForm({ category: 'blender', title: '', sub_category: '', engine: '', description: '', image: '' });
      setArcFile(null);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  const handleDeleteArchive = async (category, idx) => {
    if (!confirm('Delete this archive item?')) return;
    const nextCat = (data.additionalWorks?.[category] || [])
      .filter((_, i) => i !== idx)
      .map((item, i) => ({ ...item, slot: String(i + 1).padStart(2, '0') }));
    if (editingArc && editingArc.category === category && editingArc.index === idx) {
      setEditingArc(null);
      setArcForm({ category: 'blender', title: '', sub_category: '', engine: '', description: '', image: '' });
    }
    await persist({ ...data, additionalWorks: { ...(data.additionalWorks || {}), [category]: nextCat } }, 'Archive item removed.');
  };

  const handleAddEducation = async (e) => {
    e.preventDefault();
    const nextEdu = [eduForm, ...(data.education || [])];
    await persist({ ...data, education: nextEdu }, 'Education added.');
    setEduForm({ period: '', degree: '', school: '', summary: '' });
  };

  const handleAddCert = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let imgUrl = certForm.image;
      if (certFile) imgUrl = (await uploadAsset(certFile, 'credentials')).url;
      await persist({ ...data, certifications: [{ ...certForm, image: imgUrl }, ...(data.certifications || [])] }, 'Certification added.');
      setCertForm({ year: '', title: '', issuer: '', image: '' });
      setCertFile(null);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  const handleAddAch = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let imgUrl = achForm.image;
      if (achFile) imgUrl = (await uploadAsset(achFile, 'credentials')).url;
      await persist({ ...data, achievements: [{ ...achForm, image: imgUrl }, ...(data.achievements || [])] }, 'Achievement added.');
      setAchForm({ year: '', title: '', context: '', summary: '', image: '' });
      setAchFile(null);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  const handleAddArchive = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let imgUrl = arcForm.image;
      if (arcFile) imgUrl = (await uploadAsset(arcFile, 'archive')).url;
      const prevCat = data.additionalWorks?.[arcForm.category] || [];
      const nextSlot = String(prevCat.length + 1).padStart(2, '0');
      const nextWorks = {
        ...(data.additionalWorks || {}),
        [arcForm.category]: [
          ...prevCat,
          { slot: nextSlot, title: arcForm.title, category: arcForm.sub_category, engine: arcForm.engine, description: arcForm.description, image: imgUrl },
        ],
      };
      await persist({ ...data, additionalWorks: nextWorks }, 'Archive item added.');
      setArcForm({ category: 'blender', title: '', sub_category: '', engine: '', description: '', image: '' });
      setArcFile(null);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  if (checking) return <div className="min-h-screen flex items-center justify-center text-on-surface-variant">Loading Portfolio Studio...</div>;
  if (!isSupabaseConfigured || !session) return null;

  const activeNavLabel = NAV_ITEMS.find((i) => i.key === tab)?.label || 'Dashboard';

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Frosted Mobile Topbar */}
      <header className="md:hidden sticky top-0 z-40 topbar-frosted">
        <div className="px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-surface-card flex items-center justify-center p-1.5 shrink-0">
              <img src="/images/optimized/My_Logo.png" alt="Logo" className="w-full h-full object-contain" />
            </div>
            <span className="text-sm font-bold text-on-surface truncate">{activeNavLabel}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <SwitchButton showLabel={false} />
            <Link to="/" title="View live site" aria-label="View live site" className="w-9 h-9 rounded-full bg-surface-low hover:bg-surface-mid text-on-surface grid place-items-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M7 17 17 7" />
                <path d="M7 7h10v10" />
              </svg>
            </Link>
            <button
              type="button"
              aria-label={mobileNavOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMobileNavOpen((v) => !v)}
              className="w-9 h-9 rounded-full bg-surface-low hover:bg-surface-mid text-on-surface grid place-items-center"
            >
              {mobileNavOpen ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12" /></svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
              )}
            </button>
          </div>
        </div>
        {mobileNavOpen && (
          <div className="px-4 pb-4">
            <div className="rounded-xl bg-surface-card border border-white/10 p-2 flex flex-col gap-1 shadow-xl">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setTab(item.key);
                    setMobileNavOpen(false);
                  }}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-[12px] text-sm font-semibold ${
                    tab === item.key ? 'bg-accent text-[#0A0A0C]' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-low'
                  }`}
                >
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    {item.icon}
                  </svg>
                  <span>{item.label}</span>
                </button>
              ))}
              <button type="button" onClick={() => { setMobileNavOpen(false); setConfirmSignOut(true); }} className="mt-1 flex items-center gap-3 px-3.5 py-2.5 rounded-[12px] text-sm font-semibold text-red-500 hover:bg-surface-low">
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
                <span>Sign out</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Collapsible Desktop Sidebar */}
      <motion.aside
        animate={{ width: sidebarOpen ? 248 : 74 }}
        transition={{ type: 'spring', stiffness: 280, damping: 28 }}
        className="hidden md:flex sticky top-0 h-screen bg-surface-card p-3.5 flex-col justify-between overflow-hidden shrink-0"
      >
        <div>
          <div className={`flex items-center h-11 mb-3 ${sidebarOpen ? 'justify-between px-1' : 'justify-center'}`}>
            {sidebarOpen ? (
              <>
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-surface-low flex items-center justify-center p-1.5 shrink-0">
                    <img src="/images/optimized/My_Logo.png" alt="Logo" className="w-full h-full object-contain" />
                  </div>
                  <span className="text-sm font-bold text-on-surface whitespace-nowrap truncate">Portfolio Studio</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Collapse sidebar"
                  title="Collapse sidebar"
                  className="w-8 h-8 rounded-full bg-surface-low hover:bg-surface-mid text-on-surface grid place-items-center shrink-0 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Expand sidebar"
                title="Expand sidebar"
                className="w-11 h-11 rounded-[14px] bg-surface-low hover:bg-surface-mid text-on-surface grid place-items-center shrink-0 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            )}
          </div>

          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  title={item.label}
                  className={`relative flex items-center h-11 px-3 rounded-[14px] text-sm font-semibold whitespace-nowrap transition-colors ${
                    active ? 'text-[#0A0A0C]' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-low'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="admin-sidebar-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      className="absolute inset-0 rounded-[14px] bg-accent"
                    />
                  )}
                  <svg className="relative z-10 w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    {item.icon}
                  </svg>
                  {sidebarOpen && <span className="relative z-10 ml-3">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-1.5 pt-4">
          <div className="flex items-center px-1.5 py-1">
            <SwitchButton showLabel={false} />
            {sidebarOpen && <span className="ml-3 text-sm font-semibold text-on-surface-variant">Theme</span>}
          </div>
          <Link to="/photography" className="flex items-center h-10 px-3 rounded-[14px] text-sm font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-low whitespace-nowrap">
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M7 17L17 7M17 7H8M17 7v9" /></svg>
            {sidebarOpen && <span className="ml-3">Photography Page</span>}
          </Link>
          <Link to="/" className="flex items-center h-10 px-3 rounded-[14px] text-sm font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-low whitespace-nowrap">
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M7 17L17 7M17 7H8M17 7v9" /></svg>
            {sidebarOpen && <span className="ml-3">View live site</span>}
          </Link>
          <button type="button" onClick={() => setConfirmSignOut(true)} className="flex items-center h-10 px-3 rounded-[14px] text-sm font-semibold text-on-surface-variant hover:text-red-500 hover:bg-surface-low whitespace-nowrap">
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
            {sidebarOpen && <span className="ml-3">Sign out</span>}
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="hidden md:flex sticky top-0 z-30 h-16 px-6 lg:px-10 items-center justify-between topbar-frosted">
          <span className="text-sm font-bold text-on-surface">{activeNavLabel}</span>
          <div className="flex items-center gap-2.5">
            <Link to="/photography" className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface-low hover:bg-surface-mid text-xs font-semibold text-on-surface">
              <span>Photography</span>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M7 17 17 7" /><path d="M7 7h10v10" /></svg>
            </Link>
            <Link to="/" className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-accent text-[#0A0A0C] text-xs font-semibold">
              <span>Live Site</span>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M7 17 17 7" /><path d="M7 7h10v10" /></svg>
            </Link>
          </div>
        </header>
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-10">
        {flash && (
          <div className="mb-6 rounded-DEFAULT bg-surface-card px-5 py-3.5 text-sm font-semibold text-on-surface flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-accent" />
            <span>{flash}</span>
          </div>
        )}
        {error && (
          <div className="mb-6 rounded-DEFAULT bg-red-500/10 px-5 py-3.5 text-sm font-semibold text-red-500">
            {error}
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: APPLE_EASE }}
          >
            {/* OVERVIEW */}
            {tab === 'overview' && (
              <div className="flex flex-col gap-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-accent-text">Overview</span>
                    <h1 className="text-3xl font-bold tracking-tight text-on-surface mt-1">Welcome back, {data.profile?.name}</h1>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => persist(data, 'Portfolio synced to Supabase!')}
                      className="btn-tactile px-4 py-2.5 rounded-full bg-surface-card text-xs font-semibold text-on-surface"
                    >
                      {saving ? 'Syncing...' : 'Sync Data to Supabase'}
                    </button>
                    <button type="button" onClick={() => setTab('projects')} className="btn-tactile px-5 py-2.5 rounded-full bg-accent text-[#0A0A0C] text-xs font-semibold">
                      + New Project
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
                  <button type="button" onClick={() => setTab('projects')} className="text-left rounded-xl bg-surface-card p-6 hover:bg-surface-low transition-colors">
                    <div className="text-3xl font-bold tabular-nums text-on-surface">{String(data.projects?.length || 0).padStart(2, '0')}</div>
                    <div className="text-xs font-semibold text-on-surface-variant mt-1">Projects</div>
                  </button>
                  <button type="button" onClick={() => setTab('photography')} className="text-left rounded-xl bg-surface-card p-6 hover:bg-surface-low transition-colors">
                    <div className="text-3xl font-bold tabular-nums text-on-surface">{String(photos.length).padStart(2, '0')}</div>
                    <div className="text-xs font-semibold text-on-surface-variant mt-1">Photography</div>
                  </button>
                  <button type="button" onClick={() => setTab('experience')} className="text-left rounded-xl bg-surface-card p-6 hover:bg-surface-low transition-colors">
                    <div className="text-3xl font-bold tabular-nums text-on-surface">{String((data.experience?.length || 0) + (data.education?.length || 0)).padStart(2, '0')}</div>
                    <div className="text-xs font-semibold text-on-surface-variant mt-1">Exp. &amp; Edu.</div>
                  </button>
                  <button type="button" onClick={() => setTab('credentials')} className="text-left rounded-xl bg-surface-card p-6 hover:bg-surface-low transition-colors">
                    <div className="text-3xl font-bold tabular-nums text-on-surface">{String((data.certifications?.length || 0) + (data.achievements?.length || 0)).padStart(2, '0')}</div>
                    <div className="text-xs font-semibold text-on-surface-variant mt-1">Certs &amp; Awards</div>
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-8 rounded-xl bg-surface-card p-6 flex flex-col gap-5">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold text-on-surface">Recent Projects</h2>
                      <button type="button" onClick={() => setTab('projects')} className="text-xs font-semibold text-accent-text hover:underline">Manage all &rarr;</button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {(data.projects || []).slice(0, 4).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => startEditProject(p)}
                          className="text-left rounded-lg bg-surface-low hover:bg-surface-mid p-3.5 flex items-center gap-3.5 transition-colors"
                        >
                          <div className="w-16 h-16 rounded-DEFAULT overflow-hidden bg-surface-card shrink-0">
                            <img src={p.image} alt={p.title} className="w-full h-full object-cover" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="text-[11px] font-semibold text-accent-text tabular-nums">{p.index} · {p.categoryLabel}</span>
                            <div className="text-sm font-bold text-on-surface truncate">{p.title}</div>
                            <div className="text-xs text-on-surface-variant truncate">{p.description}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="lg:col-span-4 flex flex-col gap-6">
                    <div className="rounded-xl bg-surface-card p-6 flex flex-col gap-4">
                      <div className="flex items-center gap-3.5">
                        <img src={data.profile?.portrait} alt="Portrait" className="w-12 h-12 rounded-full object-cover bg-surface-low" />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-on-surface truncate">{data.profile?.name}</div>
                          <div className="text-xs text-on-surface-variant truncate">{data.profile?.role}</div>
                        </div>
                      </div>
                      <p className="text-xs text-on-surface-variant">{data.profile?.status}</p>
                      <button type="button" onClick={() => setTab('profile')} className="btn-tactile w-full py-2.5 px-4 rounded-full bg-surface-low hover:bg-surface-mid text-xs font-semibold text-on-surface">
                        Edit Profile &amp; Hero Photos
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* PROFILE & HERO */}
            {tab === 'profile' && (
              <div className="flex flex-col gap-8">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-accent-text">About You</span>
                  <h1 className="text-3xl font-bold tracking-tight text-on-surface mt-1">Profile &amp; Hero Photos</h1>
                </div>
                <form onSubmit={handleSaveProfile} className="rounded-xl bg-surface-card p-6 sm:p-8 flex flex-col gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input value={profileForm.name || ''} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} placeholder="Full Name" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <input value={profileForm.role || ''} onChange={(e) => setProfileForm({ ...profileForm, role: e.target.value })} placeholder="Role" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <input value={profileForm.status || ''} onChange={(e) => setProfileForm({ ...profileForm, status: e.target.value })} placeholder="Status" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <input value={profileForm.email || ''} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} placeholder="Email" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                  </div>
                  <input value={profileForm.headline || ''} onChange={(e) => setProfileForm({ ...profileForm, headline: e.target.value })} placeholder="Hero Headline" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                  <textarea rows="2" value={profileForm.heroBio || ''} onChange={(e) => setProfileForm({ ...profileForm, heroBio: e.target.value })} placeholder="Hero Bio" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                  <button type="submit" disabled={saving} className="btn-tactile self-start px-6 py-3 rounded-full bg-accent text-[#0A0A0C] text-sm font-semibold">
                    {saving ? 'Saving...' : 'Save Profile'}
                  </button>
                </form>

                <div className="rounded-xl bg-surface-card p-6 sm:p-8 flex flex-col gap-5">
                  <h2 className="text-lg font-bold text-on-surface">Landing Page Hero Photos &amp; Cutout</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {['Top Left', 'Top Right', 'Bottom Left', 'Bottom Right'].map((label, i) => (
                      <div key={label} className="rounded-lg bg-surface-low p-4 flex flex-col gap-2.5">
                        <span className="text-xs font-semibold text-accent-text">0{i + 1} · {label}</span>
                        {heroPhotosForm[i] && <img src={heroPhotosForm[i]} alt={label} className="w-full h-32 object-cover rounded-DEFAULT" />}
                        <input type="file" accept="image/*" onChange={(e) => handleHeroFileUpload(i, e.target.files?.[0])} className="text-xs text-on-surface-variant" />
                      </div>
                    ))}
                  </div>
                  <div className="rounded-lg bg-surface-low p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-accent-text">Foreground Self-Portrait Cutout (PNG)</span>
                    <input type="file" accept="image/png,image/webp" onChange={(e) => handleCutoutUpload(e.target.files?.[0])} className="text-xs text-on-surface-variant" />
                  </div>
                </div>
              </div>
            )}

            {/* PROJECTS */}
            {tab === 'projects' && (
              <div className="flex flex-col gap-8">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-accent-text">Your Work</span>
                  <h1 className="text-3xl font-bold tracking-tight text-on-surface mt-1">Projects</h1>
                </div>

                <form onSubmit={handleSaveProject} className="rounded-xl bg-surface-card p-6 sm:p-8 flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-on-surface">{editingProjId ? `Edit Project: ${projForm.title}` : 'Add New Project'}</h2>
                    {editingProjId && (
                      <button type="button" onClick={() => setEditingProjId(null)} className="text-xs font-semibold text-on-surface-variant">Cancel Edit</button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input value={projForm.title} onChange={(e) => setProjForm({ ...projForm, title: e.target.value })} required placeholder="Project Title" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <select value={projForm.category} onChange={(e) => setProjForm({ ...projForm, category: e.target.value })} className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                      <option value="blender">3D / Blender</option>
                      <option value="animation">Animation</option>
                      <option value="photography">Photography</option>
                      <option value="graphic">Graphic Design</option>
                    </select>
                    <input value={projForm.tags} onChange={(e) => setProjForm({ ...projForm, tags: e.target.value })} placeholder="Tags (comma-separated)" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <input value={projForm.year} onChange={(e) => setProjForm({ ...projForm, year: e.target.value })} placeholder="Year (e.g. 2025)" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <input value={projForm.link} onChange={(e) => setProjForm({ ...projForm, link: e.target.value })} placeholder="External Link URL" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <input type="file" accept="image/*" onChange={(e) => setProjFile(e.target.files?.[0] || null)} className="px-4 py-2.5 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                  </div>
                  <input value={projForm.description} onChange={(e) => setProjForm({ ...projForm, description: e.target.value })} required placeholder="Short summary" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                  <textarea rows="3" value={projForm.details} onChange={(e) => setProjForm({ ...projForm, details: e.target.value })} placeholder="Full story / synopsis (shown when expanded)" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                  <button type="submit" disabled={saving} className="btn-tactile self-start px-6 py-3 rounded-full bg-accent text-[#0A0A0C] text-sm font-semibold">
                    {saving ? 'Saving...' : editingProjId ? 'Save Changes' : '+ Add Project'}
                  </button>
                </form>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5 items-start">
                  {(data.projects || []).map((p) => (
                    <div key={p.id} className="rounded-xl bg-surface-card overflow-hidden flex flex-col">
                      <img src={p.image} alt={p.title} className="w-full h-auto block bg-surface-low" />
                      <div className="p-4 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-xs font-semibold text-accent-text tabular-nums">{p.index} · {p.categoryLabel}</span>
                          <div className="text-base font-bold text-on-surface truncate">{p.title}</div>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <button type="button" onClick={() => startEditProject(p)} className="px-2.5 py-1 rounded-full bg-surface-low hover:bg-accent hover:text-[#0A0A0C] text-xs font-semibold">Edit</button>
                          <button type="button" onClick={() => handleDeleteProject(p.id)} className="px-2.5 py-1 rounded-full bg-surface-low hover:text-red-500 text-xs font-semibold">Delete</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PHOTOGRAPHY (Batch + Single Upload) */}
            {tab === 'photography' && (
              <div className="flex flex-col gap-8">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-accent-text">Supabase Storage</span>
                    <h1 className="text-3xl font-bold tracking-tight text-on-surface mt-1">Photography Manager</h1>
                  </div>
                  <div className="inline-flex p-1 rounded-full bg-surface-low self-start">
                    <button type="button" onClick={() => setUploadMode('batch')} className={`px-4 py-2 rounded-full text-xs font-semibold ${uploadMode === 'batch' ? 'bg-accent text-[#0A0A0C]' : 'text-on-surface-variant'}`}>Batch Upload</button>
                    <button type="button" onClick={() => setUploadMode('single')} className={`px-4 py-2 rounded-full text-xs font-semibold ${uploadMode === 'single' ? 'bg-accent text-[#0A0A0C]' : 'text-on-surface-variant'}`}>Single Upload</button>
                  </div>
                </div>

                {uploadMode === 'batch' ? (
                  <form onSubmit={handleBatchUpload} className="rounded-xl bg-surface-card p-6 sm:p-8 flex flex-col gap-4">
                    <h2 className="text-lg font-bold text-on-surface">Batch Upload Photos</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <input value={batchCategory} onChange={(e) => setBatchCategory(e.target.value)} placeholder="Category (e.g. Street, Portrait)" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                      <input value={batchCamera} onChange={(e) => setBatchCamera(e.target.value)} placeholder="Camera / Lens (leave blank for Auto-EXIF)" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    </div>
                    <label className="flex items-center gap-2.5 text-sm font-semibold text-on-surface cursor-pointer select-none">
                      <input type="checkbox" checked={hideNames} onChange={(e) => setHideNames(e.target.checked)} className="w-4 h-4 accent-[#FF7A00]" />
                      Hide file name (keep EXIF camera data only)
                    </label>
                    <input type="file" accept="image/*" multiple onChange={(e) => setBatchFiles(Array.from(e.target.files || []))} className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    {batchProgress && (
                      <div className="w-full bg-surface-low rounded-full h-2 overflow-hidden">
                        <div className="h-full bg-accent transition-all" style={{ width: `${(batchProgress.done / batchProgress.total) * 100}%` }} />
                      </div>
                    )}
                    <button type="submit" disabled={saving || !batchFiles.length} className="btn-tactile self-start px-6 py-3 rounded-full bg-accent text-[#0A0A0C] text-sm font-semibold disabled:opacity-50">
                      {saving && batchProgress ? `Uploading ${batchProgress.done}/${batchProgress.total}...` : `Upload ${batchFiles.length || ''} Photo(s)`}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleSingleUpload} className="rounded-xl bg-surface-card p-6 sm:p-8 flex flex-col gap-4">
                    <h2 className="text-lg font-bold text-on-surface">Single Photo Upload</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <input value={singleTitle} onChange={(e) => setSingleTitle(e.target.value)} required={!hideNames} disabled={hideNames} placeholder={hideNames ? 'Title hidden (file name not shown)' : 'Title'} className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0 disabled:opacity-50" />
                      <input value={singleCategory} onChange={(e) => setSingleCategory(e.target.value)} placeholder="Category" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                      <input value={singleCamera} onChange={(e) => setSingleCamera(e.target.value)} placeholder="Camera / Lens" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                      <input
                        type="file"
                        accept="image/*"
                        required
                        onChange={async (e) => {
                          const f = e.target.files?.[0] || null;
                          setSingleFile(f);
                          if (f) {
                            const detected = await extractExifMeta(f);
                            if (detected) setSingleCamera(detected);
                          }
                        }}
                        className="px-4 py-2.5 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"
                      />
                    </div>
                    <textarea rows="2" value={singleCaption} onChange={(e) => setSingleCaption(e.target.value)} placeholder="Caption (optional)" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <label className="flex items-center gap-2.5 text-sm font-semibold text-on-surface cursor-pointer select-none">
                      <input type="checkbox" checked={hideNames} onChange={(e) => setHideNames(e.target.checked)} className="w-4 h-4 accent-[#FF7A00]" />
                      Hide file name (keep EXIF camera data only)
                    </label>
                    <button type="submit" disabled={saving || !singleFile} className="btn-tactile self-start px-6 py-3 rounded-full bg-accent text-[#0A0A0C] text-sm font-semibold disabled:opacity-50">
                      {saving ? 'Uploading...' : '+ Upload Photo'}
                    </button>
                  </form>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5 items-start">
                  {photos.map((photo) => (
                    <div key={photo.id} className="rounded-xl bg-surface-card overflow-hidden flex flex-col">
                      <img src={photo.image_url} alt={photo.title} className="w-full h-auto block bg-surface-low" />
                      <div className="p-4 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-xs font-semibold uppercase text-accent-text">{photo.category}</span>
                          <div className="text-sm font-bold text-on-surface truncate">{photo.title || <span className="font-medium text-on-surface-variant">Name hidden</span>}</div>
                          {photo.camera_meta && <div className="text-[11px] text-on-surface-variant truncate">{photo.camera_meta}</div>}
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          {photo.title && (
                            <button type="button" onClick={async () => { const u = await updatePhoto(photo.id, { title: '' }); setPhotos((prev) => prev.map((x) => (x.id === photo.id ? u : x))); }} className="text-xs font-semibold text-on-surface-variant hover:text-accent-text">Hide name</button>
                          )}
                          <button type="button" onClick={async () => { await deletePhoto(photo); setPhotos((prev) => prev.filter((x) => x.id !== photo.id)); }} className="text-xs font-semibold text-on-surface-variant hover:text-red-500">Delete</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ADDITIONAL WORKS */}
            {tab === 'archive' && (
              <div className="flex flex-col gap-8">
                <form onSubmit={handleSaveArchive} className="rounded-xl bg-surface-card p-6 sm:p-8 flex flex-col gap-4 max-w-3xl">
                  <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-bold text-on-surface">
                      {editingArc ? `Edit Archive Item: ${arcForm.title}` : 'Add to Additional Works'}
                    </h1>
                    {editingArc && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingArc(null);
                          setArcFile(null);
                          setArcForm({ category: 'blender', title: '', sub_category: '', engine: '', description: '', image: '' });
                        }}
                        className="text-xs font-semibold text-on-surface-variant hover:text-on-surface"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <select value={arcForm.category} onChange={(e) => setArcForm({ ...arcForm, category: e.target.value })} className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                      <option value="blender">Blender</option>
                      <option value="animation">Animation</option>
                      <option value="photography">Photography</option>
                      <option value="graphic">Graphic Design</option>
                    </select>
                    <input value={arcForm.title} onChange={(e) => setArcForm({ ...arcForm, title: e.target.value })} required placeholder="Title" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <input value={arcForm.sub_category} onChange={(e) => setArcForm({ ...arcForm, sub_category: e.target.value })} required placeholder="Label (e.g. Hard Surface)" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <input value={arcForm.engine} onChange={(e) => setArcForm({ ...arcForm, engine: e.target.value })} placeholder="Engine / Spec (e.g. Cycles, 35mm)" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <input type="file" accept="image/*" onChange={(e) => setArcFile(e.target.files?.[0] || null)} className="sm:col-span-2 px-4 py-2.5 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                  </div>
                  {arcForm.image && (
                    <div className="flex items-center gap-3 text-xs text-on-surface-variant">
                      <img src={arcForm.image} alt="Current" className="max-h-28 w-auto h-auto rounded-DEFAULT bg-surface-low block" />
                      <button type="button" onClick={() => setArcForm({ ...arcForm, image: '' })} className="text-red-500 font-semibold">Remove image</button>
                    </div>
                  )}
                  <textarea rows="2" value={arcForm.description} onChange={(e) => setArcForm({ ...arcForm, description: e.target.value })} placeholder="Short description" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                  <button type="submit" disabled={saving} className="btn-tactile self-start px-6 py-3 rounded-full bg-accent text-[#0A0A0C] text-sm font-semibold">
                    {saving ? 'Saving...' : editingArc ? 'Save Changes' : '+ Add to Archive'}
                  </button>
                </form>

                <div className="flex flex-col gap-6">
                  {Object.entries(CAT_LABELS).map(([catKey, catLabel]) => {
                    const items = data.additionalWorks?.[catKey] || [];
                    if (!items.length) return null;
                    return (
                      <div key={catKey} className="flex flex-col gap-3">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-accent-text">{catLabel} ({items.length})</h2>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3.5 items-start">
                          {items.map((item, idx) => (
                            <div key={`${catKey}-${idx}`} className="rounded-xl bg-surface-card overflow-hidden flex flex-col">
                              {item.image && <img src={item.image} alt={item.title} className="w-full h-auto block bg-surface-low" />}
                              <div className="p-3 flex flex-col gap-2">
                                <div className="min-w-0">
                                  <span className="text-[11px] font-semibold text-accent-text tabular-nums">{item.slot} · {item.category}</span>
                                  <div className="text-xs font-bold text-on-surface truncate">{item.title}</div>
                                  {item.description && <p className="text-[11px] text-on-surface-variant line-clamp-2 mt-0.5">{item.description}</p>}
                                </div>
                                <div className="flex gap-1.5">
                                  <button type="button" onClick={() => startEditArchive(catKey, item, idx)} className="px-2.5 py-1 rounded-full bg-surface-low hover:bg-accent hover:text-[#0A0A0C] text-[11px] font-semibold">Edit</button>
                                  <button type="button" onClick={() => handleDeleteArchive(catKey, idx)} className="px-2.5 py-1 rounded-full bg-surface-low hover:text-red-500 text-[11px] font-semibold">Delete</button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* EXPERIENCE & EDUCATION */}
            {tab === 'experience' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                {/* Experience Column */}
                <div className="flex flex-col gap-5">
                  <form onSubmit={handleSaveExperience} className="rounded-xl bg-surface-card p-6 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold text-on-surface">{editingExpIdx !== null ? 'Edit Experience' : 'Add Experience'}</h2>
                      {editingExpIdx !== null && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingExpIdx(null);
                            setExpFiles([]);
                            setExpForm({ period: '', role: '', org: '', summary: '', images: [] });
                          }}
                          className="text-xs font-semibold text-on-surface-variant hover:text-on-surface"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>
                    <input value={expForm.period} onChange={(e) => setExpForm({ ...expForm, period: e.target.value })} required placeholder="Period (e.g. 2025)" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <input value={expForm.role} onChange={(e) => setExpForm({ ...expForm, role: e.target.value })} required placeholder="Role / Title" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <input value={expForm.org} onChange={(e) => setExpForm({ ...expForm, org: e.target.value })} required placeholder="Organization" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <textarea rows="3" value={expForm.summary} onChange={(e) => setExpForm({ ...expForm, summary: e.target.value })} placeholder="Summary" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    {expForm.images?.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {expForm.images.map((url, i) => (
                          <div key={i} className="relative rounded-DEFAULT overflow-hidden bg-surface-low">
                            <img src={url} alt="" className="max-h-24 w-auto h-auto block" />
                            <button
                              type="button"
                              onClick={() => setExpForm({ ...expForm, images: expForm.images.filter((_, j) => j !== i) })}
                              className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/70 text-white text-xs grid place-items-center"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <input type="file" accept="image/*" multiple onChange={(e) => setExpFiles(Array.from(e.target.files || []))} className="px-4 py-2.5 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <button type="submit" disabled={saving} className="btn-tactile self-start px-5 py-2.5 rounded-full bg-accent text-[#0A0A0C] text-sm font-semibold">
                      {saving ? 'Saving...' : editingExpIdx !== null ? 'Save Changes' : '+ Add Experience'}
                    </button>
                  </form>

                  <div className="flex flex-col gap-3">
                    {(data.experience || []).map((item, idx) => (
                      <div key={idx} className="rounded-xl bg-surface-card p-4 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <span className="text-xs font-semibold text-accent-text">{item.period}</span>
                          <div className="text-sm font-bold text-on-surface">{item.role}</div>
                          <div className="text-xs text-on-surface-variant">{item.org}</div>
                        </div>
                        <div className="flex gap-1.5 shrink-0">
                          <button type="button" onClick={() => startEditExperience(item, idx)} className="px-2.5 py-1 rounded-full bg-surface-low hover:bg-accent hover:text-[#0A0A0C] text-xs font-semibold">Edit</button>
                          <button type="button" onClick={() => handleDeleteExperience(idx)} className="px-2.5 py-1 rounded-full bg-surface-low hover:text-red-500 text-xs font-semibold">Delete</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Education Column */}
                <div className="flex flex-col gap-5">
                  <form onSubmit={handleSaveEducation} className="rounded-xl bg-surface-card p-6 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold text-on-surface">{editingEduIdx !== null ? 'Edit Education' : 'Add Education'}</h2>
                      {editingEduIdx !== null && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEduIdx(null);
                            setEduForm({ period: '', degree: '', school: '', summary: '' });
                          }}
                          className="text-xs font-semibold text-on-surface-variant hover:text-on-surface"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>
                    <input value={eduForm.period} onChange={(e) => setEduForm({ ...eduForm, period: e.target.value })} required placeholder="Period (e.g. 2023 — 2027)" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <input value={eduForm.degree} onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })} required placeholder="Degree / Program" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <input value={eduForm.school} onChange={(e) => setEduForm({ ...eduForm, school: e.target.value })} required placeholder="School / University" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <textarea rows="3" value={eduForm.summary} onChange={(e) => setEduForm({ ...eduForm, summary: e.target.value })} placeholder="Summary" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <button type="submit" disabled={saving} className="btn-tactile self-start px-5 py-2.5 rounded-full bg-accent text-[#0A0A0C] text-sm font-semibold">
                      {saving ? 'Saving...' : editingEduIdx !== null ? 'Save Changes' : '+ Add Education'}
                    </button>
                  </form>

                  <div className="flex flex-col gap-3">
                    {(data.education || []).map((item, idx) => (
                      <div key={idx} className="rounded-xl bg-surface-card p-4 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <span className="text-xs font-semibold text-accent-text">{item.period}</span>
                          <div className="text-sm font-bold text-on-surface">{item.degree}</div>
                          <div className="text-xs text-on-surface-variant">{item.school}</div>
                        </div>
                        <div className="flex gap-1.5 shrink-0">
                          <button type="button" onClick={() => startEditEducation(item, idx)} className="px-2.5 py-1 rounded-full bg-surface-low hover:bg-accent hover:text-[#0A0A0C] text-xs font-semibold">Edit</button>
                          <button type="button" onClick={() => handleDeleteEducation(idx)} className="px-2.5 py-1 rounded-full bg-surface-low hover:text-red-500 text-xs font-semibold">Delete</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* CERTS & AWARDS */}
            {tab === 'credentials' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                {/* Certifications Column */}
                <div className="flex flex-col gap-5">
                  <form onSubmit={handleSaveCert} className="rounded-xl bg-surface-card p-6 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold text-on-surface">{editingCertIdx !== null ? 'Edit Certification' : 'Add Certification'}</h2>
                      {editingCertIdx !== null && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCertIdx(null);
                            setCertFile(null);
                            setCertForm({ year: '', title: '', issuer: '', image: '' });
                          }}
                          className="text-xs font-semibold text-on-surface-variant hover:text-on-surface"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>
                    <input value={certForm.year} onChange={(e) => setCertForm({ ...certForm, year: e.target.value })} required placeholder="Year" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <input value={certForm.title} onChange={(e) => setCertForm({ ...certForm, title: e.target.value })} required placeholder="Certificate Title" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <input value={certForm.issuer} onChange={(e) => setCertForm({ ...certForm, issuer: e.target.value })} required placeholder="Issuer" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    {certForm.image && (
                      <div className="flex items-center gap-3 text-xs text-on-surface-variant">
                        <img src={certForm.image} alt="Current" className="max-h-28 w-auto h-auto rounded-DEFAULT bg-surface-low block" />
                        <button type="button" onClick={() => setCertForm({ ...certForm, image: '' })} className="text-red-500 font-semibold">Remove image</button>
                      </div>
                    )}
                    <input type="file" accept="image/*" onChange={(e) => setCertFile(e.target.files?.[0] || null)} className="px-4 py-2.5 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <button type="submit" disabled={saving} className="btn-tactile self-start px-5 py-2.5 rounded-full bg-accent text-[#0A0A0C] text-sm font-semibold">
                      {saving ? 'Saving...' : editingCertIdx !== null ? 'Save Changes' : '+ Add Certification'}
                    </button>
                  </form>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                    {(data.certifications || []).map((item, idx) => (
                      <div key={idx} className="rounded-xl bg-surface-card overflow-hidden flex flex-col">
                        {item.image && <img src={item.image} alt={item.title} className="w-full h-auto block bg-surface-low" />}
                        <div className="p-3 flex flex-col gap-2">
                          <div className="min-w-0">
                            <span className="text-[11px] font-semibold text-accent-text">{item.year}</span>
                            <div className="text-xs font-bold text-on-surface truncate">{item.title}</div>
                            <div className="text-[11px] text-on-surface-variant truncate">{item.issuer}</div>
                          </div>
                          <div className="flex gap-1.5">
                            <button type="button" onClick={() => startEditCert(item, idx)} className="px-2.5 py-1 rounded-full bg-surface-low hover:bg-accent hover:text-[#0A0A0C] text-[11px] font-semibold">Edit</button>
                            <button type="button" onClick={() => handleDeleteCert(idx)} className="px-2.5 py-1 rounded-full bg-surface-low hover:text-red-500 text-[11px] font-semibold">Delete</button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Achievements Column */}
                <div className="flex flex-col gap-5">
                  <form onSubmit={handleSaveAch} className="rounded-xl bg-surface-card p-6 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold text-on-surface">{editingAchIdx !== null ? 'Edit Achievement' : 'Add Achievement'}</h2>
                      {editingAchIdx !== null && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAchIdx(null);
                            setAchFile(null);
                            setAchForm({ year: '', title: '', context: '', summary: '', image: '' });
                          }}
                          className="text-xs font-semibold text-on-surface-variant hover:text-on-surface"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>
                    <input value={achForm.year} onChange={(e) => setAchForm({ ...achForm, year: e.target.value })} required placeholder="Year" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <input value={achForm.title} onChange={(e) => setAchForm({ ...achForm, title: e.target.value })} required placeholder="Achievement Title" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <input value={achForm.context} onChange={(e) => setAchForm({ ...achForm, context: e.target.value })} required placeholder="Event / Context" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <textarea rows="3" value={achForm.summary} onChange={(e) => setAchForm({ ...achForm, summary: e.target.value })} placeholder="Summary" className="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    {achForm.image && (
                      <div className="flex items-center gap-3 text-xs text-on-surface-variant">
                        <img src={achForm.image} alt="Current" className="max-h-28 w-auto h-auto rounded-DEFAULT bg-surface-low block" />
                        <button type="button" onClick={() => setAchForm({ ...achForm, image: '' })} className="text-red-500 font-semibold">Remove image</button>
                      </div>
                    )}
                    <input type="file" accept="image/*" onChange={(e) => setAchFile(e.target.files?.[0] || null)} className="px-4 py-2.5 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0" />
                    <button type="submit" disabled={saving} className="btn-tactile self-start px-5 py-2.5 rounded-full bg-accent text-[#0A0A0C] text-sm font-semibold">
                      {saving ? 'Saving...' : editingAchIdx !== null ? 'Save Changes' : '+ Add Achievement'}
                    </button>
                  </form>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                    {(data.achievements || []).map((item, idx) => (
                      <div key={idx} className="rounded-xl bg-surface-card overflow-hidden flex flex-col">
                        {item.image && <img src={item.image} alt={item.title} className="w-full h-auto block bg-surface-low" />}
                        <div className="p-3 flex flex-col gap-2">
                          <div className="min-w-0">
                            <span className="text-[11px] font-semibold text-accent-text">{item.year}</span>
                            <div className="text-xs font-bold text-on-surface truncate">{item.title}</div>
                            <div className="text-[11px] text-on-surface-variant truncate">{item.context}</div>
                          </div>
                          <div className="flex gap-1.5">
                            <button type="button" onClick={() => startEditAch(item, idx)} className="px-2.5 py-1 rounded-full bg-surface-low hover:bg-accent hover:text-[#0A0A0C] text-[11px] font-semibold">Edit</button>
                            <button type="button" onClick={() => handleDeleteAch(idx)} className="px-2.5 py-1 rounded-full bg-surface-low hover:text-red-500 text-[11px] font-semibold">Delete</button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>
      </div>

      {/* Sign-out Confirmation Modal */}
      <AnimatePresence>
        {confirmSignOut && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setConfirmSignOut(false)}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.18, ease: APPLE_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-xl bg-surface-card border border-white/10 p-6 shadow-2xl flex flex-col gap-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-500/15 text-red-500 grid place-items-center shrink-0">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-base font-bold text-on-surface">Sign out of Admin?</h3>
                  <p className="text-xs text-on-surface-variant mt-0.5">You&apos;ll need to log in again to return to Portfolio Studio.</p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmSignOut(false)}
                  className="px-4 py-2 rounded-full bg-surface-low hover:bg-surface-mid text-xs font-semibold text-on-surface"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="px-4 py-2 rounded-full bg-red-500 hover:bg-red-600 text-xs font-semibold text-white"
                >
                  Confirm Sign Out
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
