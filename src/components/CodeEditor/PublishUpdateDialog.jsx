import { useEffect, useId, useRef, useState } from 'react';
import { contentRequest } from '../../lib/content-api';
import { publicationDraft } from '../../lib/publishProject';

/** Optional profile update after publishing, without leaving the program. */
export default function PublishUpdateDialog({ project, onClose }) {
  const dialog = useRef(null);
  const busy = useRef(false);
  const [body, setBody] = useState(() =>
    publicationDraft(project, window.location.origin),
  );
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');
  const titleId = useId();
  const inputId = useId();
  useEffect(() => {
    const element = dialog.current;
    const previous = document.activeElement;
    element.showModal();
    return () => {
      element.close();
      if (previous?.isConnected) previous.focus();
    };
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (busy.current || !body.trim() || body.length > 500) return;
    busy.current = true;
    setPosting(true);
    setError('');
    try {
      await contentRequest('/api/v2/me/profile-posts', {
        method: 'POST',
        body: { body: body.trim() },
      });
      onClose(true);
    } catch (error) {
      setError(error.message);
    } finally {
      busy.current = false;
      setPosting(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      className="publish-update-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy.current) onClose(false);
      }}
    >
      <form className="profile-update-form" onSubmit={submit}>
        <label id={titleId} htmlFor={inputId}>
          Notify subscribers
        </label>
        <textarea
          id={inputId}
          autoFocus
          value={body}
          onChange={(event) => setBody(event.target.value)}
          maxLength={500}
          rows={3}
          disabled={posting}
        />
        <div className="profile-update-form-footer">
          <span aria-live="polite">{body.length}/500</span>
          <div className="publish-update-actions">
            <button
              type="button"
              className="button-secondary"
              disabled={posting}
              onClick={() => onClose(false)}
            >
              Skip
            </button>
            <button
              type="submit"
              className="button-primary"
              disabled={posting || !body.trim() || body.length > 500}
            >
              {posting ? 'Posting…' : 'Post update'}
            </button>
          </div>
        </div>
        <p className="profile-update-hint">
          Your update will appear on your profile and notify your subscribers.
          Skipping keeps your program published.
        </p>
        {error && (
          <p
            className="profile-update-message profile-update-error"
            role="alert"
          >
            {error}
          </p>
        )}
      </form>
    </dialog>
  );
}
