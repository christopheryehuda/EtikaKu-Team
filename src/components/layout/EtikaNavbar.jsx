import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  BookOpen,
  Home,
  Brain,
  Gamepad2,
  Target,
  Trophy,
  Medal,
  Star,
  LogOut,
  LogIn,
  UserPlus,
  UserRound,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import './etika-navbar.css';

const PUBLIC_NAV_ITEMS = [
  { label: 'Beranda', path: '/', icon: Home, end: true },
  { label: 'Login', path: '/login', icon: LogIn },
  { label: 'Register', path: '/register', icon: UserPlus },
];

// Beranda pengguna yang sudah login diarahkan ke /dashboard.
// Path lainnya mengikuti route yang terdaftar di App.jsx.
const APP_NAV_ITEMS = [
  { label: 'Beranda', path: '/dashboard', icon: Home, end: true },
  { label: 'Materi', path: '/materials', icon: BookOpen },
  { label: 'Kuis', path: '/quiz', icon: Brain },
  { label: 'Simulasi', path: '/simulations', icon: Gamepad2 },
  { label: 'Tantangan Harian', path: '/daily-challenges', icon: Target },
  { label: 'Pencapaian', path: '/achievements', icon: Trophy },
  { label: 'Leaderboard', path: '/leaderboard', icon: Medal },
  { label: 'Profil', path: '/profile', icon: UserRound },
];

export default function EtikaNavbar({
  userName = 'Pengguna',
  totalPoints = 0,
  avatarUrl,
  onLogout,
  isAuthenticated,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [storedAvatarUrl, setStoredAvatarUrl] = useState('');
  const [sessionUser, setSessionUser] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadSession() {
      const { data, error } = await supabase.auth.getSession();
      if (active && !error) {
        setSessionUser(data?.session?.user || null);
      }
    }

    loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setSessionUser(session?.user || null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Prop dari halaman lama tetap didukung. Jika tidak diberikan,
  // status login dibaca langsung dari sesi Supabase.
  const loggedIn =
    isAuthenticated ?? (Boolean(sessionUser) || Boolean(onLogout));

  const navItems = loggedIn ? APP_NAV_ITEMS : PUBLIC_NAV_ITEMS;
  const brandPath = loggedIn ? '/dashboard' : '/';

  useEffect(() => {
    let active = true;

    async function loadAvatar() {
      if (!loggedIn) {
        setStoredAvatarUrl('');
        return;
      }

      const currentUserId = sessionUser?.id;
      if (!currentUserId) return;

      const { data, error } = await supabase
        .from('profiles')
        .select('avatar_url')
        .eq('id', currentUserId)
        .maybeSingle();

      if (!error && active) {
        setStoredAvatarUrl(data?.avatar_url || '');
      }
    }

    loadAvatar();

    function handleProfileUpdated(event) {
      setStoredAvatarUrl(event.detail?.avatarUrl || '');
    }

    window.addEventListener('etika-profile-updated', handleProfileUpdated);

    return () => {
      active = false;
      window.removeEventListener('etika-profile-updated', handleProfileUpdated);
    };
  }, [loggedIn, sessionUser?.id]);

  const displayedAvatarUrl = avatarUrl || storedAvatarUrl;

  return (
    <header className="materials-navbar etika-shared-navbar">
      <Link
        to={brandPath}
        className="materials-brand"
        onClick={() => setMenuOpen(false)}
        aria-label="EtikaKu"
      >
        <span className="materials-brand-mark">
          <BookOpen size={21} strokeWidth={2.5} />
        </span>
        <span>EtikaKu</span>
      </Link>

      <button
        className="materials-menu-toggle"
        onClick={() => setMenuOpen((open) => !open)}
        aria-label={menuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
        aria-expanded={menuOpen}
        type="button"
      >
        {menuOpen ? 'Tutup' : 'Menu'}
      </button>

      <nav
        className={`materials-nav ${menuOpen ? 'show' : ''}`}
        aria-label="Navigasi utama"
      >
        {navItems.map(({ label, path, icon: Icon, end }) => (
          <NavLink
            key={path}
            to={path}
            end={end}
            className={({ isActive }) =>
              `materials-nav-link ${isActive ? 'active' : ''}`
            }
            onClick={() => setMenuOpen(false)}
          >
            <Icon size={17} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {loggedIn && (
        <div className="materials-user">
          <div className="materials-points">
            <Star size={15} />
            <span>{Number(totalPoints || 0).toLocaleString('id-ID')} Poin</span>
          </div>

          <Link
            to="/profile"
            className="materials-avatar"
            aria-label="Buka profil"
            onClick={() => setMenuOpen(false)}
          >
            {displayedAvatarUrl ? (
              <img src={displayedAvatarUrl} alt={`Foto profil ${userName}`} />
            ) : (
              (userName || 'P').charAt(0).toUpperCase()
            )}
          </Link>

          <span className="materials-user-name">{userName}</span>

          {onLogout && (
            <button
              className="materials-logout"
              onClick={onLogout}
              title="Keluar"
              aria-label="Keluar"
              type="button"
            >
              <LogOut size={17} />
            </button>
          )}
        </div>
      )}
    </header>
  );
}
