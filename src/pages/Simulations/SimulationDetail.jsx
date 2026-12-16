import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, CheckCircle2, AlertCircle, Clock3,
  ClipboardCheck, Lightbulb, RotateCcw, BookOpen
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import EtikaNavbar from '../../components/layout/EtikaNavbar';
import './simulation-detail.css';

function SimulationDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [caseData, setCaseData] = useState(null);
  const [choices, setChoices] = useState([]);
  const [selectedChoice, setSelectedChoice] = useState('');
  const [userName, setUserName] = useState('Pengguna');
  const [totalPoints, setTotalPoints] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showConsequence, setShowConsequence] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadSimulation() {
      setLoading(true);
      setError('');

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

      const [caseResult, pointsResult] = await Promise.all([
        supabase
          .from('simulation_cases')
          .select(`
            id, category, slug, title, description, duration_minutes,
            illustration_url, ethics_values (name, slug)
          `)
          .eq('slug', slug)
          .eq('is_published', true)
          .single(),
        supabase
          .from('user_point_transactions')
          .select('points')
          .eq('user_id', user.id),
      ]);

      if (!isMounted) return;

      if (caseResult.error || !caseResult.data) {
        console.error('Gagal memuat detail simulasi:', caseResult.error);
        setError('Kasus simulasi tidak ditemukan atau belum dipublikasikan.');
        setLoading(false);
        return;
      }

      const choiceResult = await supabase
        .from('simulation_choices')
        .select(`
          id, choice_key, choice_text, consequence_title, consequence_text,
          real_life_impact, reflection_question, learning_summary,
          is_recommended, display_order
        `)
        .eq('case_id', caseResult.data.id)
        .order('display_order', { ascending: true });

      if (!isMounted) return;

      if (choiceResult.error) {
        console.error('Gagal memuat pilihan simulasi:', choiceResult.error);
        setError('Pilihan tindakan belum dapat dimuat. Periksa pengaturan tabel simulation_choices.');
      } else if ((choiceResult.data || []).length !== 3) {
        setError('Kasus ini belum memiliki tiga pilihan tindakan yang lengkap.');
      } else {
        setCaseData(caseResult.data);
        setChoices(choiceResult.data || []);
      }

      if (!pointsResult.error) {
        setTotalPoints((pointsResult.data || []).reduce(
          (total, row) => total + Number(row.points || 0), 0
        ));
      }

      setLoading(false);
    }

    loadSimulation();
    return () => { isMounted = false; };
  }, [slug, navigate]);

  const selectedChoiceData = useMemo(
    () => choices.find((choice) => choice.id === selectedChoice),
    [choices, selectedChoice]
  );

  async function handleLogout() {
    const { error: logoutError } = await supabase.auth.signOut();
    if (logoutError) {
      alert(`Gagal logout: ${logoutError.message}`);
      return;
    }
    navigate('/login', { replace: true });
  }

  function handleChangeChoice() {
    setShowConsequence(false);
    setSelectedChoice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (loading) {
    return (
      <div className="simulations-page">
        <EtikaNavbar userName={userName} totalPoints={totalPoints} isAuthenticated />
        <div className="simulation-detail-status">
          <span className="simulation-detail-spinner" />
          <p>Memuat detail simulasi...</p>
        </div>
      </div>
    );
  }

  if (error || !caseData) {
    return (
      <div className="simulations-page">
        <EtikaNavbar
          userName={userName}
          totalPoints={totalPoints}
          onLogout={handleLogout}
          isAuthenticated
        />
        <main className="simulations-main">
          <div className="simulation-detail-status simulation-detail-error">
            <AlertCircle size={30} />
            <h3>Simulasi belum dapat dibuka</h3>
            <p>{error || 'Data simulasi tidak tersedia.'}</p>
            <Link to="/simulations" className="simulation-detail-button">
              <ArrowLeft size={15} /> Kembali ke daftar simulasi
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="simulations-page">
      <EtikaNavbar
        userName={userName}
        totalPoints={totalPoints}
        onLogout={handleLogout}
        isAuthenticated
      />

      <main className="simulations-main simulation-detail-main">
        <Link to="/simulations" className="simulation-detail-back">
          <ArrowLeft size={15} />
          Kembali ke daftar simulasi
        </Link>

        <section className="simulations-hero simulation-detail-hero">
          <div>
            <span className="simulations-eyebrow">BERLATIH MEMILIH YANG BAIK</span>
            <h1>{caseData.title}</h1>
            <p>
              Baca situasinya dengan saksama, tentukan tindakanmu, dan pahami
              dampak dari keputusan yang kamu ambil.
            </p>
            <div className="simulation-detail-meta">
              <span>{caseData.category}</span>
              <span>{caseData.ethics_values?.name || 'Nilai Etika'}</span>
              <span><Clock3 size={13} /> {caseData.duration_minutes || 5} menit</span>
            </div>
          </div>
          <div className="simulations-hero-art">
            {caseData.illustration_url ? (
              <img src={caseData.illustration_url} alt="" />
            ) : (
              <div className="simulations-hero-circle">
                <Lightbulb size={48} />
                <span>✓</span>
              </div>
            )}
          </div>
        </section>

        <section className="simulations-learning-banner simulation-detail-intro">
          <div className="simulations-banner-icon">
            <ClipboardCheck size={25} />
          </div>
          <div className="simulations-banner-text">
            <h2>Setiap pilihan memiliki konsekuensi.</h2>
            <p>Pahami situasi <span>→</span> Tentukan tindakan <span>→</span> Refleksikan dampaknya</p>
          </div>
          <div className="simulations-banner-count">
            <strong>3</strong>
            <span>Pilihan tindakan</span>
          </div>
        </section>

        <section className="simulation-detail-section">
          <div className="simulation-detail-section-heading">
            <div>
              <span className="simulations-eyebrow">SITUASI YANG DIHADAPI</span>
              <h2>Bayangkan kamu berada di posisi ini</h2>
            </div>
          </div>

          <article className="simulation-story-card">
            <div className="simulation-story-icon"><Lightbulb size={23} /></div>
            <div className="simulation-story-content">
              <h3>{caseData.title}</h3>
              <p>{caseData.description || 'Bacalah situasi ini dengan saksama sebelum menentukan tindakan.'}</p>
              <div className="simulation-story-value">
                Nilai etika: <strong>{caseData.ethics_values?.name || 'Etika'}</strong>
              </div>
            </div>
          </article>
        </section>

        {!showConsequence ? (
          <section className="simulation-detail-section">
            <div className="simulation-detail-section-heading">
              <div>
                <span className="simulations-eyebrow">TENTUKAN PILIHAN</span>
                <h2>Apa yang akan kamu lakukan?</h2>
                <p>Pilih satu tindakan yang menurutmu paling tepat.</p>
              </div>
            </div>

            <div className="simulation-choice-list">
              {choices.map((choice) => (
                <button
                  type="button"
                  key={choice.id}
                  className={`simulation-choice-card ${selectedChoice === choice.id ? 'selected' : ''}`}
                  onClick={() => setSelectedChoice(choice.id)}
                  aria-pressed={selectedChoice === choice.id}
                >
                  <span className="simulation-choice-key">{choice.choice_key}</span>
                  <span className="simulation-choice-copy">{choice.choice_text}</span>
                  <span className="simulation-choice-check">
                    {selectedChoice === choice.id && <CheckCircle2 size={20} />}
                  </span>
                </button>
              ))}
            </div>

            <button
              type="button"
              className="simulation-detail-button simulation-detail-submit"
              disabled={!selectedChoice}
              onClick={() => setShowConsequence(true)}
            >
              Lihat Konsekuensi <ArrowRight size={16} />
            </button>
          </section>
        ) : (
          <section className="simulation-detail-section">
            <div className="simulation-detail-section-heading">
              <div>
                <span className="simulations-eyebrow">HASIL PILIHANMU</span>
                <h2>Pelajari dampak keputusanmu</h2>
                <p>Setiap keputusan memberi kita kesempatan untuk belajar.</p>
              </div>
            </div>

            <article className="simulation-result-card">
              <div className="simulation-result-title">
                <span className="simulation-result-icon"><CheckCircle2 size={22} /></span>
                <div>
                  <small>PILIHAN {selectedChoiceData.choice_key}</small>
                  <h3>{selectedChoiceData.consequence_title}</h3>
                </div>
              </div>

              <div className="simulation-picked-choice">
                <span>Tindakan yang dipilih</span>
                <p>{selectedChoiceData.choice_text}</p>
              </div>

              <div className="simulation-result-block">
                <h4>Konsekuensi tindakan</h4>
                <p>{selectedChoiceData.consequence_text}</p>
              </div>

              {selectedChoiceData.real_life_impact && (
                <div className="simulation-result-block">
                  <h4>Dampak dalam kehidupan nyata</h4>
                  <p>{selectedChoiceData.real_life_impact}</p>
                </div>
              )}

              {selectedChoiceData.reflection_question && (
                <div className="simulation-reflection">
                  <span><Lightbulb size={16} /> PERTANYAAN REFLEKSI</span>
                  <p>{selectedChoiceData.reflection_question}</p>
                </div>
              )}

              {selectedChoiceData.learning_summary && (
                <div className="simulation-learning-summary">
                  <CheckCircle2 size={18} />
                  <p>{selectedChoiceData.learning_summary}</p>
                </div>
              )}

              {selectedChoiceData.is_recommended && (
                <div className="simulation-recommended-note">
                  <CheckCircle2 size={17} />
                  Pilihan ini ditandai sebagai tindakan yang direkomendasikan.
                </div>
              )}

              <div className="simulation-result-actions">
                <button type="button" className="simulation-detail-outline" onClick={handleChangeChoice}>
                  <RotateCcw size={15} /> Pilih tindakan lain
                </button>
                <Link to="/simulations" className="simulation-detail-button">
                  Selesai <ArrowRight size={15} />
                </Link>
              </div>
            </article>
          </section>
        )}
      </main>

      <footer className="materials-footer">
        <Link to="/dashboard" className="materials-footer-brand">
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

export default SimulationDetail;
