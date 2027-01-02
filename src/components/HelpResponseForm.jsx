import { useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { authLocationToReturnTo } from '../lib/authReturnTo';
import { supabase } from '../lib/supabase';
import { contentRequest } from '../lib/content-api';
import { createComment } from '../lib/comment-actions';
import { recordPost } from '../lib/communityIndex';
import { setHelpRequestClosed } from '../lib/helpRequestActions';

/** One response can either leave a request open or become its closing reply. */
export default function HelpResponseForm({
  thread,
  session,
  onChange,
  onReplyPosted,
  visible = true,
  onReveal,
}) {
  const location = useLocation();
  const returnTo = authLocationToReturnTo(location);
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [posted, setPosted] = useState(false);
  const postedRef = useRef(false);
  const busyRef = useRef(false);
  const id = useId();
  const owner = session?.user.id === thread.author_id;

  async function post(response) {
    // Check again immediately before writing, including when another tab closed it.
    const { data, error } = await supabase
      .from('help_threads')
      .select('solved')
      .eq('id', thread.id)
      .single();
    if (error) throw new Error(error.message);
    if (data.solved) {
      onChange({ id: thread.id, solved: true });
      throw new Error('This request is closed. No more replies can be added.');
    }
    const created = await createComment({
      projectId: thread.project_id,
      parent: thread,
      category: thread.category || 'help',
      body: response,
      session,
      supabase,
      contentRequest,
    });
    void recordPost(
      supabase,
      { id: thread.project_id },
      thread,
      created,
      session.user.id,
    );
  }

  async function submit(event, close = false) {
    event?.preventDefault();
    if (busyRef.current || !session || (thread.solved && !owner)) return;
    if (close && !owner) return;
    if (!body.trim() || (postedRef.current && !close)) return;
    busyRef.current = true;
    setPending(true);
    setError('');
    try {
      if (close || thread.solved) {
        const updated = await setHelpRequestClosed(
          supabase,
          thread.id,
          !thread.solved,
          body,
          {
            postReason: post,
            reasonPosted: postedRef.current,
            onReasonPosted: () => {
              postedRef.current = true;
              setPosted(true);
            },
          },
        );
        onChange(updated);
      } else {
        await post(body.trim());
      }
      setBody('');
      postedRef.current = false;
      setPosted(false);
      setEditing(false);
      onReplyPosted?.();
    } catch (error) {
      setError(
        postedRef.current
          ? `Your response was posted, but closing failed. Retry Post & close request without posting again. ${error.message}`
          : error.message,
      );
      if (postedRef.current) onReplyPosted?.();
    } finally {
      busyRef.current = false;
      setPending(false);
    }
  }

  return (
    <div className="help-response" id={`help-response-${thread.id}`}>
      {thread.solved && !editing ? (
        <>
          <p className="help-muted">
            This request is closed. No more replies can be added.
          </p>
          {owner && (
            <button
              type="button"
              className="button-secondary help-request-toggle"
              disabled={pending}
              onClick={() => {
                setEditing(true);
                onReveal?.();
              }}
            >
              {pending ? 'Updating…' : 'Reopen request'}
            </button>
          )}
        </>
      ) : session && (editing || (!owner && visible)) ? (
        <form className="help-reply-form" onSubmit={submit}>
          <label htmlFor={id}>Your response</label>
          <textarea
            id={id}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder={
              thread.solved
                ? 'Explain why you’re reopening this request…'
                : owner
                  ? 'Post an answer or explain why you’re closing this request…'
                  : 'Share a suggestion or explain a fix…'
            }
            rows={3}
            maxLength={5000}
            required
            disabled={pending || posted}
          />
          <p className="help-muted">
            {thread.solved
              ? 'Post a response explaining why you’re reopening this request.'
              : owner
                ? 'Post an answer to keep the request open, or post this response and close the request.'
                : 'Post an answer to help with this request.'}
          </p>
          <div className="help-close-actions">
            {owner && (
              <button
                type="button"
                className="button-secondary"
                disabled={pending || !body.trim()}
                onClick={(event) => void submit(event, true)}
              >
                {thread.solved ? 'Post & open' : 'Post & close request'}
              </button>
            )}
            {!thread.solved && (
              <button
                className="button-primary"
                disabled={pending || posted || !body.trim()}
              >
                {pending ? 'Posting…' : 'Post answer'}
              </button>
            )}
          </div>
        </form>
      ) : !session && visible && !thread.solved ? (
        <p>
          <Link to="/login" state={{ returnTo }}>
            Log in
          </Link>{' '}
          to answer this request.
        </p>
      ) : null}
      {owner && !thread.solved && !editing && (
        <button
          type="button"
          className="button-secondary help-request-toggle"
          onClick={() => {
            setEditing(true);
            onReveal?.();
          }}
        >
          Close request
        </button>
      )}
      {error && (
        <p className="help-action-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
