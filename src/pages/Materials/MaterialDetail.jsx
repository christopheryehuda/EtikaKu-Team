import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  BookOpen,
  ArrowLeft,
  ArrowRight,
  Clock,
  CheckCircle2,
  Lightbulb,
  HeartHandshake,
  AlertCircle
} from 'lucide-react';

import { supabase } from '../../lib/supabase';
import './material-detail.css';

function renderTextOrList(value) {
  if (Array.isArray(value)) {
    return (
      <ul className="detail-list">
        {value.map((item, index) => (
          <li key={index}>{typeof item === 'string' ? item : JSON.stringify(item)}</li>
        ))}
      </ul>
    );
  }

  if (value && typeof value === 'object') {
    return (
      <ul className="detail-list">
        {Object.entries(value).map(([key, item]) => (
          <li key={key}>
            <strong>{key.replaceAll('_', ' ')}:</strong>{' '}
            {typeof item === 'string' ? item : JSON.stringify(item)}
          </li>
        ))}
      </ul>
    );
  }

  return <p>{value || 'Konten untuk bagian ini belum tersedia.'}</p>;
}

function MaterialDetail() {
  const { slug } = useParams();
  const [material, setMaterial] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [progressLoading, setProgressLoading] = useState(true);
  const [savingProgress, setSavingProgress] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [progressMessage, setProgressMessage] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadMaterial = async () => {
      setLoading(true);
      setErrorMessage('');

      const currentSlug = (slug || '').trim();

      if (!currentSlug) {
        setErrorMessage('Slug materi tidak ditemukan pada alamat halaman.');
        setMaterial(null);
        setLoading(false);
        return;
      }

      // Ambil materi terlebih dahulu tanpa relasi kategori.
      const { data, error } = await supabase
        .from('materials')
        .select('id, title, slug, description, duration_minutes, content, display_order, ethics_value_id')
        .eq('slug', currentSlug)
        .eq('is_published', true)
        .limit(1)
        .maybeSingle();

      if (!isMounted) return;

      if (error) {
        console.error('Gagal mengambil detail materi:', error);
        setErrorMessage(`Gagal mengambil materi: ${error.message}`);
        setMaterial(null);
        setLoading(false);
        return;
      }

      if (!data) {
        console.error('Materi tidak ditemukan untuk slug:', currentSlug);
        setErrorMessage(`Materi dengan slug "${currentSlug}" tidak ditemukan atau belum diterbitkan.`);
        setMaterial(null);
        setLoading(false);
        return;
      }

      // Ambil nama kategori secara terpisah agar query materi tidak
      // bergantung pada relasi foreign key saat mengambil data utama.
      let categoryName = 'Nilai Etika';

      if (data.ethics_value_id) {
        const { data: categoryData, error: categoryError } = await supabase
          .from('ethics_values')
          .select('name')
          .eq('id', data.ethics_value_id)
          .maybeSingle();

        if (categoryError) {
          console.warn('Kategori materi tidak dapat dimuat:', categoryError.message);
        } else if (categoryData?.name) {
          categoryName = categoryData.name;
        }
      }

      if (!isMounted) return;

      setMaterial({
        ...data,
        ethics_values: { name: categoryName }
      });
      setLoading(false);
    };

    loadMaterial();

    return () => {
      isMounted = false;
    };
  }, [slug]);

  // Catat materi terakhir yang dibuka pengguna untuk fitur Lanjutkan Belajar.
  // Aktivitas ini terpisah dari material_progress (materi yang sudah selesai).
  useEffect(() => {
    let isMounted = true;

    const saveLastViewedMaterial = async () => {
      if (!material?.id) return;

      const { data: userData, error: userError } = await supabase.auth.getUser();

      if (!isMounted || userError || !userData?.user) return;

      const { error: activityError } = await supabase
        .from('user_material_activity')
        .upsert(
          {
            user_id: userData.user.id,
            material_id: material.id,
            last_viewed_at: new Date().toISOString()
          },
          { onConflict: 'user_id,material_id' }
        );

      if (activityError) {
        console.warn('Aktivitas materi belum dapat disimpan:', activityError.message);
      }
    };

    saveLastViewedMaterial();

    return () => {
      isMounted = false;
    };
  }, [material?.id]);

  // Periksa apakah pengguna sudah menyelesaikan materi ini.
  useEffect(() => {
    let isMounted = true;

    const loadProgress = async () => {
      if (!material?.id) return;

      setProgressLoading(true);
      setProgressMessage('');

      const { data: userData, error: userError } = await supabase.auth.getUser();

      if (!isMounted) return;

      if (userError || !userData?.user) {
        setIsCompleted(false);
        setProgressMessage('Silakan login untuk menyimpan progress pembelajaran.');
        setProgressLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('material_progress')
        .select('id, completed_at')
        .eq('user_id', userData.user.id)
        .eq('material_id', material.id)
        .maybeSingle();

      if (!isMounted) return;

      if (error) {
        console.error('Gagal memeriksa progress:', error);
        setProgressMessage(`Progress belum dapat diperiksa: ${error.message}`);
        setIsCompleted(false);
      } else {
        setIsCompleted(Boolean(data));
      }

      setProgressLoading(false);
    };

    loadProgress();

    return () => {
      isMounted = false;
    };
  }, [material?.id]);

  const handleCompleteMaterial = async () => {
    if (!material?.id || savingProgress || isCompleted) return;

    setSavingProgress(true);
    setProgressMessage('');

    const { data: userData, error: userError } = await supabase.auth.getUser();

    if (userError || !userData?.user) {
      setProgressMessage('Kamu harus login terlebih dahulu untuk menyimpan progress.');
      setSavingProgress(false);
      return;
    }

    const { error } = await supabase
      .from('material_progress')
      .upsert(
        {
          user_id: userData.user.id,
          material_id: material.id,
          completed_at: new Date().toISOString()
        },
        { onConflict: 'user_id,material_id' }
      );

    if (error) {
      console.error('Gagal menyimpan progress:', error);
      setProgressMessage(`Progress gagal disimpan: ${error.message}`);
    } else {
      setIsCompleted(true);
      setProgressMessage('Hebat! Progress pembelajaran berhasil disimpan.');
    }

    setSavingProgress(false);
  };

  const content = useMemo(() => material?.content || {}, [material]);

  const ethicsValue = Array.isArray(material?.ethics_values)
    ? material.ethics_values[0]
    : material?.ethics_values;

  if (loading) {
    return (
      <div className="material-detail-page">
        <div className="detail-state">
          <BookOpen size={30} />
          <p>Memuat materi...</p>
        </div>
      </div>
    );
  }

  if (errorMessage || !material) {
    return (
      <div className="material-detail-page">
        <div className="detail-state detail-state-error">
          <AlertCircle size={32} />
          <h2>Materi tidak dapat ditampilkan</h2>
          <p>{errorMessage || 'Materi yang kamu cari tidak tersedia.'}</p>
          <Link to="/materials" className="detail-back-button">
            <ArrowLeft size={16} />
            Kembali ke daftar materi
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="material-detail-page">
      <header className="detail-navbar">
        <Link to="/" className="detail-brand">
          <span className="detail-brand-mark">
            <BookOpen size={21} strokeWidth={2.5} />
          </span>
          <span>EtikaKu</span>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link to="/simulations" className="detail-nav-back">
            Simulasi
          </Link>
          <Link to="/materials" className="detail-nav-back">
            <ArrowLeft size={16} />
            Daftar Materi
          </Link>
        </div>
      </header>

      <main className="detail-main">
        <div className="detail-breadcrumb">
          <Link to="/materials">Materi</Link>
          <span>/</span>
          <span>{ethicsValue?.name || 'Nilai Etika'}</span>
          <span>/</span>
          <span className="detail-breadcrumb-current">{material.title}</span>
        </div>

        <section className="detail-hero">
          <span className="detail-eyebrow">
            {ethicsValue?.name || 'Materi Etika'}
          </span>
          <h1>{material.title}</h1>
          <p>{material.description}</p>
          <div className="detail-meta">
            <span>
              <Clock size={16} />
              {material.duration_minutes || 10} menit membaca
            </span>
            <span>
              <BookOpen size={16} />
              Materi pembelajaran
            </span>
          </div>
        </section>

        <div className="detail-layout">
          <article className="detail-article">
            <section className="detail-section" id="tujuan">
              <div className="detail-section-heading">
                <span className="detail-section-icon">
                  <CheckCircle2 size={19} />
                </span>
                <h2>Tujuan Pembelajaran</h2>
              </div>
              {renderTextOrList(content.goal)}
            </section>

            <section className="detail-section" id="pendahuluan">
              <div className="detail-section-heading">
                <span className="detail-section-icon">
                  <BookOpen size={19} />
                </span>
                <h2>Pendahuluan</h2>
              </div>
              {renderTextOrList(content.introduction)}
            </section>

            <section className="detail-section detail-situation" id="situasi">
              <div className="detail-section-heading">
                <span className="detail-section-icon">
                  <Lightbulb size={19} />
                </span>
                <h2>Contoh Situasi</h2>
              </div>
              {renderTextOrList(content.situation)}
            </section>

            <section className="detail-section" id="perilaku-baik">
              <div className="detail-section-heading">
                <span className="detail-section-icon detail-icon-good">
                  <CheckCircle2 size={19} />
                </span>
                <h2>Perilaku yang Baik</h2>
              </div>
              {renderTextOrList(content.good)}
            </section>

            <section className="detail-section" id="perilaku-kurang-tepat">
              <div className="detail-section-heading">
                <span className="detail-section-icon detail-icon-warning">
                  <AlertCircle size={19} />
                </span>
                <h2>Perilaku yang Kurang Tepat</h2>
              </div>
              {renderTextOrList(content.bad)}
            </section>

            <section className="detail-section detail-impact" id="dampak">
              <div className="detail-section-heading">
                <span className="detail-section-icon">
                  <HeartHandshake size={19} />
                </span>
                <h2>{content.impact_title || 'Dampak dari Tindakan'}</h2>
              </div>
              {renderTextOrList(content.impact)}
            </section>

            <section className="detail-section" id="penerapan">
              <div className="detail-section-heading">
                <span className="detail-section-icon">
                  <CheckCircle2 size={19} />
                </span>
                <h2>Cara Menerapkan</h2>
              </div>
              {renderTextOrList(content.practices)}
            </section>

            <section className="detail-progress-panel">
              <div className="detail-progress-copy">
                <span className={`detail-progress-icon ${isCompleted ? 'is-completed' : ''}`}>
                  <CheckCircle2 size={21} />
                </span>
                <div>
                  <h2>{isCompleted ? 'Materi Sudah Selesai!' : 'Sudah selesai mempelajari materi ini?'}</h2>
                  <p>
                    {isCompleted
                      ? 'Progress pembelajaranmu sudah tercatat.'
                      : 'Tandai materi ini selesai agar progress belajarmu tersimpan.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                className={`detail-complete-button ${isCompleted ? 'completed' : ''}`}
                onClick={handleCompleteMaterial}
                disabled={progressLoading || savingProgress || isCompleted}
              >
                {progressLoading
                  ? 'Memeriksa progress...'
                  : savingProgress
                    ? 'Menyimpan...'
                    : isCompleted
                      ? 'Materi Selesai'
                      : 'Tandai sebagai Selesai'}
                {isCompleted && <CheckCircle2 size={17} />}
              </button>

              {progressMessage && (
                <p className={`detail-progress-message ${isCompleted ? 'success' : ''}`}>
                  {progressMessage}
                </p>
              )}
            </section>

            <div className="detail-bottom-navigation">
              <Link to="/materials" className="detail-back-button">
                <ArrowLeft size={16} />
                Kembali ke Materi
              </Link>
              <span>Terus bangun kebiasaan baik setiap hari.</span>
            </div>
          </article>

          <aside className="detail-sidebar">
            <div className="detail-sidebar-card">
              <h3>Daftar Isi</h3>
              <a href="#tujuan">Tujuan Pembelajaran</a>
              <a href="#pendahuluan">Pendahuluan</a>
              <a href="#situasi">Contoh Situasi</a>
              <a href="#perilaku-baik">Perilaku yang Baik</a>
              <a href="#perilaku-kurang-tepat">Perilaku yang Kurang Tepat</a>
              <a href="#dampak">Dampak dari Tindakan</a>
              <a href="#penerapan">Cara Menerapkan</a>
            </div>

            <div className="detail-sidebar-note">
              <Lightbulb size={21} />
              <h3>Ingat!</h3>
              <p>Memahami nilai etika adalah langkah awal. Terapkan dalam tindakan sehari-hari.</p>
            </div>
          </aside>
        </div>
      </main>

      <footer className="detail-footer">
        <Link to="/" className="detail-footer-brand">
          <span className="detail-brand-mark">
            <BookOpen size={20} />
          </span>
          <strong>EtikaKu</strong>
        </Link>
        <p>© 2026 EtikaKu. Kebaikan kecil, dampak besar.</p>
      </footer>
    </div>
  );
}

export default MaterialDetail;
