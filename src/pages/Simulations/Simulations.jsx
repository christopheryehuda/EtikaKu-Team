import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import EtikaNavbar from '../../components/layout/EtikaNavbar';
import {
  BookOpen, Clock3, Search, ArrowRight, Users, Scale,
  MessageCircle, Heart, Smartphone, ClipboardCheck,
  GraduationCap, Gamepad2
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import './simulations.css';


const CATEGORIES = ['Semua Kasus', 'Akademik', 'Sosial', 'Digital', 'Fasilitas Umum'];

const VALUE_STYLES = {
  'Integritas': 'integritas',
  'Tanggung Jawab': 'tanggung-jawab',
  'Keadilan': 'keadilan',
  'Toleransi': 'toleransi',
  'Kepedulian': 'kepedulian',
  'Kesadaran Moral': 'kesadaran-moral',
  'Kesopanan': 'kesopanan',
  'Kedisiplinan': 'kedisiplinan',
  'Menghargai Hak Orang Lain': 'hak-orang-lain',
};

const VALUE_ICONS = {
  'Integritas': ClipboardCheck,
  'Tanggung Jawab': Users,
  'Keadilan': Scale,
  'Toleransi': MessageCircle,
  'Kepedulian': Heart,
  'Kesadaran Moral': Smartphone,
  'Kesopanan': MessageCircle,
  'Kedisiplinan': Clock3,
  'Menghargai Hak Orang Lain': Users,
};

function CaseIllustration({ item, index }) {
  const valueName = item.ethics_values?.name || '';
  const Icon = VALUE_ICONS[valueName] || GraduationCap;
  const styleName = VALUE_STYLES[valueName] || `variant-${index % 6}`;

  return (
    <div className={`simulation-illustration illustration-${styleName}`}>
      {item.illustration_url ? (
        <img src={item.illustration_url} alt="" />
      ) : (
        <div className="illustration-artwork">
          <Icon size={58} strokeWidth={1.55} />
          <span>{valueName}</span>
        </div>
      )}
    </div>
  );
}

function Simulations() {
  const navigate = useNavigate();
  const [cases, setCases] = useState([]);
  const [activeCategory, setActiveCategory] = useState('Semua Kasus');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userName, setUserName] = useState('Pengguna');
  const [totalPoints, setTotalPoints] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function loadPage() {
      const { data: authData, error: authError } = await supabase.auth.getUser();

      if (authError || !authData?.user) {
        navigate('/login', { replace: true });
        return;
      }

      const user = authData.user;
      const name =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split('@')[0] ||
        'Pengguna';

      if (isMounted) setUserName(name.split(' ')[0]);

      const [casesResult, pointsResult] = await Promise.all([
        supabase
          .from('simulation_cases')
          .select(`
            id, category, slug, title, description, duration_minutes,
            illustration_url, display_order,
            ethics_values (name, slug)
          `)
          .eq('is_published', true)
          .order('display_order', { ascending: true })
          .order('title', { ascending: true }),
        supabase
          .from('user_point_transactions')
          .select('points')
          .eq('user_id', user.id),
      ]);

      if (!isMounted) return;

      if (casesResult.error) {
        console.error('Gagal mengambil simulasi:', casesResult.error);
        setError('Daftar simulasi belum dapat dimuat. Silakan coba kembali.');
        setCases([]);
      } else {
        setCases(casesResult.data || []);
      }

      if (pointsResult.error) {
        console.error('Gagal memuat total poin:', pointsResult.error);
        setTotalPoints(0);
      } else {
        setTotalPoints((pointsResult.data || []).reduce(
          (total, row) => total + Number(row.points || 0), 0
        ));
      }

      setLoading(false);
    }

    loadPage();
    return () => { isMounted = false; };
  }, [navigate]);

  const filteredCases = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();

    return cases.filter((item) => {
      const categoryMatch =
        activeCategory === 'Semua Kasus' || item.category === activeCategory;
      const valueName = item.ethics_values?.name || '';
      const keywordMatch =
        !keyword ||
        item.title?.toLowerCase().includes(keyword) ||
        item.description?.toLowerCase().includes(keyword) ||
        valueName.toLowerCase().includes(keyword);

      return categoryMatch && keywordMatch;
    });
  }, [cases, activeCategory, searchTerm]);

  const categoryCounts = useMemo(() => CATEGORIES.reduce((result, category) => {
    result[category] = category === 'Semua Kasus'
      ? cases.length
      : cases.filter((item) => item.category === category).length;
    return result;
  }, {}), [cases]);

  async function handleLogout() {
    const { error: logoutError } = await supabase.auth.signOut();
    if (logoutError) {
      alert(`Gagal logout: ${logoutError.message}`);
      return;
    }
    navigate('/login', { replace: true });
  }

  return (
    <div className="simulations-page">
      <EtikaNavbar
        userName={userName}
        totalPoints={totalPoints}
        onLogout={handleLogout}
      />

      <main className="simulations-main">
        <section className="simulations-hero">
          <div>
            <span className="simulations-eyebrow">BERLATIH MEMILIH YANG BAIK</span>
            <h1>Kalau kamu di posisi ini?</h1>
            <p>Jelajahi situasi sehari-hari, ambil keputusan, dan pahami dampaknya.</p>
          </div>
          <div className="simulations-hero-art">
            <div className="simulations-hero-circle">
              <Gamepad2 size={48} />
              <span>✓</span>
            </div>
          </div>
        </section>

        <section className="simulations-learning-banner">
          <div className="simulations-banner-icon"><ClipboardCheck size={25} /></div>
          <div className="simulations-banner-text">
            <h2>Di sini, setiap pilihan adalah pelajaran.</h2>
            <p>Baca situasinya <span>→</span> Pilih tindakanmu <span>→</span> Refleksikan konsekuensinya</p>
          </div>
          <div className="simulations-banner-count">
            <strong>{cases.length}</strong>
            <span>Kasus tersedia</span>
          </div>
        </section>

        <section className="simulations-list-section">
          <div className="simulations-section-heading">
            <div>
              <h2>Jelajahi Kasus Simulasi</h2>
              <p>Pilih situasi yang ingin kamu pelajari dan tentukan tindakanmu.</p>
            </div>
            <span>{filteredCases.length} kasus ditemukan</span>
          </div>

          <div className="simulations-filter-row">
            <div className="simulations-filter-buttons">
              {CATEGORIES.map((category) => (
                <button
                  type="button"
                  key={category}
                  className={`simulations-filter-button ${activeCategory === category ? 'active' : ''}`}
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                  <span>{categoryCounts[category] || 0}</span>
                </button>
              ))}
            </div>

            <label className="simulations-search">
              <Search size={18} />
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Cari kasus simulasi..."
                aria-label="Cari kasus simulasi"
              />
            </label>
          </div>

          {loading && (
            <div className="simulations-status">
              <span className="simulations-spinner" />
              <p>Memuat kasus simulasi...</p>
            </div>
          )}

          {!loading && error && (
            <div className="simulations-status simulations-error">
              <h3>Daftar simulasi belum tersedia</h3>
              <p>{error}</p>
              <button type="button" onClick={() => window.location.reload()}>Coba Lagi</button>
            </div>
          )}

          {!loading && !error && filteredCases.length === 0 && (
            <div className="simulations-status">
              <Search size={28} />
              <h3>Kasus tidak ditemukan</h3>
              <p>Coba kategori atau kata kunci lainnya.</p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('Semua Kasus');
                  setSearchTerm('');
                }}
              >
                Hapus Filter
              </button>
            </div>
          )}

          {!loading && !error && filteredCases.length > 0 && (
            <div className="simulations-cards-grid">
              {filteredCases.map((item, index) => (
                <article className="simulation-case-card" key={item.id}>
                  <CaseIllustration item={item} index={index} />
                  <div className="simulation-case-content">
                    <span className="simulation-value-name">
                      {item.ethics_values?.name || 'NILAI ETIKA'}
                    </span>
                    <h3>{item.title}</h3>
                    <p className="simulation-case-description">{item.description}</p>
                    <div className="simulation-case-meta">
                      <span><Clock3 size={14} />{item.duration_minutes || 5} menit</span>
                      <span><ClipboardCheck size={14} />3 pilihan</span>
                    </div>
                    <Link
                      to={`/simulations/${item.slug}`}
                      className="simulation-start-link"
                      aria-label={`Mulai simulasi ${item.title}`}
                    >
                      Mulai simulasi <ArrowRight size={15} />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="materials-footer">
        <Link to="/" className="materials-footer-brand">
          <span className="materials-footer-mark">
            <BookOpen size={23} strokeWidth={2.5} />
          </span>
          <strong>EtikaKu</strong>
        </Link>
        <p>© 2026 EtikaKu. Kebaikan kecil, dampak besar.</p>
      </footer>
    </div>
  );
}

export default Simulations;
