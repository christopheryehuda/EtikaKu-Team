import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Medal,
  Star,
  Trophy,
  Crown,
  LoaderCircle,
} from 'lucide-react';
import EtikaNavbar from '../../components/layout/EtikaNavbar';
import { supabase } from '../../lib/supabase';
import './leaderboard.css';

function Leaderboard() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [userName, setUserName] = useState('Pengguna');
  const [totalPoints, setTotalPoints] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    async function loadLeaderboard() {
      const { data: authData, error: authError } = await supabase.auth.getUser();

      if (authError || !authData?.user) {
        navigate('/login', { replace: true });
        return;
      }

      const user = authData.user;
      if (!mounted) return;
      setCurrentUser(user);

      const [profileResult, pointsResult, leaderboardResult, hiddenProfilesResult] = await Promise.all([
        supabase
          .from('profiles')
          .select('full_name, username, avatar_url')
          .eq('id', user.id)
          .maybeSingle(),
        supabase
          .from('user_point_transactions')
          .select('points')
          .eq('user_id', user.id),
        supabase.rpc('get_leaderboard'),
        supabase.rpc('get_hidden_leaderboard_user_ids'),
      ]);

      if (!mounted) return;

      setUserName(
        profileResult.data?.full_name ||
        profileResult.data?.username ||
        user.user_metadata?.full_name ||
        user.email?.split('@')[0] ||
        'Pengguna'
      );

      if (!pointsResult.error) {
        setTotalPoints(
          (pointsResult.data || []).reduce(
            (sum, row) => sum + Number(row.points || 0),
            0
          )
        );
      }

      if (leaderboardResult.error) {
        setError(leaderboardResult.error.message);
      } else if (hiddenProfilesResult.error) {
        setError(hiddenProfilesResult.error.message);
      } else {
        const hiddenIds = new Set((hiddenProfilesResult.data || []).map((profile) => profile.user_id));
        setUsers((leaderboardResult.data || []).filter((item) => !hiddenIds.has(item.user_id)));
      }

      setLoading(false);
    }

    loadLeaderboard();

    return () => {
      mounted = false;
    };
  }, [navigate]);

  async function handleLogout() {
    const { error: logoutError } = await supabase.auth.signOut();

    if (logoutError) {
      setError(logoutError.message);
      return;
    }

    navigate('/login', { replace: true });
  }

  const myRank = users.find((item) => item.user_id === currentUser?.id);
  const topThree = users.slice(0, 3);

  if (loading) {
    return (
      <div className="leaderboard-page leaderboard-loading-page">
        <EtikaNavbar
          userName={userName}
          totalPoints={totalPoints}
          onLogout={handleLogout}
        />
        <LoaderCircle className="leaderboard-spinner" size={32} />
        <p>Memuat leaderboard...</p>
      </div>
    );
  }

  return (
    <div className="leaderboard-page">
      <EtikaNavbar
        userName={userName}
        totalPoints={totalPoints}
        onLogout={handleLogout}
      />

      <main className="leaderboard-main">
        <section className="leaderboard-heading">
          <span className="leaderboard-eyebrow">
            <Trophy size={16} /> PENCAPAIAN KOMUNITAS
          </span>
          <h1>Leaderboard EtikaKu</h1>
          <p>
            Terus lakukan kebaikan dan kumpulkan poin untuk menjadi yang terbaik!
          </p>
        </section>

        {myRank && (
          <section className="my-rank-card">
            <div>
              <small>PERINGKAT SAYA</small>
              <h2>#{myRank.rank}</h2>
            </div>
            <div className="my-rank-user">
              <strong>{myRank.full_name || myRank.username || userName}</strong>
              <p>{Number(myRank.total_points).toLocaleString('id-ID')} poin</p>
            </div>
            <Medal size={32} />
          </section>
        )}

        {error ? (
          <div className="leaderboard-error">
            Gagal memuat leaderboard: {error}
          </div>
        ) : (
          <>
            <section className="leaderboard-podium">
              {topThree.length === 0 ? (
                <p className="leaderboard-empty">
                  Belum ada peringkat pengguna.
                </p>
              ) : (
                [topThree[1], topThree[0], topThree[2]].map((user, index) => {
                  if (!user) return null;

                  const position = index === 1 ? 1 : index === 0 ? 2 : 3;
                  const name = user.full_name || user.username || 'Pengguna';

                  return (
                    <article
                      className={`podium-item podium-${position}`}
                      key={user.user_id}
                    >
                      <div className="podium-award">
                        {position === 1 ? (
                          <Crown size={25} />
                        ) : (
                          <Medal size={23} />
                        )}
                      </div>

                      <div className="podium-avatar">
                        {user.avatar_url ? (
                          <img src={user.avatar_url} alt={name} />
                        ) : (
                          name.charAt(0).toUpperCase()
                        )}
                      </div>

                      <strong>{name}</strong>

                      <span className="podium-points">
                        <Star size={14} />
                        {Number(user.total_points).toLocaleString('id-ID')} poin
                      </span>

                      <div className="podium-number">{position}</div>
                    </article>
                  );
                })
              )}
            </section>

            <section className="leaderboard-list">
              <div className="leaderboard-list-heading">
                <div>
                  <h2>Daftar Peringkat</h2>
                  <p>Peringkat berdasarkan total poin sepanjang waktu.</p>
                </div>
                <Trophy size={25} />
              </div>

              {users.map((user) => {
                const name = user.full_name || user.username || 'Pengguna';
                const isMe = user.user_id === currentUser?.id;

                return (
                  <article
                    className={`leaderboard-row ${isMe ? 'my-position' : ''}`}
                    key={user.user_id}
                  >
                    <strong className="leaderboard-rank">#{user.rank}</strong>

                    <div className="leaderboard-avatar">
                      {user.avatar_url ? (
                        <img src={user.avatar_url} alt={name} />
                      ) : (
                        name.charAt(0).toUpperCase()
                      )}
                    </div>

                    <div className="leaderboard-user-info">
                      <strong>{name} {isMe && '(Kamu)'}</strong>
                      <small>
                        {user.username ? `@${user.username}` : 'Anggota EtikaKu'}
                      </small>
                    </div>

                    <strong className="leaderboard-points">
                      <Star size={15} />
                      {Number(user.total_points).toLocaleString('id-ID')}
                    </strong>
                  </article>
                );
              })}
            </section>
          </>
        )}
      </main>

      <footer className="materials-footer leaderboard-footer">
        <Link to="/" className="materials-footer-brand">
          <span className="materials-footer-mark">
            <BookOpen size={23} />
          </span>
          <strong>EtikaKu</strong>
        </Link>

        <p>© 2026 EtikaKu. Belajar Etika, Bangun Karakter.</p>
      </footer>
    </div>
  );
}

export default Leaderboard;
