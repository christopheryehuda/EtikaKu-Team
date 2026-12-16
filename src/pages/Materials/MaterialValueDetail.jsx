import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  BookOpen,
  ArrowLeft,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

import { supabase } from '../../lib/supabase';
import './material-value.css';

function MaterialValueDetail() {
  const { valueSlug } = useParams();
  const [value, setValue] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadValueLessons = async () => {
      setLoading(true);
      setErrorMessage('');

      const { data: valueData, error: valueError } = await supabase
        .from('ethics_values')
        .select('id, name, slug, description, display_order')
        .eq('slug', valueSlug)
        .maybeSingle();

      if (!isMounted) return;

      if (valueError || !valueData) {
        setErrorMessage(valueError?.message || 'Nilai etika tidak ditemukan.');
        setValue(null);
        setLessons([]);
        setLoading(false);
        return;
      }

      const { data: lessonData, error: lessonError } = await supabase
        .from('materials')
        .select('id, title, slug, description, duration_minutes, display_order')
        .eq('ethics_value_id', valueData.id)
        .eq('is_published', true)
        .order('display_order', { ascending: true });

      if (!isMounted) return;

      if (lessonError) {
        setErrorMessage(lessonError.message);
        setValue(valueData);
        setLessons([]);
        setLoading(false);
        return;
      }

      const { data: userData } = await supabase.auth.getUser();
      let progressRows = [];

      if (userData?.user && lessonData?.length) {
        const { data: progressData, error: progressError } = await supabase
          .from('material_progress')
          .select('material_id')
          .eq('user_id', userData.user.id)
          .in('material_id', lessonData.map((lesson) => lesson.id));

        if (progressError) {
          console.warn('Progress belum dapat dimuat:', progressError.message);
        } else {
          progressRows = progressData || [];
        }
      }

      if (!isMounted) return;

      const completedIds = new Set(progressRows.map((row) => row.material_id));
      setValue(valueData);
      setLessons(
        (lessonData || []).map((lesson) => ({
          ...lesson,
          isCompleted: completedIds.has(lesson.id)
        }))
      );
      setLoading(false);
    };

    loadValueLessons();

    return () => {
      isMounted = false;
    };
  }, [valueSlug]);

  const completedCount = lessons.filter((lesson) => lesson.isCompleted).length;
  const percentage = lessons.length
    ? Math.round((completedCount / lessons.length) * 100)
    : 0;

  if (loading) {
    return (
      <div className="material-value-page">
        <div className="material-value-state">
          <BookOpen size={30} />
          <p>Memuat pembelajaran...</p>
        </div>
      </div>
    );
  }

  if (errorMessage || !value) {
    return (
      <div className="material-value-page">
        <div className="material-value-state">
          <AlertCircle size={32} />
          <h2>Nilai etika tidak dapat ditampilkan</h2>
          <p>{errorMessage}</p>
          <Link to="/materials" className="value-back-link">
            <ArrowLeft size={16} /> Kembali ke 9 Nilai Etika
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="material-value-page">
      <header className="material-value-navbar">
        <Link to="/" className="material-value-brand">
          <span><BookOpen size={21} /></span>
          EtikaKu
        </Link>
        <Link to="/materials" className="value-back-link">
          <ArrowLeft size={16} /> 9 Nilai Etika
        </Link>
      </header>

      <main className="material-value-main">
        <div className="value-breadcrumb">
          <Link to="/materials">Materi</Link>
          <span>/</span>
          <strong>{value.name}</strong>
        </div>

        <section className="value-hero">
          <span className="value-eyebrow">NILAI ETIKA ETIKAKU</span>
          <h1>{value.name}</h1>
          <p>
            {value.description ||
              `Pelajari ${value.name.toLowerCase()} melalui ${lessons.length} pembelajaran yang dapat diterapkan dalam kehidupan sehari-hari.`}
          </p>
        </section>

        <section className="value-progress-card">
          <div>
            <h2>Progress Pembelajaran</h2>
            <p>{completedCount} dari {lessons.length} pembelajaran telah selesai.</p>
          </div>
          <strong>{percentage}%</strong>
          <div className="value-progress-track">
            <span style={{ width: `${percentage}%` }} />
          </div>
        </section>

        <section className="value-lessons-section">
          <div className="value-lessons-heading">
            <div>
              <h2>Daftar Pembelajaran</h2>
              <p>Pelajari setiap materi secara berurutan.</p>
            </div>
            <span>{lessons.length} materi</span>
          </div>

          {lessons.length === 0 ? (
            <div className="material-value-empty">
              <BookOpen size={30} />
              <h3>Belum ada pembelajaran</h3>
              <p>Materi untuk nilai etika ini belum ditambahkan.</p>
            </div>
          ) : (
            <div className="value-lessons-list">
              {lessons.map((lesson, index) => (
                <article className="value-lesson-row" key={lesson.id}>
                  <div className="value-lesson-number">
                    {String(index + 1).padStart(2, '0')}
                  </div>
                  <div className="value-lesson-info">
                    <h3>{lesson.title}</h3>
                    <p>{lesson.description}</p>
                    <span><Clock size={13} /> {lesson.duration_minutes || 10} menit</span>
                  </div>
                  {lesson.isCompleted ? (
                    <span className="value-lesson-completed">
                      <CheckCircle2 size={16} /> Selesai
                    </span>
                  ) : null}
                  <Link
                    to={`/materials/${lesson.slug}`}
                    className="value-lesson-open"
                    aria-label={`Pelajari ${lesson.title}`}
                  >
                    Pelajari <ArrowRight size={15} />
                  </Link>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="material-value-footer">
        <strong>EtikaKu</strong>
        <span>© 2026 EtikaKu. Kebaikan kecil, dampak besar.</span>
      </footer>
    </div>
  );
}

export default MaterialValueDetail;
