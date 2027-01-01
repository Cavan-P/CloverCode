import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import MentionText from './MentionText';
import ProfileAvatar from './ProfileAvatar';
import HelpResponseForm from './HelpResponseForm';
import { lastHelpReply } from '../lib/helpReplies';
import { loadProjectComments } from '../lib/community-comments';
import { projectDiscussionLink } from '../lib/discussionLinks';
import { HELP_LANGUAGES } from '../lib/helpThreads';
import timeAgo from '../lib/timeAgo';

const one = (value) => (Array.isArray(value) ? value[0] : value);

/** Flatten only this request's reply tree, not unrelated comments on its program. */
function helpReplies(comments, rootId) {
  const children = new Map();
  for (const comment of comments) {
    const list = children.get(comment.parent_id) ?? [];
    list.push(comment);
    children.set(comment.parent_id, list);
  }
  const rows = [],
    seen = new Set([rootId]);
  const visit = (id, level) => {
    for (const comment of children.get(id) ?? []) {
      if (seen.has(comment.id)) continue;
      seen.add(comment.id);
      rows.push({ ...comment, level });
      visit(comment.id, level + 1);
    }
  };
  visit(rootId, 0);
  return rows;
}

export default function HelpThread({ thread, session, onAnswered, onSolved }) {
  const [expanded, setExpanded] = useState(false);
  const [replies, setReplies] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const panelId = useId();
  const author = one(thread.profiles);
  const program = one(thread.projects);
  const link = projectDiscussionLink(
    thread.project_id,
    thread.id,
    thread.category,
  );

  async function load() {
    setLoading(true);
    setError('');
    try {
      const comments = await loadProjectComments(
        thread.project_id,
        thread.category,
        session,
      );
      setReplies(helpReplies(comments, thread.id));
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <article className="help-thread">
      <div className="help-thread-heading">
        <Link
          className="help-program"
          to={link}
          target="_blank"
          rel="noopener noreferrer"
        >
          {program?.title || 'Open program'}
        </Link>
        <div className="help-thread-badges">
          {thread.language && (
            <span className="help-language">
              {HELP_LANGUAGES[thread.language] || thread.language}
            </span>
          )}
          <span className={`help-status${thread.solved ? ' is-solved' : ''}`}>
            {thread.solved
              ? 'Closed'
              : thread.answered
                ? 'Answered'
                : 'Needs an answer'}
          </span>
        </div>
      </div>
      <div className="help-thread-body">
        {thread.bodyError ? (
          <p>
            Could not load this post.{' '}
            <Link to={link} target="_blank" rel="noopener noreferrer">
              Read it on the program
            </Link>
            .
          </p>
        ) : (
          <MentionText body={thread.body || ''} />
        )}
      </div>
      <div className="help-thread-byline">
        <Link to={`/profile/${thread.author_id}`}>
          <ProfileAvatar avatarUrl={author?.avatar_url} size="small" />
          {author?.username || 'Member'}
        </Link>
        <time dateTime={thread.created_at}>{timeAgo(thread.created_at)}</time>
      </div>
      <div className="help-thread-actions">
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => {
            setExpanded((value) => !value);
            if (!expanded && replies === null && !loading) void load();
          }}
        >
          {expanded
            ? 'Hide conversation'
            : thread.solved
              ? 'View conversation'
              : 'View answers / Reply'}
          {replies && ` (${replies.length})`}
        </button>
        <Link to={link} target="_blank" rel="noopener noreferrer">
          Open program
        </Link>
      </div>
      <div id={panelId} hidden={!expanded} className="help-conversation">
        {loading && <p role="status">Loading answers…</p>}
        {replies?.length === 0 && !loading && (
          <p className="help-muted">No answers yet. Be the first to help.</p>
        )}
        {replies?.length > 0 && (
          <ol className="help-replies">
            {replies.map((reply) => {
              const profile = one(reply.profiles);
              return (
                <li
                  key={`${reply.source || 'legacy'}:${reply.id}`}
                  style={{ '--reply-depth': Math.min(reply.level, 2) }}
                >
                  <div className="help-thread-byline">
                    <Link to={`/profile/${reply.author_id}`}>
                      <ProfileAvatar
                        avatarUrl={profile?.avatar_url}
                        size="small"
                      />
                      {profile?.username || 'Member'}
                    </Link>
                    <time dateTime={reply.created_at}>
                      {timeAgo(reply.created_at)}
                    </time>
                    {thread.solved &&
                      reply.id === lastHelpReply(replies)?.id && (
                        <span className="help-status is-solved">Closed</span>
                      )}
                  </div>
                  <div className="help-reply-body">
                    <MentionText body={reply.body || ''} />
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      <HelpResponseForm
        thread={thread}
        session={session}
        visible={expanded}
        onReveal={() => {
          setExpanded(true);
          if (!loading) void load();
        }}
        onReplyPosted={() => {
          if (session?.user.id !== thread.author_id) onAnswered(thread.id);
          void load();
        }}
        onChange={(updated) => onSolved(thread.id, updated)}
      />
      {error && (
        <p className="help-action-error" role="alert">
          {error}{' '}
          {expanded && !loading && (
            <button type="button" onClick={load}>
              Retry answers
            </button>
          )}
        </p>
      )}
    </article>
  );
}
