import { useEffect, useState } from 'react';
import FlagForm from '../FlagForm';
import StarButton from './Buttons/StarButton';
import VoteButton from './Buttons/VoteButton';
import { useAuth } from '../../lib/AuthContext';
import { supabase } from '../../lib/supabase';

export default function ProjectHeaderActions({
  project,
  setProjectActionError,
}) {
  const [flagFormIsOpen, setFlagFormIsOpen] = useState(false);
  const [isModerator, setIsModerator] = useState(false);
  const [promoting, setPromoting] = useState(false);
  const [promoteError, setPromoteError] = useState('');
  const { session } = useAuth();
  const [communityContest, setCommunityContest] = useState(null);

  useEffect(() => {
    let active = true;
    if (!session?.user.id) {
      setIsModerator(false);
      setCommunityContest(null);
      return () => {
        active = false;
      };
    }
    supabase.rpc('is_project_moderator').then(({ data, error }) => {
      if (active) setIsModerator(!error && data === true);
    });
    return () => {
      active = false;
    };
  }, [session?.user.id]);

  useEffect(() => {
    let active = true;
    if (!project?.id) return () => {};

    supabase
      .from('contests')
      .select('id,official')
      .eq('project_id', project.id)
      .eq('official', false)
      .maybeSingle()
      .then(({ data, error }) => {
        if (active && !error) setCommunityContest(data);
      });

    return () => {
      active = false;
    };
  }, [project?.id]);

  async function promoteProgram() {
    if (promoting || !communityContest?.id) return;
    setPromoting(true);
    setPromoteError('');

    const { error: contestError } = await supabase
      .from('contests')
      .update({ official: true })
      .eq('id', communityContest.id)
      .eq('official', false);
    setPromoting(false);
    if (contestError) {
      setPromoteError(contestError.message);
      return;
    }
    window.location.reload();
  }

  return (
    <>
      <div className="project-heading-actions" aria-label="Program actions">
        {isModerator && communityContest && (
          <button
            type="button"
            className="button-secondary"
            disabled={promoting}
            onClick={() => void promoteProgram()}
          >
            {promoting ? 'Officializing...' : 'Make official'}
          </button>
        )}
        <button
          type="button"
          className="button-secondary project-heading-flag"
          onClick={() => setFlagFormIsOpen((val) => !val)}
          aria-label="Report this program"
          title="Report this program"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 21V4m0 2c4-3 9 3 14 0v10c-5 3-10-3-14 0" />
          </svg>
          <span>Flag</span>
        </button>
        <StarButton
          project={project}
          setProjectActionError={setProjectActionError}
        />
        <VoteButton
          project={project}
          setProjectActionError={setProjectActionError}
        />
      </div>
      {flagFormIsOpen && (
        <FlagForm
          target={{ ...project }}
          targetType="program"
          setFlagFormIsOpen={setFlagFormIsOpen}
        />
      )}
      {promoteError && (
        <p className="state-message state-error" role="alert">
          {promoteError}
        </p>
      )}
    </>
  );
}
