
import "./VideoSkeleton.css";

function VideoSkeleton() {
  return (
    <div className="video-skeleton">
      <div className="skeleton-thumbnail"></div>

      <div className="skeleton-info">
        <div className="skeleton-avatar"></div>

        <div className="skeleton-text">
          <div className="skeleton-line title-line"></div>
          <div className="skeleton-line"></div>
          <div className="skeleton-line short-line"></div>
        </div>
      </div>
    </div>
  );
}

export default VideoSkeleton;
