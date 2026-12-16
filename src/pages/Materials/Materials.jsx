import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EtikaNavbar from '../../components/layout/EtikaNavbar';

import {
  BookOpen, Search, Clock, ArrowRight, Home, Brain, Gamepad2, Target,
  Medal, Star, LogOut, ShieldCheck, Handshake, MessageCircle,
  CalendarCheck, Scale, HeartHandshake, Users, Award
} from 'lucide-react';

import { supabase } from '../../lib/supabase';
import './materials.css';

function Materials() {
  const [search, setSearch] = useState('');
  const [userName, setUserName] = useState('Pengguna');
  const [totalPoints, setTotalPoints] = useState(null);
  const [ethicsValues, setEthicsValues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // MENGAMBIL 9 NILAI ETIKA DAN RINGKASAN PROGRESS DARI SUPABASE
  useEffect(() => {
    let isMounted = true;

    const loadEthicsValues = async () => {
      setLoading(true);
      setLoadError('');

      const { data: valuesData, error: valuesError } = await supabase
        .from('ethics_values')
        .select('id, name, slug, description, display_order')
        .order('display_order', { ascending: true });

      if (!isMounted) return;

      if (valuesError) {
        console.error('Gagal mengambil nilai etika:', valuesError);
        setLoadError(valuesError.message);
        setEthicsValues([]);
        setLoading(false);
        return;
      }

      const { data: materialsData, error: materialsError } = await supabase
        .from('materials')
        .select('id, ethics_value_id')
        .eq('is_published', true);

      if (!isMounted) return;

      if (materialsError) {
        console.error('Gagal mengambil jumlah materi:', materialsError);
        setLoadError(materialsError.message);
        setLoading(false);
        return;
      }

      const { data: userData } = await supabase.auth.getUser();
      let completedRows = [];

      if (userData?.user) {
        const { data: progressData, error: progressError } = await supabase
          .from('material_progress')
          .select('material_id')
          .eq('user_id', userData.user.id);

        if (progressError) {
          console.warn('Progress belum dapat dimuat:', progressError.message);
        } else {
          completedRows = progressData || [];
        }
      }

      const completedIds = new Set(completedRows.map((row) => row.material_id));
      const valuesWithStats = (valuesData || []).map((value, index) => {
        const valueMaterials = (materialsData || []).filter(
          (item) => item.ethics_value_id === value.id
        );
        const completedCount = valueMaterials.filter((item) =>
          completedIds.has(item.id)
        ).length;

        return {
          ...value,
          materialCount: valueMaterials.length,
          completedCount,
          color: ['teal', 'purple', 'orange', 'green', 'pink'][index % 5]
        };
      });

      setEthicsValues(valuesWithStats);
      setLoading(false);
    };

    loadEthicsValues();
    return () => { isMounted = false; };
  }, []);

  // MENGAMBIL NAMA PENGGUNA DAN TOTAL POIN DARI SUPABASE
  useEffect(() => {
    let isMounted = true;

    const loadUserAndPoints = async () => {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data?.user) {
        if (isMounted) setTotalPoints(0);
        return;
      }

      const name =
        data.user.user_metadata?.full_name ||
        data.user.user_metadata?.name ||
        data.user.email?.split('@')[0];

      if (name && isMounted) setUserName(name.split(' ')[0]);

      const { data: pointRows, error: pointsError } = await supabase
        .from('user_point_transactions')
        .select('points')
        .eq('user_id', data.user.id);

      if (!isMounted) return;

      if (pointsError) {
        console.error('Gagal mengambil total poin:', pointsError);
        setTotalPoints(0);
        return;
      }

      setTotalPoints((pointRows || []).reduce(
        (sum, row) => sum + Number(row.points || 0), 0
      ));
    };

    loadUserAndPoints();
    return () => { isMounted = false; };
  }, []);

  const filteredValues = ethicsValues.filter((value) => {
    const keyword = search.trim().toLowerCase();
    return (
      value.name.toLowerCase().includes(keyword) ||
      (value.description || '').toLowerCase().includes(keyword)
    );
  });

  const totalLessons = ethicsValues.reduce(
    (total, value) => total + value.materialCount, 0
  );
  const totalCompleted = ethicsValues.reduce(
    (total, value) => total + value.completedCount, 0
  );

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      alert('Gagal logout: ' + error.message);
      return;
    }
    window.location.href = '/login';
  };



  return (
    <div className="materials-page">
      <EtikaNavbar
        userName={userName}
        totalPoints={totalPoints ?? 0}
        onLogout={handleLogout}
      />

      <main className="materials-main">
        <section className="materials-header">
          <div className="materials-heading-text">
            <span className="materials-label">RUANG BELAJAR ETIKAKU</span>
            <h1>Bangun Karakter Melalui 9 Nilai Etika.</h1>
            <p>
              Pelajari sembilan nilai utama yang membantu membentuk karakter
              positif dan menerapkannya dalam kehidupan sehari-hari.
            </p>
          </div>
          <div className="materials-header-illustration">
            <div className="materials-illustration-circle">
              <BookOpen size={48} />
              <span>✦</span>
            </div>
          </div>
        </section>

        <section className="materials-summary">
          <div className="summary-icon"><ShieldCheck size={25} /></div>
          <div className="summary-text">
            <h2>Mulai Perjalanan Etikamu!</h2>
            <p>
              {ethicsValues.length} nilai etika dengan {totalLessons} materi
              pembelajaran tersedia untuk dipelajari.
            </p>
          </div>
          <div className="summary-count">
            <strong>{totalCompleted}/{totalLessons}</strong>
            <span>Materi Selesai</span>
          </div>
        </section>

        <section className="materials-content">
          <div className="materials-heading">
            <div>
              <h2>Jelajahi 9 Nilai Etika</h2>
              <p>Pilih nilai etika untuk melihat daftar pembelajarannya.</p>
            </div>
            <span className="materials-result-count">{filteredValues.length} nilai ditemukan</span>
          </div>

          <div className="materials-search">
            <Search size={19} />
            <input
              type="text"
              placeholder="Cari nilai etika..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {search && (
              <button className="clear-search" onClick={() => setSearch('')} aria-label="Hapus pencarian">×</button>
            )}
          </div>

          {loading && <p className="materials-result-count materials-loading">Memuat nilai etika dari database...</p>}

          {!loading && loadError && (
            <div className="materials-empty">
              <h3>Nilai etika belum dapat dimuat</h3>
              <p>Terjadi kendala saat mengambil data dari Supabase: {loadError}</p>
            </div>
          )}

          {!loading && !loadError && (
            <div className="ethics-value-grid">
              {filteredValues.map((value, index) => {
                const iconComponents = [
                  Handshake, MessageCircle, CalendarCheck, Users, Scale,
                  HeartHandshake, ShieldCheck, Brain, Award
                ];
                const ValueIcon = iconComponents[index % iconComponents.length];
                const percentage = value.materialCount
                  ? Math.round((value.completedCount / value.materialCount) * 100)
                  : 0;

                return (
                  <article className="ethics-value-card" key={value.id}>
                    <div className="ethics-value-card-top">
                      <div className={`ethics-value-icon ${value.color}`}><ValueIcon size={25} /></div>
                      <span className="ethics-value-number">Nilai {String(index + 1).padStart(2, '0')}</span>
                    </div>
                    <h3>{value.name}</h3>
                    <p className="ethics-value-description">
                      {value.description || `Pelajari dan terapkan nilai ${value.name.toLowerCase()} dalam kehidupan sehari-hari.`}
                    </p>
                    <div className="ethics-value-stats">
                      <span><BookOpen size={14} />{value.materialCount} pembelajaran</span>
                      <span>{value.completedCount} selesai</span>
                    </div>
                    <div className="ethics-value-progress">
                      <div className="ethics-value-progress-track"><span style={{ width: `${percentage}%` }} /></div>
                      <small>{percentage}%</small>
                    </div>
                    <Link to={`/materials/nilai/${value.slug}`} className="material-button">
                      Lihat Pembelajaran <ArrowRight size={16} />
                    </Link>
                  </article>
                );
              })}
            </div>
          )}

          {!loading && !loadError && filteredValues.length === 0 && (
            <div className="materials-empty">
              <div className="empty-material-icon"><BookOpen size={32} /></div>
              <h3>Nilai etika tidak ditemukan</h3>
              <p>Coba gunakan kata kunci pencarian lain.</p>
              <button onClick={() => setSearch('')}>Tampilkan Semua Nilai</button>
            </div>
          )}
        </section>
      </main>

      <footer className="materials-footer">
        <Link to="/" className="materials-footer-brand">
          <span className="materials-footer-mark"><BookOpen size={23} strokeWidth={2.5} /></span>
          <strong>EtikaKu</strong>
        </Link>
        <p>© 2026 EtikaKu. Kebaikan kecil, dampak besar.</p>
      </footer>
    </div>
  );
}

export default Materials;
