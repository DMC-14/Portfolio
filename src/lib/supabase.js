import { createClient } from '@supabase/supabase-js';
import exifr from 'exifr';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export const STORAGE_BUCKET = 'portfolio-assets';

// Client-side image compression (preserves PNG transparency)
export async function compressImageFile(file, maxDim = 1800, quality = 0.86) {
  if (!file || !file.type.startsWith('image/') || file.size <= 1.2 * 1024 * 1024) {
    return file;
  }
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = URL.createObjectURL(file);
    });
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(img.src);

    const isPng = file.type === 'image/png';
    const outType = isPng ? 'image/png' : 'image/jpeg';
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, outType, isPng ? undefined : quality));
    if (!blob) return file;
    const ext = isPng ? '.png' : '.jpg';
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + ext, { type: outType });
  } catch {
    return file;
  }
}

export async function uploadAsset(file, folder = 'uploads') {
  if (!supabase) throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  const processed = await compressImageFile(file);
  const safeName = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${processed.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const path = `${folder}/${safeName}`;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, processed, { cacheControl: '31536000', upsert: false });

  if (error) throw error;
  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
  return { url: data.publicUrl, path };
}

export async function fetchPortfolioFromSupabase() {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('portfolio_state')
    .select('data')
    .eq('id', 1)
    .maybeSingle();
  if (error || !data?.data) return null;
  return data.data;
}

export async function savePortfolioToSupabase(payload) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase
    .from('portfolio_state')
    .upsert({ id: 1, data: payload, updated_at: new Date().toISOString() });
  if (error) throw error;
}

export async function fetchPhotography() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('photography')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });
  if (error) return [];
  return data || [];
}

// Read EXIF camera metadata from original file BEFORE canvas compression strips it
export async function extractExifMeta(file) {
  if (!file) return '';
  try {
    const exif = await exifr.parse(file, {
      pick: ['Make', 'Model', 'FocalLength', 'FNumber', 'ExposureTime', 'ISO'],
    });
    if (!exif) return '';
    const parts = [];
    if (exif.Model) {
      const model = String(exif.Model).trim();
      parts.push(model);
    }
    if (exif.FocalLength) parts.push(`${Math.round(exif.FocalLength)}mm`);
    if (exif.FNumber) parts.push(`f/${Number(exif.FNumber).toFixed(1).replace(/\.0$/, '')}`);
    if (exif.ExposureTime) {
      const exp = exif.ExposureTime < 1
        ? `1/${Math.round(1 / exif.ExposureTime)}s`
        : `${Number(exif.ExposureTime).toFixed(1).replace(/\.0$/, '')}s`;
      parts.push(exp);
    }
    if (exif.ISO) parts.push(`ISO ${exif.ISO}`);
    return parts.join(' · ');
  } catch {
    return '';
  }
}

export async function uploadPhotoSingle(file, meta = {}) {
  const autoExif = meta.camera_meta ? meta.camera_meta : await extractExifMeta(file);
  const { url, path } = await uploadAsset(file, 'photography');
  const row = {
    title: meta.hide_title ? '' : (meta.title || file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ')),
    caption: meta.caption || '',
    category: meta.category || 'Street',
    camera_meta: autoExif || '',
    image_url: url,
    storage_path: path,
  };
  const { data, error } = await supabase.from('photography').insert(row).select().single();
  if (error) throw error;
  return data;
}

export async function uploadPhotoBatch(files, defaults = {}, onProgress) {
  const results = [];
  const list = Array.from(files || []);
  for (let i = 0; i < list.length; i++) {
    const item = await uploadPhotoSingle(list[i], {
      category: defaults.category || 'Street',
      camera_meta: defaults.camera_meta || '',
      caption: defaults.caption || '',
      hide_title: !!defaults.hide_title,
    });
    results.push(item);
    onProgress?.(i + 1, list.length, item);
  }
  return results;
}

export async function updatePhoto(id, patch) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.from('photography').update(patch).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function deletePhoto(photo) {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (photo.storage_path) {
    await supabase.storage.from(STORAGE_BUCKET).remove([photo.storage_path]);
  }
  const { error } = await supabase.from('photography').delete().eq('id', photo.id);
  if (error) throw error;
}
