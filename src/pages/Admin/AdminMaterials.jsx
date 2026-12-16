import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, BookOpen, Plus, Search, Pencil, Trash2, Eye, EyeOff,
  X, Save, ShieldCheck, Clock, RefreshCw
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import './admin.css';

const emptyForm = {
  title: '',
  slug: '',
  description: '',
  duration_minutes: 10,
  display_order: 1,
  ethics_value_id: '',
  is_published: false,
  goal: '',
  introduction: '',
  situation: '',
  good: '',
  bad: '',
  impact_title: 'Dampak dari Tindakan',
  impact: '',
  practices: ''
};

const contentFields = [
  ['goal', 'Tujuan Pembelajaran'],
  ['introduction', 'Pendahuluan'],
  ['situation', 'Contoh Situasi'],
  ['good', 'Perilaku yang Baik'],
  ['bad', 'Perilaku yang Kurang Tepat'],
  ['impact', 'Dampak dari Tindakan'],
  ['practices', 'Cara Menerapkan']
];

const makeSlug = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

const contentToText = (value) => {
  if (Array.isArray(value)) return value.join('\\n');
  if (value && typeof value === 'object') {
    return Object.entries(value)
      .map(([key, item]) => `${key}: ${item}`)
      .join('\\n');
  }
  return value || '';
};

const textToContentValue = (value) => {
  const lines = value.split('\\n').map((line) => line.trim()).filter(Boolean);
  return lines.length > 1 ? lines : (lines[0] || '');
};

function AdminMaterials() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [materials, setMaterials] = useState([]);
  const [ethicsValues, setEthicsValues] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [notice, setNotice] = useState({ type: '', text: '' });
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const loadData = useCallback(async () => {
    setLoading(true);
    setNotice({ type: '', text: '' });

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData?.user) {
      navigate('/login', { replace: true });
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userData.user.id)
      .maybeSingle();

    if (profileError || profile?.role !== 'admin') {
      navigate('/dashboard', { replace: true });
      return;
    }

    const [materialsResult, valuesResult] = await Promise.all([
      supabase
        .from('materials')
        .select('id, title, slug, description, duration_minutes, content, display_order, ethics_value_id, is_published')
        .order('display_order', { ascending: true }),
      supabase
        .from('ethics_values')
        .select('id, name, display_order')
        .order('display_order', { ascending: true })
    ]);

    if (materialsResult.error || valuesResult.error) {
      console.error('Gagal memuat data Admin:', materialsResult.error || valuesResult.error);
      setNotice({
        type: 'error',
        text: `Data gagal dimuat: ${(materialsResult.error || valuesResult.error).message}`
      });
    } else {
      setMaterials(materialsResult.data || []);
      setEthicsValues(valuesResult.data || []);
    }

    setLoading(false);
  }, [navigate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredMaterials = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return materials.filter((item) => {
      const matchesSearch =
        item.title?.toLowerCase().includes(keyword) ||
        item.slug?.toLowerCase().includes(keyword);
      const matchesFilter =
        filter === 'all' ||
        (filter === 'published' && item.is_published) ||
        (filter === 'draft' && !item.is_published);
      return matchesSearch && matchesFilter;
    });
  }, [materials, search, filter]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setFormOpen(false);
  };

  const openCreateForm = () => {
    setNotice({ type: '', text: '' });
    setForm({
      ...emptyForm,
      display_order: materials.length + 1,
      ethics_value_id: ethicsValues[0]?.id || ''
    });
    setEditingId(null);
    setFormOpen(true);
  };

  const openEditForm = (material) => {
    const content = material.content || {};
    setForm({
      title: material.title || '',
      slug: material.slug || '',
      description: material.description || '',
      duration_minutes: material.duration_minutes || 10,
      display_order: material.display_order ?? 1,
      ethics_value_id: material.ethics_value_id || '',
      is_published: Boolean(material.is_published),
      goal: contentToText(content.goal),
      introduction: contentToText(content.introduction),
      situation: contentToText(content.situation),
      good: contentToText(content.good),
      bad: contentToText(content.bad),
      impact_title: content.impact_title || 'Dampak dari Tindakan',
      impact: contentToText(content.impact),
      practices: contentToText(content.practices)
    });
    setEditingId(material.id);
    setFormOpen(true);
    setNotice({ type: '', text: '' });
  };

  const updateField = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
      ...(name === 'title' && !editingId ? { slug: makeSlug(value) } : {})
    }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (saving) return;

    if (!form.title.trim() || !form.slug.trim() || !form.ethics_value_id) {
      setNotice({ type: 'error', text: 'Judul, slug, dan nilai etika wajib diisi.' });
      return;
    }

    setSaving(true);
    setNotice({ type: '', text: '' });

    const payload = {
      title: form.title.trim(),
      slug: makeSlug(form.slug),
      description: form.description.trim(),
      duration_minutes: Math.max(1, Number(form.duration_minutes) || 10),
      display_order: Math.max(1, Number(form.display_order) || 1),
      ethics_value_id: form.ethics_value_id,
      is_published: Boolean(form.is_published),
      content: {
        goal: textToContentValue(form.goal),
        introduction: textToContentValue(form.introduction),
        situation: textToContentValue(form.situation),
        good: textToContentValue(form.good),
        bad: textToContentValue(form.bad),
        impact_title: form.impact_title.trim() || 'Dampak dari Tindakan',
        impact: textToContentValue(form.impact),
        practices: form.practices.trim()
      }
    };

    const result = editingId
      ? await supabase.from('materials').update(payload).eq('id', editingId)
      : await supabase.from('materials').insert(payload);

    if (result.error) {
      console.error('Gagal menyimpan materi:', result.error);
      setNotice({ type: 'error', text: `Materi gagal disimpan: ${result.error.message}` });
    } else {
      setNotice({
        type: 'success',
        text: editingId ? 'Materi berhasil diperbarui.' : 'Materi baru berhasil ditambahkan.'
      });
      resetForm();
      await loadData();
    }

    setSaving(false);
  };

  const handleDelete = async (material) => {
    const confirmed = window.confirm(
      `Hapus materi "${material.title}"? Tindakan ini tidak dapat dibatalkan.`
    );
    if (!confirmed) return;

    const { error } = await supabase
      .from('materials')
      .delete()
      .eq('id', material.id);

    if (error) {
      console.error('Gagal menghapus materi:', error);
      setNotice({ type: 'error', text: `Materi gagal dihapus: ${error.message}` });
      return;
    }

    setNotice({ type: 'success', text: 'Materi berhasil dihapus.' });
    await loadData();
  };

  const togglePublish = async (material) => {
    const nextStatus = !material.is_published;
    const { error } = await supabase
      .from('materials')
      .update({ is_published: nextStatus })
      .eq('id', material.id);

    if (error) {
      console.error('Gagal mengubah status materi:', error);
      setNotice({ type: 'error', text: `Status gagal diubah: ${error.message}` });
      return;
    }

    setNotice({
      type: 'success',
      text: nextStatus ? 'Materi berhasil diterbitkan.' : 'Materi disembunyikan dari pengguna.'
    });
    await loadData();
  };

  const categoryName = (id) =>
    ethicsValues.find((value) => value.id === id)?.name || 'Nilai etika tidak ditemukan';

  if (loading) {
    return <div className="admin-loading"><BookOpen size={28} /><p>Memuat Panel Admin...</p></div>;
  }

  return (
    <div className="admin-page">
      <header className="admin-topbar">
        <Link to="/dashboard" className="admin-back-link">
          <ArrowLeft size={17} /> Dashboard
        </Link>
        <span className="admin-brand"><ShieldCheck size={20} /> EtikaKu Admin</span>
      </header>

      <main className="admin-main">
        <section className="admin-heading">
          <div>
            <span className="admin-eyebrow">PENGELOLAAN KONTEN</span>
            <h1>Manajemen Materi</h1>
            <p>Tambah, edit, hapus, dan atur publikasi materi pembelajaran EtikaKu.</p>
          </div>
          <button className="admin-primary-button" onClick={openCreateForm}>
            <Plus size={18} /> Tambah Materi
          </button>
        </section>

        {notice.text && (
          <div className={`admin-notice ${notice.type}`} role="status">
            {notice.text}
            <button onClick={() => setNotice({ type: '', text: '' })} aria-label="Tutup pesan">
              <X size={16} />
            </button>
          </div>
        )}

        <section className="admin-summary-grid">
          <article className="admin-summary-card">
            <span>Total Materi</span><strong>{materials.length}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Sudah Terbit</span><strong>{materials.filter((item) => item.is_published).length}</strong>
          </article>
          <article className="admin-summary-card">
            <span>Draft</span><strong>{materials.filter((item) => !item.is_published).length}</strong>
          </article>
        </section>

        <section className="admin-list-panel">
          <div className="admin-list-toolbar">
            <div className="admin-search">
              <Search size={18} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari judul atau slug materi..."
              />
            </div>
            <select value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="all">Semua status</option>
              <option value="published">Sudah terbit</option>
              <option value="draft">Draft</option>
            </select>
            <button className="admin-refresh-button" onClick={loadData} title="Muat ulang">
              <RefreshCw size={17} />
            </button>
          </div>

          {filteredMaterials.length === 0 ? (
            <div className="admin-empty">
              <BookOpen size={34} />
              <h3>Materi tidak ditemukan</h3>
              <p>Tambahkan materi baru atau ubah kata kunci pencarian.</p>
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Materi</th>
                    <th>Nilai Etika</th>
                    <th>Durasi</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMaterials.map((material) => (
                    <tr key={material.id}>
                      <td>
                        <strong>{material.title}</strong>
                        <small>/{material.slug}</small>
                      </td>
                      <td>{categoryName(material.ethics_value_id)}</td>
                      <td><Clock size={14} /> {material.duration_minutes || 10} menit</td>
                      <td>
                        <span className={`admin-status ${material.is_published ? 'published' : 'draft'}`}>
                          {material.is_published ? 'Terbit' : 'Draft'}
                        </span>
                      </td>
                      <td>
                        <div className="admin-row-actions">
                          <button onClick={() => openEditForm(material)} title="Edit materi">
                            <Pencil size={16} />
                          </button>
                          <button
                            onClick={() => togglePublish(material)}
                            title={material.is_published ? 'Sembunyikan materi' : 'Terbitkan materi'}
                          >
                            {material.is_published ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                          <button className="delete" onClick={() => handleDelete(material)} title="Hapus materi">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {formOpen && (
          <div className="admin-modal-backdrop" role="presentation">
            <section className="admin-form-modal" role="dialog" aria-modal="true" aria-labelledby="admin-form-title">
              <div className="admin-form-header">
                <div>
                  <span className="admin-eyebrow">{editingId ? 'PERBARUI KONTEN' : 'KONTEN BARU'}</span>
                  <h2 id="admin-form-title">{editingId ? 'Edit Materi' : 'Tambah Materi'}</h2>
                </div>
                <button className="admin-close-button" onClick={resetForm} type="button" aria-label="Tutup form">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSave}>
                <div className="admin-form-grid">
                  <label className="admin-field admin-field-full">
                    Judul Materi *
                    <input name="title" value={form.title} onChange={updateField} required />
                  </label>
                  <label className="admin-field">
                    Slug URL *
                    <input name="slug" value={form.slug} onChange={updateField} required />
                  </label>
                  <label className="admin-field">
                    Nilai Etika *
                    <select name="ethics_value_id" value={form.ethics_value_id} onChange={updateField} required>
                      <option value="">Pilih nilai etika</option>
                      {ethicsValues.map((value) => (
                        <option key={value.id} value={value.id}>{value.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="admin-field admin-field-full">
                    Deskripsi Singkat
                    <textarea name="description" value={form.description} onChange={updateField} rows="2" />
                  </label>
                  <label className="admin-field">
                    Durasi (menit)
                    <input type="number" min="1" name="duration_minutes" value={form.duration_minutes} onChange={updateField} />
                  </label>
                  <label className="admin-field">
                    Urutan Materi
                    <input type="number" min="1" name="display_order" value={form.display_order} onChange={updateField} />
                  </label>
                </div>

                <div className="admin-content-fields">
                  <h3>Isi Pembelajaran</h3>
                  <p>Bagian-bagian ini mengikuti struktur yang digunakan halaman detail materi EtikaKu.</p>
                  {contentFields.map(([name, label]) => (
                    <label className="admin-field" key={name}>
                      {label}
                      <textarea
                        name={name}
                        value={form[name]}
                        onChange={updateField}
                        rows="4"
                        placeholder={`Tulis ${label.toLowerCase()} di sini. Pisahkan poin dengan baris baru jika diperlukan.`}
                      />
                    </label>
                  ))}
                  <label className="admin-field">
                    Judul Bagian Dampak
                    <input name="impact_title" value={form.impact_title} onChange={updateField} />
                  </label>
                </div>

                <label className="admin-publish-toggle">
                  <input type="checkbox" name="is_published" checked={form.is_published} onChange={updateField} />
                  <span>
                    <strong>Terbitkan materi</strong>
                    <small>Jika aktif, materi dapat dilihat oleh pengguna.</small>
                  </span>
                </label>

                <div className="admin-form-actions">
                  <button type="button" className="admin-secondary-button" onClick={resetForm}>Batal</button>
                  <button type="submit" className="admin-primary-button" disabled={saving}>
                    <Save size={17} /> {saving ? 'Menyimpan...' : 'Simpan Materi'}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default AdminMaterials;
