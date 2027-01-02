import '../styles/learn.css';

/** Shared, non-autoplaying introduction on Learn and the landing page. */
export default function LearnVideo() {
  return (
    <div className="learn-video-block">
      <div className="learn-video-frame">
        <iframe
          src="https://www.youtube-nocookie.com/embed/wNtxEZG00XQ"
          title="Learn programming — introductory video"
          width="960"
          height="540"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
      <p className="learn-video-credit">Narrated by Isaac Emerald</p>
    </div>
  );
}
