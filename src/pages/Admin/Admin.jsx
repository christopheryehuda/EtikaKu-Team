import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ShieldCheck, BookOpen, Brain, Gamepad2, Target, Users,
  Plus, Pencil, Trash2, Eye, EyeOff, RefreshCw, X, Save
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import AdminMaterials from './AdminMaterials';
import './admin.css';

const SECTIONS = [
  { id: 'materials', label: 'Materi', icon: BookOpen },
  { id: 'quizzes', label: 'Kuis', icon: Brain },
  { id: 'simulations', label: 'Simulasi', icon: Gamepad2 },
  { id: 'challenges', label: 'Tantangan Harian', icon: Target },
  { id: 'users', label: 'Pengguna', icon: Users },
];

const CONFIG = {
  quizzes: {
    title: 'Manajemen Kuis', table: 'quizzes', status: 'is_published',
    columns: 'id, ethics_value_id, title, description, is_published', order: 'title',
    fields: [
      ['ethics_value_id', 'Nilai etika', 'ethics', true],
      ['title', 'Judul kuis', 'text', true],
      ['description', 'Deskripsi', 'textarea'],
      ['is_published', 'Terbitkan kuis', 'checkbox']
    ], defaults: { ethics_value_id: '', title: '', description: '', is_published: false }
  },
  simulations: {
    title: 'Manajemen Simulasi', table: 'simulation_cases', status: 'is_published',
    columns: 'id, ethics_value_id, category, slug, title, description, scenario_title, scenario_text, prompt, duration_minutes, illustration_url, reflection_question, lesson_title, lesson_text, display_order, is_published', order: 'display_order',
    fields: [
      ['title', 'Judul kasus', 'text', true],
      ['ethics_value_id', 'Nilai etika', 'ethics', true],
      ['category', 'Kategori', 'text', true], ['slug', 'Slug URL', 'text', true],
      ['description', 'Deskripsi', 'textarea', true],
      ['scenario_text', 'Isi / teks skenario', 'textarea', true],
      ['prompt', 'Pertanyaan / instruksi pilihan', 'textarea', true],
      ['reflection_question', 'Pertanyaan refleksi', 'textarea', true],
      ['lesson_title', 'Judul pembelajaran', 'text', true],
      ['lesson_text', 'Isi pembelajaran', 'textarea', true],
      ['duration_minutes', 'Durasi (menit)', 'number'], ['illustration_url', 'URL ilustrasi', 'text'],
      ['display_order', 'Urutan', 'number'],
      ['is_published', 'Terbitkan simulasi', 'checkbox']
    ], defaults: { ethics_value_id: '', title: '', slug: '', scenario_text: '', prompt: '', reflection_question: '', lesson_title: '', lesson_text: '', category: '', description: '', duration_minutes: 5, illustration_url: '', display_order: 1, is_published: false }
  },
  challenges: {
    title: 'Manajemen Tantangan Harian', table: 'daily_challenges', status: 'is_active',
    columns: 'id, title, description, category, points, display_order, is_active', order: 'display_order',
    fields: [
      ['title', 'Judul tantangan', 'text', true], ['description', 'Deskripsi', 'textarea'],
      ['category', 'Kategori', 'text', true], ['points', 'Poin', 'number'],
      ['display_order', 'Urutan', 'number'], ['is_active', 'Aktifkan tantangan', 'checkbox']
    ], defaults: { title: '', description: '', category: '', points: 10, display_order: 1, is_active: true }
  }
};

const SIM_CHOICE_DEFAULTS = [
  { choice_key: 'A', choice_text: '', consequence_title: '', consequence_text: '', real_life_impact: '', reflection_question: '', learning_summary: '', is_recommended: false, display_order: 1 },
  { choice_key: 'B', choice_text: '', consequence_title: '', consequence_text: '', real_life_impact: '', reflection_question: '', learning_summary: '', is_recommended: false, display_order: 2 },
  { choice_key: 'C', choice_text: '', consequence_title: '', consequence_text: '', real_life_impact: '', reflection_question: '', learning_summary: '', is_recommended: false, display_order: 3 },
];

const QUIZ_QUESTION_DEFAULT = {
  question: '', question_type: 'single_choice',
  options: [
    { value: 'A', label: 'Pilihan A' }, { value: 'B', label: 'Pilihan B' },
    { value: 'C', label: 'Pilihan C' }, { value: 'D', label: 'Pilihan D' }
  ], explanation: '', display_order: 1, is_published: false
};

function slugify(value) {
  return String(value || '').toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
}

function GenericManager({ section, notify }) {
  const config = CONFIG[section];
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(config.defaults);
  const [related, setRelated] = useState([]);
  const [relatedText, setRelatedText] = useState('');
  const [ethicsValues, setEthicsValues] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    if (section === 'quizzes' || section === 'simulations') {
      const { data: values, error: valuesError } = await supabase.from('ethics_values').select('id, name').order('name');
      if (valuesError) notify('error', `Nilai etika gagal dimuat: ${valuesError.message}`);
      else setEthicsValues(values || []);
    }
    const { data, error } = await supabase.from(config.table).select(config.columns).order(config.order, { ascending: true });
    if (error) notify('error', `${config.title}: ${error.message}`);
    else setRows(data || []);
    if (section === 'quizzes' && !error) {
      const { data: questions, error: questionError } = await supabase.from('quiz_questions').select('quiz_id');
      if (questionError) notify('error', `Soal kuis: ${questionError.message}`);
      else setRelated(questions || []);
    }
    if (section === 'simulations' && !error) {
      const { data: choices, error: choiceError } = await supabase.from('simulation_choices').select('case_id');
      if (choiceError) notify('error', `Pilihan simulasi: ${choiceError.message}`);
      else setRelated(choices || []);
    }
    setLoading(false);
  }, [config, notify, section]);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => rows.filter((row) =>
    String(row.title || row.scenario_title || '').toLowerCase().includes(search.toLowerCase()) ||
    String(row.slug || '').toLowerCase().includes(search.toLowerCase())
  ), [rows, search]);

  function startCreate() {
    setEditing(null);
    setFormOpen(true);
    setForm(section === 'quizzes'
      ? { ...config.defaults }
      : { ...config.defaults, display_order: rows.length + 1 });
    if (section === 'quizzes') setRelatedText(JSON.stringify([QUIZ_QUESTION_DEFAULT], null, 2));
    if (section === 'simulations') setRelatedText(JSON.stringify(SIM_CHOICE_DEFAULTS, null, 2));
  }

  async function startEdit(row) {
    setEditing(row.id);
    setFormOpen(true);
    setForm(Object.fromEntries(Object.keys(config.defaults).map((key) => [key, key === 'title' && section === 'simulations' ? (row.scenario_title || row.title || '') : (row[key] ?? config.defaults[key])] )));
    if (section === 'quizzes') {
      const { data, error } = await supabase.from('quiz_questions').select('id, quiz_id, question, question_type, options, explanation, display_order, is_published').eq('quiz_id', row.id).order('display_order');
      if (error) notify('error', `Gagal mengambil soal: ${error.message}`);
      setRelatedText(JSON.stringify(data || [], null, 2));
    }
    if (section === 'simulations') {
      const { data, error } = await supabase.from('simulation_choices').select('choice_key, choice_text, consequence_title, consequence_text, real_life_impact, reflection_question, learning_summary, is_recommended, display_order').eq('case_id', row.id).order('display_order');
      if (error) notify('error', `Gagal mengambil pilihan: ${error.message}`);
      setRelatedText(JSON.stringify(data || SIM_CHOICE_DEFAULTS, null, 2));
    }
  }

  async function save(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    const payload = { ...form };
    // Tabel quizzes tidak memiliki kolom display_order; urutan hanya milik quiz_questions.
    if (section === 'quizzes') delete payload.display_order;
    if ('title' in payload) payload.title = String(payload.title || '').trim();
    // simulation_cases requires scenario_title; keep title too because the user-facing pages read title.
    if (section === 'simulations') {
      payload.scenario_title = payload.title;
      payload.scenario_text = String(payload.scenario_text || '').trim();
    }
    if ('slug' in payload) payload.slug = slugify(payload.slug || payload.title);
    if ('duration_minutes' in payload) payload.duration_minutes = Number(payload.duration_minutes) || 5;
    if ('display_order' in payload) payload.display_order = Number(payload.display_order) || 1;
    if ('points' in payload) payload.points = Number(payload.points) || 0;
    if ('ethics_value_id' in payload) payload.ethics_value_id = String(payload.ethics_value_id || '').trim();

    const result = editing
      ? await supabase.from(config.table).update(payload).eq('id', editing).select('id').single()
      : await supabase.from(config.table).insert(payload).select('id').single();
    if (result.error) {
      notify('error', `Gagal menyimpan: ${result.error.message}`);
      setSaving(false); return;
    }
    const parentId = result.data.id;

    if (section === 'quizzes' || section === 'simulations') {
      let items;
      try { items = JSON.parse(relatedText); if (!Array.isArray(items)) throw new Error('Data harus berupa array JSON.'); }
      catch (error) { notify('error', `Format data terkait tidak valid: ${error.message}`); setSaving(false); return; }
      const table = section === 'quizzes' ? 'quiz_questions' : 'simulation_choices';
      const foreignKey = section === 'quizzes' ? 'quiz_id' : 'case_id';
      if (section === 'quizzes') {
        // Pertahankan ID soal lama agar riwayat jawaban/percobaan kuis tidak terputus.
        for (let index = 0; index < items.length; index += 1) {
          const item = items[index];
          const { id, quiz_id, ...fields } = item;
          const questionPayload = {
            ...fields,
            quiz_id: parentId,
            display_order: Number(item.display_order) || index + 1,
            is_published: Boolean(item.is_published)
          };
          const questionResult = id
            ? await supabase.from(table).update(questionPayload).eq('id', id).eq('quiz_id', parentId)
            : await supabase.from(table).insert(questionPayload);
          if (questionResult.error) {
            notify('error', `Kuis tersimpan, tetapi soal ke-${index + 1} gagal disimpan: ${questionResult.error.message}`);
            setSaving(false); await load(); return;
          }
        }
      } else {
        const deleteResult = await supabase.from(table).delete().eq(foreignKey, parentId);
        if (deleteResult.error) { notify('error', `Simulasi tersimpan, tetapi pilihan lama gagal diperbarui: ${deleteResult.error.message}`); setSaving(false); await load(); return; }
        if (items.length) {
          const relatedPayload = items.map((item, index) => ({
            ...item, [foreignKey]: parentId,
            display_order: Number(item.display_order) || index + 1
          }));
          const insertResult = await supabase.from(table).insert(relatedPayload);
          if (insertResult.error) { notify('error', `Simulasi tersimpan, tetapi detail gagal disimpan: ${insertResult.error.message}`); setSaving(false); await load(); return; }
        }
      }
    }
    notify('success', `${config.title} berhasil ${editing ? 'diperbarui' : 'ditambahkan'}.`);
    setEditing(null); setFormOpen(false); await load(); setSaving(false);
  }

  async function remove(row) {
    if (!window.confirm(`Hapus "${row.title}"?`)) return;
    const { error } = await supabase.from(config.table).delete().eq('id', row.id);
    if (error) notify('error', `Gagal menghapus: ${error.message}`);
    else { notify('success', 'Data berhasil dihapus.'); await load(); }
  }

  async function toggle(row) {
    const next = !row[config.status];
    const { error } = await supabase.from(config.table).update({ [config.status]: next }).eq('id', row.id);
    if (error) notify('error', `Gagal mengubah status: ${error.message}`);
    else { notify('success', next ? 'Konten diaktifkan/diterbitkan.' : 'Konten dinonaktifkan/disembunyikan.'); await load(); }
  }

  return <section className="admin-list-panel">
    <div className="admin-module-heading"><div><h2>{config.title}</h2><p>Kelola data dan status konten yang tampil kepada pengguna.</p></div><button className="admin-primary-button" onClick={startCreate}><Plus size={17}/> Tambah</button></div>
    <div className="admin-list-toolbar"><div className="admin-search"><span>⌕</span><input placeholder="Cari berdasarkan judul..." value={search} onChange={(e) => setSearch(e.target.value)}/></div><button className="admin-refresh-button" onClick={load} title="Muat ulang"><RefreshCw size={16}/></button></div>
    {loading ? <div className="admin-empty">Memuat data...</div> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Nama</th><th>Status</th>{section !== 'quizzes' && <th>Info</th>}<th>Aksi</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.id}><td><strong>{row.title || row.scenario_title}</strong><small>{row.slug || row.category || row.description || ''}</small></td><td><span className={`admin-status ${row[config.status] ? 'published' : 'draft'}`}>{row[config.status] ? (section === 'challenges' ? 'Aktif' : 'Terbit') : (section === 'challenges' ? 'Nonaktif' : 'Draft')}</span></td>{section !== 'quizzes' && <td>{section === 'challenges' ? `${row.points} poin` : `${related.filter((item) => item.case_id === row.id).length} pilihan`}</td>}<td><div className="admin-row-actions"><button onClick={() => startEdit(row)} title="Edit"><Pencil size={16}/></button><button onClick={() => toggle(row)} title="Ubah status">{row[config.status] ? <EyeOff size={16}/> : <Eye size={16}/>}</button><button className="delete" onClick={() => remove(row)} title="Hapus"><Trash2 size={16}/></button></div></td></tr>)}</tbody></table>{!filtered.length && <div className="admin-empty">Belum ada data.</div>}</div>}
    {formOpen ? <div className="admin-modal-backdrop"><section className="admin-form-modal" role="dialog" aria-modal="true"><div className="admin-form-header"><div><span className="admin-eyebrow">PENGELOLAAN KONTEN</span><h2>{editing ? 'Edit' : 'Tambah'} {section === 'quizzes' ? 'Kuis' : section === 'simulations' ? 'Simulasi' : 'Tantangan'}</h2></div><button className="admin-close-button" onClick={() => { setEditing(null); setForm(config.defaults); setFormOpen(false); }}><X size={19}/></button></div><form onSubmit={save}><div className="admin-form-grid">{config.fields.map(([name, label, type, required]) => <label className="admin-field" key={name}>{type === 'ethics' ? <>{label}<select value={form[name] || ''} onChange={(e) => setForm((old) => ({ ...old, [name]: e.target.value }))} required={required}><option value="">Pilih nilai etika</option>{ethicsValues.map((value) => <option key={value.id} value={value.id}>{value.name}</option>)}</select></> : type === 'checkbox' ? <><input type="checkbox" name={name} checked={Boolean(form[name])} onChange={(e) => setForm((old) => ({ ...old, [name]: e.target.checked }))}/> {label}</> : <>{label}{type === 'textarea' ? <textarea rows="3" value={form[name] || ''} onChange={(e) => setForm((old) => ({ ...old, [name]: e.target.value }))} required={required}/> : <input type={type} value={form[name] ?? ''} onChange={(e) => setForm((old) => ({ ...old, [name]: e.target.value, ...(name === 'title' && section === 'simulations' && !editing ? { slug: slugify(e.target.value) } : {}) }))} required={required}/>}</>}</label>)}</div>
    {(section === 'quizzes' || section === 'simulations') && <label className="admin-field admin-json-field">{section === 'quizzes' ? 'Daftar soal (JSON)' : 'Tiga pilihan tindakan simulasi (JSON)'}<textarea rows="18" spellCheck="false" value={relatedText} onChange={(e) => setRelatedText(e.target.value)}/><small>{section === 'quizzes' ? 'Setiap soal: id (jangan ubah untuk soal lama), question, question_type (single_choice / multi_select / true_false), options berupa [{"value":"A","label":"..."}], explanation, display_order, is_published. Soal yang tidak dicantumkan tidak dihapus agar riwayat jawaban tetap aman. Kolom/kunci jawaban benar mengikuti skema dan RPC check_quiz_answer yang sudah ada di database.' : 'Isi tiga pilihan. Setiap item memerlukan choice_key, choice_text, consequence_title, consequence_text, real_life_impact, reflection_question, learning_summary, is_recommended, display_order.'}</small></label>}
    <div className="admin-form-actions"><button type="button" className="admin-secondary-button" onClick={() => { setEditing(null); setForm(config.defaults); setFormOpen(false); }}>Batal</button><button type="submit" className="admin-primary-button" disabled={saving}><Save size={16}/>{saving ? 'Menyimpan...' : 'Simpan'}</button></div></form></section></div> : null}
  </section>;
}

function UsersManager({ notify }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('profiles').select('id, full_name, username, role, is_leaderboard_hidden').order('full_name');
    if (error) notify('error', `Pengguna gagal dimuat: ${error.message}`);
    else setUsers(data || []);
    setLoading(false);
  }, [notify]);
  useEffect(() => { load(); }, [load]);
  async function toggle(user) {
    const { error } = await supabase.from('profiles').update({ is_leaderboard_hidden: !user.is_leaderboard_hidden }).eq('id', user.id);
    if (error) notify('error', `Gagal mengubah visibilitas: ${error.message}`);
    else { notify('success', user.is_leaderboard_hidden ? 'Pengguna akan ditampilkan di leaderboard.' : 'Pengguna disembunyikan dari leaderboard.'); await load(); }
  }
  return <section className="admin-list-panel"><div className="admin-module-heading"><div><h2>Manajemen Pengguna</h2><p>Sembunyikan atau tampilkan pengguna pada leaderboard. Akun dan progres tidak dihapus.</p></div><button className="admin-refresh-button" onClick={load}><RefreshCw size={16}/></button></div>{loading ? <div className="admin-empty">Memuat pengguna...</div> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Pengguna</th><th>Peran</th><th>Leaderboard</th><th>Aksi</th></tr></thead><tbody>{users.map((user) => <tr key={user.id}><td><strong>{user.full_name || user.username || 'Tanpa nama'}</strong><small>{user.username || user.id}</small></td><td>{user.role || 'user'}</td><td><span className={`admin-status ${user.is_leaderboard_hidden ? 'draft' : 'published'}`}>{user.is_leaderboard_hidden ? 'Disembunyikan' : 'Ditampilkan'}</span></td><td><button className="admin-secondary-button admin-user-toggle" onClick={() => toggle(user)} disabled={user.role === 'admin'}>{user.role === 'admin' ? 'Admin' : user.is_leaderboard_hidden ? 'Tampilkan' : 'Sembunyikan'}</button></td></tr>)}</tbody></table></div>}</section>;
}

function Admin() {
  const navigate = useNavigate();
  const [active, setActive] = useState('materials');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState({ type: '', text: '' });
  const notify = useCallback((type, text) => setNotice({ type, text }), []);
  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth?.user) { navigate('/login', { replace: true }); return; }
      const { data: profile, error } = await supabase.from('profiles').select('role').eq('id', auth.user.id).maybeSingle();
      if (error || profile?.role !== 'admin') { navigate('/dashboard', { replace: true }); return; }
      if (mounted) setLoading(false);
    })();
    return () => { mounted = false; };
  }, [navigate]);
  if (loading) return <div className="admin-loading"><ShieldCheck size={28}/><p>Memuat Panel Admin...</p></div>;
  const current = SECTIONS.find((item) => item.id === active);
  return <div className="admin-page"><header className="admin-topbar"><Link to="/dashboard" className="admin-back-link"><ArrowLeft size={17}/> Dashboard</Link><span className="admin-brand"><ShieldCheck size={20}/> EtikaKu Admin</span></header><main className="admin-main admin-dashboard-main"><section className="admin-heading"><div><span className="admin-eyebrow">PUSAT PENGELOLAAN</span><h1>Panel Admin</h1><p>Kelola seluruh konten dan pengguna EtikaKu dari satu tempat.</p></div></section>{notice.text && <div className={`admin-notice ${notice.type}`} role="status">{notice.text}<button onClick={() => setNotice({ type: '', text: '' })}><X size={16}/></button></div>}<nav className="admin-section-tabs">{SECTIONS.map((item) => { const Icon = item.icon; return <button key={item.id} className={active === item.id ? 'active' : ''} onClick={() => { setActive(item.id); setNotice({ type: '', text: '' }); }}><Icon size={17}/>{item.label}</button>; })}</nav>{active === 'materials' ? <AdminMaterials/> : active === 'users' ? <UsersManager notify={notify}/> : <GenericManager key={active} section={active} notify={notify}/>}</main></div>;
}
export default Admin;
