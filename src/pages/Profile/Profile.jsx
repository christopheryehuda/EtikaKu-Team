import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  LoaderCircle,
  Save,
  UserRound,
  BookOpen,
  Brain,
  Award,
  Star,
  ImagePlus,
  AlertCircle,
} from 'lucide-react';
import EtikaNavbar from '../../components/layout/EtikaNavbar';
import { supabase } from '../../lib/supabase';
import './profile.css';

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function Profile() {
  const navigate = useNavigate();
  const [authUser, setAuthUser] = useState(null);
  const [profile, setProfile] = useState({
    full_name: '',
    username: '',
    avatar_url: '',
  });
  const [email, setEmail] = useState('');
  const [totalPoints, setTotalPoints] = useState(0);
  const [stats, setStats] = useState({
    materials: 0,
    quizzes: 0,
    achievements: 0,
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      const { data: authData, error: authError } = await supabase.auth.getUser();

      if (authError || !authData?.user) {
        navigate('/login', { replace: true });
        return;
      }

      const user = authData.user;
      if (!active) return;

      setAuthUser(user);
      setEmail(user.email || '');

      const [
        profileResult,
        pointsResult,
        materialsResult,
        quizzesResult,
        achievementsResult,
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select('full_name, username, avatar_url')
          .eq('id', user.id)
          .maybeSingle(),
        supabase
          .from('user_point_transactions')
          .select('points')
          .eq('user_id', user.id),
        supabase
          .from('material_progress')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id),
        supabase
          .from('quiz_attempts')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id),
        supabase
          .from('user_achievements')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id),
      ]);

      if (!active) return;

      if (profileResult.error) {
        setError(`Gagal memuat profil: ${profileResult.error.message}`);
      } else if (!profileResult.data) {
        setError('Data profil belum ditemukan. Silakan hubungi pengelola aplikasi.');
      } else {
        setProfile({
          full_name: profileResult.data.full_name || '',
          username: profileResult.data.username || '',
          avatar_url: profileResult.data.avatar_url || '',
        });
      }

      if (pointsResult.error) {
        console.error('Gagal memuat poin:', pointsResult.error);
      } else {
        setTotalPoints((pointsResult.data || []).reduce(
          (sum, row) => sum + Number(row.points || 0), 0
        ));
      }

      setStats({
        materials: materialsResult.count || 0,
        quizzes: quizzesResult.count || 0,
        achievements: achievementsResult.count || 0,
      });

      setLoading(false);
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [navigate]);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl('');
      return undefined;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);

  async function handleLogout() {
    const { error: logoutError } = await supabase.auth.signOut();
    if (logoutError) {
      setError(logoutError.message);
      return;
    }
    navigate('/', { replace: true });
  }

  function handleFileChange(event) {
    setError('');
    setMessage('');
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Format foto harus JPG, PNG, atau WEBP.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('Ukuran foto maksimal 2 MB.');
      event.target.value = '';
      return;
    }

    setSelectedFile(file);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');

    const fullName = profile.full_name.trim();
    const username = profile.username.trim();

    if (!fullName) {
      setError('Nama lengkap tidak boleh kosong.');
      return;
    }

    if (!username) {
      setError('Username tidak boleh kosong.');
      return;
    }

    if (!authUser) return;

    setSaving(true);

    try {
      let avatarUrl = profile.avatar_url;

      if (selectedFile) {
        const extensionByType = {
          'image/jpeg': 'jpg',
          'image/png': 'png',
          'image/webp': 'webp',
        };
        const extension = extensionByType[selectedFile.type];
        const storagePath = `${authUser.id}/avatar.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from('profile-photos')
          .upload(storagePath, selectedFile, {
            cacheControl: '3600',
            upsert: true,
            contentType: selectedFile.type,
          });

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from('profile-photos')
          .getPublicUrl(storagePath);

        // Cache-buster memastikan foto baru langsung terlihat setelah diganti.
        avatarUrl = `${publicUrlData.publicUrl}?updated=${Date.now()}`;
      }

      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          full_name: fullName,
          username,
          avatar_url: avatarUrl,
        })
        .eq('id', authUser.id);

      if (updateError) throw updateError;

      setProfile({
        full_name: fullName,
        username,
        avatar_url: avatarUrl,
      });

      // Beri tahu navbar agar foto profil di kanan atas langsung diperbarui.
      window.dispatchEvent(
        new CustomEvent('etika-profile-updated', {
          detail: { avatarUrl },
        })
      );

      setSelectedFile(null);
      setMessage('Profil berhasil diperbarui!');
    } catch (saveError) {
      console.error('Gagal menyimpan profil:', saveError);
      setError(saveError.message || 'Terjadi kesalahan saat menyimpan profil.');
    } finally {
      setSaving(false);
    }
  }

  const displayName = profile.full_name || authUser?.user_metadata?.full_name ||
    authUser?.email?.split('@')[0] || 'Pengguna';
  const avatarSource = previewUrl || profile.avatar_url;

  if (loading) {
    return (
      <div className="profile-loading-page">
        <EtikaNavbar userName="Pengguna" totalPoints={0} onLogout={handleLogout} />
        <LoaderCircle className="profile-spinner" size={32} />
        <p>Memuat profil...</p>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <EtikaNavbar
        userName={displayName.split(' ')[0]}
        totalPoints={totalPoints}
        avatarUrl={profile.avatar_url}
        onLogout={handleLogout}
      />

      <main className="profile-main">
        <section className="profile-heading">
          <span className="profile-eyebrow">AKUN ETIKAKU</span>
          <h1>Profil Saya</h1>
          <p>Kelola informasi akun dan lihat perjalanan belajarmu.</p>
        </section>

        {error && (
          <div className="profile-alert profile-alert-error" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="profile-alert profile-alert-success" role="status">
            <CheckCircle2 size={18} />
            <span>{message}</span>
          </div>
        )}

        <section className="profile-summary-card">
          <div className="profile-summary-avatar">
            {avatarSource ? (
              <img src={avatarSource} alt={`Foto profil ${displayName}`} />
            ) : (
              <span>{displayName.charAt(0).toUpperCase()}</span>
            )}
          </div>
          <div className="profile-summary-info">
            <h2>{displayName}</h2>
            <p>{profile.username ? `@${profile.username}` : 'Username belum diatur'}</p>
            <span><UserRound size={14} /> Anggota EtikaKu</span>
          </div>
          <div className="profile-summary-points">
            <Star size={17} />
            <strong>{totalPoints.toLocaleString('id-ID')}</strong>
            <small>Total poin</small>
          </div>
        </section>

        <section className="profile-stats-grid">
          <article className="profile-stat-card">
            <span className="profile-stat-icon materials"><BookOpen size={20} /></span>
            <div><strong>{stats.materials}</strong><small>Materi dipelajari</small></div>
          </article>
          <article className="profile-stat-card">
            <span className="profile-stat-icon quizzes"><Brain size={20} /></span>
            <div><strong>{stats.quizzes}</strong><small>Kuis dikerjakan</small></div>
          </article>
          <article className="profile-stat-card">
            <span className="profile-stat-icon awards"><Award size={20} /></span>
            <div><strong>{stats.achievements}</strong><small>Lencana diperoleh</small></div>
          </article>
        </section>

        <section className="profile-edit-card">
          <div className="profile-section-heading">
            <div>
              <h2>Edit Informasi Profil</h2>
              <p>Perbarui identitas yang ditampilkan di EtikaKu.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="profile-photo-editor">
              <div className="profile-photo-preview">
                {avatarSource ? (
                  <img src={avatarSource} alt="Pratinjau foto profil" />
                ) : (
                  <UserRound size={38} />
                )}
              </div>
              <div className="profile-photo-controls">
                <label className="profile-upload-button" htmlFor="profile-photo-input">
                  <ImagePlus size={17} />
                  <span>{selectedFile ? 'Ganti Foto' : 'Unggah Foto'}</span>
                </label>
                <input
                  id="profile-photo-input"
                  className="profile-file-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                />
                <small>JPG, PNG, atau WEBP. Maksimal 2 MB.</small>
                {selectedFile && (
                  <button
                    className="profile-remove-photo"
                    type="button"
                    onClick={() => setSelectedFile(null)}
                  >
                    Batalkan pilihan foto
                  </button>
                )}
              </div>
            </div>

            <div className="profile-form-grid">
              <label className="profile-field">
                <span>Nama lengkap</span>
                <input
                  type="text"
                  value={profile.full_name}
                  onChange={(event) => setProfile((current) => ({
                    ...current,
                    full_name: event.target.value,
                  }))}
                  placeholder="Masukkan nama lengkap"
                  maxLength={80}
                  required
                />
              </label>

              <label className="profile-field">
                <span>Username</span>
                <div className="profile-username-input">
                  <span>@</span>
                  <input
                    type="text"
                    value={profile.username}
                    onChange={(event) => setProfile((current) => ({
                      ...current,
                      username: event.target.value.replace(/\s/g, '').toLowerCase(),
                    }))}
                    placeholder="username"
                    maxLength={30}
                    required
                  />
                </div>
              </label>

              <label className="profile-field profile-field-full">
                <span>Email</span>
                <input type="email" value={email} readOnly disabled />
                <small>Email dikelola melalui pengaturan akun autentikasi.</small>
              </label>
            </div>

            <div className="profile-form-actions">
              <button className="profile-save-button" type="submit" disabled={saving}>
                {saving ? (
                  <><LoaderCircle size={17} className="profile-button-spinner" /> Menyimpan...</>
                ) : (
                  <><Save size={17} /> Simpan Perubahan</>
                )}
              </button>
            </div>
          </form>
        </section>
      </main>

      <footer className="profile-footer">
        <div className="profile-footer-brand">
          <span><BookOpen size={22} /></span>
          <strong>EtikaKu</strong>
        </div>
        <p>© 2026 EtikaKu. Kebaikan kecil, dampak besar.</p>
      </footer>
    </div>
  );
}

export default Profile;
