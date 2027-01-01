import { useRef, useState } from 'react';
import { useAuth } from '../../lib/AuthContext';
import { supabase } from '../../lib/supabase';
import { publishProject } from '../../lib/publishProject';
import PublishUpdateDialog from './PublishUpdateDialog';
import FlagForm from '../FlagForm';
import StarButton from './Buttons/StarButton';
import VoteButton from './Buttons/VoteButton';

export default function ProjectHeaderActions({
  project,
  setProjectActionError,
  setProject,
}) {
  const { session } = useAuth();
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const busy = useRef(false);
  const canPublish =
    !project.is_published &&
    !project.newly_made &&
    project.id &&
    session?.user.id === project.author_id &&
    Boolean(setProject);
  const [flagFormIsOpen, setFlagFormIsOpen] = useState(false);
  async function publish() {
    if (!canPublish || busy.current) return;
    busy.current = true;
    setPublishing(true);
    setError('');
    setNotice('');
    try {
      const saved = await publishProject(supabase, project, session.user.id);
      setProject((current) =>
        current?.id === saved.id ? { ...current, ...saved } : current,
      );
      setPublished(saved);
    } catch (error) {
      setError(error.message);
    } finally {
      busy.current = false;
      setPublishing(false);
    }
  }
  return (
    <>
      <div className="project-heading-actions" aria-label="Program actions">
        {project.is_published && (
          <>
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
          </>
        )}
        {canPublish && (
          <button
            type="button"
            className="button-primary project-publish-action"
            disabled={publishing}
            onClick={() => void publish()}
          >
            {publishing ? 'Publishing…' : 'Publish'}
          </button>
        )}
        {error && (
          <span className="project-publish-error" role="alert">
            {error}
          </span>
        )}
        {notice && (
          <span className="project-publish-notice" role="status">
            {notice}
          </span>
        )}
      </div>
      {published && (
        <PublishUpdateDialog
          key={published.id}
          project={published}
          onClose={(posted) => {
            setPublished(null);
            setNotice(posted ? 'Update posted.' : 'Program published.');
          }}
        />
      )}
      {flagFormIsOpen && (
        <FlagForm
          target={{ ...project }}
          targetType="program"
          setFlagFormIsOpen={setFlagFormIsOpen}
        />
      )}
    </>
  );
}
