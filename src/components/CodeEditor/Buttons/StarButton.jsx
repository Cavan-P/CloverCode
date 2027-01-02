import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../../lib/AuthContext';
import { supabase } from '../../../lib/supabase';
import { contentId, contentRequest } from '../../../lib/content-api';
import { useLocation, useNavigate } from 'react-router-dom';
import { authLocationToReturnTo } from '../../../lib/authReturnTo';

export default function StarButton({ project, setProjectActionError }) {
  const { session } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [favorite, setFavorite] = useState(null);
  const [starSaving, setStarSaving] = useState(false);
  const savingRef = useRef(false);
  const favoriteKey = `${project?.id}:${session?.user.id}`;
  const loaded = favorite?.key === favoriteKey;
  const starred = loaded && (favorite.legacy || favorite.fresh);

  // Load starring
  useEffect(() => {
    if (!project?.id || !session?.user.id) return;
    let active = true;
    Promise.all([
      supabase
        .from('project_favorites')
        .select('project_id')
        .eq('project_id', project?.id)
        .eq('user_id', session?.user.id)
        .maybeSingle(),
      contentRequest(`/api/v2/projects/${contentId(project.id)}/favorite`, {
        session,
      }),
    ])
      .then(([old, fresh]) => {
        if (!active) return;
        if (old.error) throw new Error(old.error.message);
        setFavorite({
          key: favoriteKey,
          legacy: Boolean(old.data),
          fresh: Boolean(fresh.viewerFavorite),
        });
      })
      .catch((error) => {
        if (active)
          setProjectActionError(
            `Could not load starred status: ${error.message}`,
          );
      });
    return () => {
      active = false;
    };
  }, [project?.id, session, favoriteKey, setProjectActionError]);

  /**
   * Adds a favorite or removes it from every store where it is saved.
   * @function toggleStar
   * @memberof module:pages/Project~
   */
  async function toggleStar() {
    if (!project || savingRef.current) return;
    if (!session) {
      navigate('/login', {
        state: { returnTo: authLocationToReturnTo(location) },
      });
      return;
    }
    if (!loaded) return;

    savingRef.current = true;
    setStarSaving(true);
    setProjectActionError('');

    try {
      if (starred && favorite.legacy) {
        const { error } = await supabase
          .from('project_favorites')
          .delete()
          .eq('project_id', project.id)
          .eq('user_id', session.user.id);
        if (error) throw new Error(error.message);
        const remaining = await supabase
          .from('project_favorites')
          .select('project_id')
          .eq('project_id', project.id)
          .eq('user_id', session.user.id)
          .maybeSingle();
        if (remaining.error) throw new Error(remaining.error.message);
        if (remaining.data)
          throw new Error(
            'This older star could not be removed. Please try again.',
          );
        setFavorite((current) =>
          current?.key === favoriteKey
            ? { ...current, legacy: false }
            : current,
        );
      }
      if (!starred || favorite.fresh) {
        await contentRequest(
          `/api/v2/projects/${contentId(project.id)}/favorite`,
          {
            method: starred ? 'DELETE' : 'PUT',
            session,
          },
        );
      }
      setFavorite({ key: favoriteKey, legacy: false, fresh: !starred });
    } catch (error) {
      setProjectActionError(error.message);
    } finally {
      savingRef.current = false;
      setStarSaving(false);
    }
  }

  return (
    <button
      type="button"
      className="button-secondary project-heading-star"
      onClick={toggleStar}
      disabled={starSaving || Boolean(session && !loaded)}
      title={starred ? 'Remove star' : 'Star this program'}
      aria-pressed={starred}
      aria-label={
        starred
          ? 'Remove this program from starred programs'
          : 'Star this program'
      }
    >
      <svg className="project-star-icon" aria-hidden="true" viewBox="0 0 24 24">
        <path d="M12 2.8l2.78 5.63 6.22.9-4.5 4.39 1.06 6.2L12 17.02l-5.56 2.9 1.06-6.2L3 9.33l6.22-.9L12 2.8z" />
      </svg>
      <span>
        {starSaving
          ? 'Saving…'
          : starred
            ? 'Unstar'
            : session && !loaded
              ? 'Loading…'
              : 'Star'}
      </span>
    </button>
  );
}
