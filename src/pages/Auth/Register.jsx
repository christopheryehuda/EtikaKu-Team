import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  BookOpen,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import './auth.css';

function Register() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (password.length < 8) {
      setError('Kata sandi minimal 8 karakter.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setLoading(true);

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            full_name: fullName.trim(),
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      // Jika verifikasi email aktif, Supabase biasanya belum memberikan session.
      if (data.session) {
        navigate('/dashboard', { replace: true });
        return;
      }

      setSuccess(
        `Pendaftaran berhasil! Kami telah mengirim tautan konfirmasi ke ${email.trim()}. Buka email tersebut dan klik tombol konfirmasi sebelum masuk ke EtikaKu. Periksa juga folder Spam jika email belum terlihat.`
      );
    } catch (err) {
      setError(err.message || 'Pendaftaran gagal. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/" className="auth-logo">
          <span className="auth-logo-icon">
            <BookOpen size={25} />
          </span>
          <span>Etika<span>Ku</span></span>
        </Link>

        <div className="auth-heading">
          <h1>Buat Akun Baru</h1>
          <p>Mulai perjalananmu membangun karakter bersama EtikaKu.</p>
        </div>

        <form onSubmit={handleRegister} className="auth-form">
          <div className="auth-input-group">
            <label>Nama Lengkap</label>
            <div className="auth-input-wrapper">
              <User size={19} />
              <input
                type="text"
                placeholder="Masukkan nama lengkap"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                autoComplete="name"
              />
            </div>
          </div>

          <div className="auth-input-group">
            <label>Email</label>
            <div className="auth-input-wrapper">
              <Mail size={19} />
              <input
                type="email"
                placeholder="Masukkan email kamu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
          </div>

          <div className="auth-input-group">
            <label>Kata Sandi</label>
            <div className="auth-input-wrapper">
              <Lock size={19} />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Minimal 8 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
              />

              <button
                type="button"
                className="auth-eye-button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          <div className="auth-input-group">
            <label>Konfirmasi Kata Sandi</label>
            <div className="auth-input-wrapper">
              <Lock size={19} />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Masukkan ulang kata sandi"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>
          </div>

          {error && <div className="auth-error" role="alert">{error}</div>}
          {success && <div className="auth-success" role="status">{success}</div>}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading ? 'Mengirim...' : 'Daftar Sekarang'}
          </button>
        </form>

        <p className="auth-switch">
          Sudah punya akun?
          <Link to="/login"> Masuk di sini</Link>
        </p>

        <Link to="/" className="auth-back-home">
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}

export default Register;
