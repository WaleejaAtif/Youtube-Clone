
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import "./WatchPage.css";

function WatchPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const videoRef = useRef(null);

  const [video, setVideo] = useState(location.state?.video || null);
  const [videos, setVideos] = useState([]);
  const [comment, setComment] = useState("");
  const [comments, setComments] = useState([]);
  const [deletingComment, setDeletingComment] = useState(null);

  // Player states
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [autoPlay, setAutoPlay] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isTheatre, setIsTheatre] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(false);
  const [captionAvailable, setCaptionAvailable] = useState(false);

  // Fetch comments from backend
  useEffect(() => {
    const fetchComments = async () => {
      try {
        setComments([]);

        const response = await fetch(`/api/videos/${id}/comments`);

        if (!response.ok) {
          throw new Error("Failed to load comments");
        }

        const data = await response.json();
        setComments(data);
      } catch (error) {
        console.error("Comments loading error:", error);
      }
    };

    if (id) {
      fetchComments();
    }
  }, [id]);

  // Fetch videos
  useEffect(() => {
    const fetchVideos = async () => {
      try {
        const response = await fetch("/api/videos");

        if (!response.ok) {
          throw new Error("Failed to load videos");
        }

        const data = await response.json();
        setVideos(data);

        const selectedVideo = data.find(
          (item) => String(item._id) === String(id)
        );

        if (selectedVideo) {
          setVideo(selectedVideo);
        }
      } catch (error) {
        console.error("Video loading error:", error);
      }
    };

    fetchVideos();
  }, [id]);

  // Reset player when video changes
  useEffect(() => {
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
    setShowSettings(false);
    setCaptionsOn(false);
    setCaptionAvailable(false);
  }, [id]);

  // Apply volume and playback speed
  useEffect(() => {
    const player = videoRef.current;

    if (player) {
      player.volume = volume;
      player.muted = isMuted;
      player.playbackRate = playbackRate;
    }
  }, [id, volume, isMuted, playbackRate]);

  // Play / Pause
  const togglePlay = async () => {
    const player = videoRef.current;
    if (!player) return;

    try {
      if (player.paused) {
        await player.play();
      } else {
        player.pause();
      }
    } catch (error) {
      console.error("Playback error:", error);
    }
  };

  // Click directly on video to play / pause
  const handlePlayerClick = () => {
    togglePlay();
  };

  // Keyboard controls: Enter and Space
  useEffect(() => {
    const handleKeyboard = (e) => {
      const tag = e.target.tagName;

      if (
        ["INPUT", "TEXTAREA", "BUTTON", "SELECT"].includes(tag) ||
        e.target.isContentEditable
      ) {
        return;
      }

      if (e.key === "Enter" || e.code === "Space") {
        e.preventDefault();

        const player = videoRef.current;
        if (!player) return;

        if (player.paused) {
          player.play().catch((error) => {
            console.error("Playback error:", error);
          });
        } else {
          player.pause();
        }
      }
    };

    window.addEventListener("keydown", handleKeyboard);

    return () => {
      window.removeEventListener("keydown", handleKeyboard);
    };
  }, [id]);

  // Update current time
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  // Update duration
  const handleLoadedMetadata = (e) => {
    setDuration(e.currentTarget.duration);
    setCaptionAvailable(e.currentTarget.textTracks.length > 0);
  };

  // Seek video
  const handleSeek = (e) => {
    const newTime = Number(e.target.value);

    if (videoRef.current) {
      videoRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  // Volume
  const handleVolumeChange = (e) => {
    const newVolume = Number(e.target.value);

    setVolume(newVolume);
    setIsMuted(newVolume === 0);

    if (videoRef.current) {
      videoRef.current.volume = newVolume;
      videoRef.current.muted = newVolume === 0;
    }
  };

  // Mute / Unmute
  const toggleMute = () => {
    const player = videoRef.current;
    if (!player) return;

    const newMuted = !isMuted;
    player.muted = newMuted;
    setIsMuted(newMuted);
  };

  // Format video time
  const formatTime = (time) => {
    if (!Number.isFinite(time)) return "0:00";

    const hours = Math.floor(time / 3600);
    const minutes = Math.floor((time % 3600) / 60);
    const seconds = Math.floor(time % 60);

    if (hours > 0) {
      return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }

    return `${minutes}:${String(seconds).padStart(2, "0")}`;
  };

  // Fullscreen
  const handleFullscreen = async () => {
    const container = videoRef.current?.parentElement;
    if (!container) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await container.requestFullscreen();
      }
    } catch (error) {
      console.error("Fullscreen error:", error);
    }
  };

  // Playback speed
  const changePlaybackRate = (rate) => {
    if (!videoRef.current) return;

    videoRef.current.playbackRate = rate;
    setPlaybackRate(rate);
    setShowSettings(false);
  };

  // Captions
  const toggleCaptions = () => {
    const player = videoRef.current;
    if (!player) return;

    const tracks = player.textTracks;

    if (!tracks || tracks.length === 0) {
      alert("Subtitles are not available for this video.");
      return;
    }

    const newState = !captionsOn;

    for (let i = 0; i < tracks.length; i++) {
      tracks[i].mode = newState ? "showing" : "disabled";
    }

    setCaptionsOn(newState);
  };

  // Mini player
  const handleMiniPlayer = async () => {
    const player = videoRef.current;
    if (!player) return;

    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        await player.requestPictureInPicture();
      } else {
        alert("Mini player is not supported by this browser.");
      }
    } catch (error) {
      console.error("Mini player error:", error);
    }
  };

  // Current video index
  const currentIndex = videos.findIndex(
    (item) => String(item._id) === String(video?._id)
  );

  const previousVideo =
    currentIndex > 0 ? videos[currentIndex - 1] : null;

  const nextVideo =
    currentIndex >= 0 && currentIndex < videos.length - 1
      ? videos[currentIndex + 1]
      : null;

  // Open another video
  const handleVideoClick = (selectedVideo) => {
    if (!selectedVideo) return;

    setVideo(selectedVideo);

    navigate(`/watch/${selectedVideo._id}`, {
      state: { video: selectedVideo },
    });

    window.scrollTo(0, 0);
  };

  const handleVideoSelect = (selectedVideo) => {
    handleVideoClick(selectedVideo);
  };

  const handlePrevious = () => {
    if (previousVideo) handleVideoClick(previousVideo);
  };

  const handleNext = () => {
    if (nextVideo) handleVideoClick(nextVideo);
  };

  // Submit comment to backend
  const handleCommentSubmit = async (e) => {
    e.preventDefault();

    if (!comment.trim()) return;

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        alert("Please login first to comment.");
        return;
      }

      const response = await fetch(`/api/videos/${id}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          text: comment.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to post comment");
      }

      setComments((previous) => [...previous, data]);
      setComment("");
    } catch (error) {
      alert(error.message);
    }
  };

  // Delete a comment (comment owner or video owner only)
  const handleDeleteComment = async (commentId) => {
    const confirmDelete = window.confirm("Are you sure you want to delete this comment?");
    if (!confirmDelete) return;

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        alert("Please login first.");
        return;
      }

      setDeletingComment(commentId);
      const response = await fetch(`/api/videos/${id}/comments/${commentId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to delete comment");

      setComments((previous) => previous.filter((item) => item._id !== commentId));
    } catch (error) {
      alert(error.message);
    } finally {
      setDeletingComment(null);
    }
  };

  const loggedInUser = JSON.parse(localStorage.getItem("user") || "null");

  const canDeleteComment = (item) => {
    if (!loggedInUser?._id) return false;
    const commentOwnerId = item.user?._id || item.user;
    const videoOwnerId = video.user?._id || video.user;
    return (
      String(commentOwnerId) === String(loggedInUser._id) ||
      String(videoOwnerId) === String(loggedInUser._id)
    );
  };

  const formatCommentTime = (date) => {
    if (!date) return "";
    const seconds = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 1000));
    if (seconds < 60) return "just now";
    if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;
    return new Date(date).toLocaleDateString();
  };

  if (!video) {
    return (
      <div className="watch-page">
        <Navbar onVideoSelect={handleVideoSelect} />
        <p className="watch-loading">Loading video...</p>
      </div>
    );
  }

  const recommendations = videos.filter(
    (item) => String(item._id) !== String(video._id)
  );

  return (
    <div className="watch-page">
      <Navbar onVideoSelect={handleVideoSelect} />

      <div className={`watch-layout ${isTheatre ? "theatre-layout" : ""}`}>
        <main className="watch-main">

          {/* Custom Video Player */}
          <div className={`custom-player ${isTheatre ? "theatre-mode" : ""}`}>

            <video
              key={video._id}
              ref={videoRef}
              className="watch-video-player"
              src={video.videoUrl}
              autoPlay={autoPlay}
              playsInline
              onClick={handlePlayerClick}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              onEnded={() => {
                if (autoPlay && nextVideo) {
                  handleNext();
                }
              }}
            />

            {/* Center Play Button */}
            {!isPlaying && (
              <button
                type="button"
                className="center-play-button"
                onClick={togglePlay}
                aria-label="Play video"
              >
                ▶
              </button>
            )}

            {/* Player Controls */}
            <div className="player-controls">

              <input
                className="player-progress"
                type="range"
                min="0"
                max={duration || 0}
                step="0.1"
                value={Math.min(currentTime, duration || 0)}
                onChange={handleSeek}
                style={{
                  "--progress": duration
                    ? `${(currentTime / duration) * 100}%`
                    : "0%",
                }}
                aria-label="Video progress"
              />

              <div className="player-control-buttons">

                {/* Left Controls */}
                <div className="player-left-controls">

                  <button
                    type="button"
                    onClick={handlePrevious}
                    disabled={!previousVideo}
                    title="Previous video"
                  >
                    ⏮
                  </button>

                  <button
                    type="button"
                    onClick={togglePlay}
                    title={isPlaying ? "Pause" : "Play"}
                  >
                    {isPlaying ? "❚❚" : "▶"}
                  </button>

                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={!nextVideo}
                    title="Next video"
                  >
                    ⏭
                  </button>

                  <button
                    type="button"
                    onClick={toggleMute}
                    title={isMuted ? "Unmute" : "Mute"}
                  >
                    {isMuted || volume === 0 ? "🔇" : "🔊"}
                  </button>

                  <input
                    className="player-volume"
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    aria-label="Volume"
                  />

                  <span className="player-time">
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </span>
                </div>

                {/* Right Controls */}
                <div className="player-right-controls">

                  <button
                    type="button"
                    className={`player-small-toggle ${autoPlay ? "active" : ""}`}
                    onClick={() => setAutoPlay(!autoPlay)}
                    title="Autoplay"
                  >
                    {autoPlay ? "⏸" : "▶"}
                  </button>

                  <button
                    type="button"
                    className={captionsOn ? "caption-active" : ""}
                    onClick={toggleCaptions}
                    title="Captions"
                    disabled={!captionAvailable}
                  >
                    CC
                  </button>

                  <div className="player-settings-wrapper">
                    <button
                      type="button"
                      onClick={() => setShowSettings(!showSettings)}
                      title="Settings"
                    >
                      ⚙
                    </button>

                    {showSettings && (
                      <div className="player-settings-menu">
                        <strong>Playback speed</strong>

                        {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map(
                          (rate) => (
                            <button
                              type="button"
                              key={rate}
                              className={
                                playbackRate === rate ? "selected-speed" : ""
                              }
                              onClick={() => changePlaybackRate(rate)}
                            >
                              {rate === 1 ? "Normal" : `${rate}x`}
                              {playbackRate === rate ? " ✓" : ""}
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleMiniPlayer}
                    title="Miniplayer"
                  >
                    ▣
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsTheatre(!isTheatre)}
                    title="Theatre mode"
                  >
                    ▱
                  </button>

                  <button
                    type="button"
                    onClick={handleFullscreen}
                    title="Fullscreen"
                  >
                    ⛶
                  </button>

                </div>
              </div>
            </div>
          </div>

          {/* Video Details */}
          <h2 className="watch-title">{video.title}</h2>

          <div className="watch-channel">
            <div className="watch-avatar">
              {(video.user?.name || "U").charAt(0).toUpperCase()}
            </div>

            <div className="watch-channel-name">
              <strong>{video.user?.name || "Unknown Channel"}</strong>
            </div>

            <div className="watch-actions">
              <button type="button">👍 Like</button>
              <button type="button">👎</button>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(window.location.href);
                  alert("Video link copied!");
                }}
              >
                ↗ Share
              </button>

              <button
                type="button"
                onClick={() => window.open(video.videoUrl, "_blank")}
              >
                ⬇ Download
              </button>
            </div>
          </div>

          <div className="watch-description">
            <p>{video.description || "No description available"}</p>
          </div>

          {/* Comments */}
          <section className="watch-comments">
            <h3>{comments.length} Comments</h3>

            <div className="comment-sort">☰ Sort by</div>

            <form onSubmit={handleCommentSubmit} className="comment-form">
              <div className="watch-avatar">
                {(loggedInUser?.name || "U").charAt(0).toUpperCase()}
              </div>

              <input
                type="text"
                placeholder="Add a comment..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />

              <button type="submit" disabled={!comment.trim()}>
                Comment
              </button>
            </form>

            <div className="comments-list">
              {comments.map((item) => (
                <div className="comment-item" key={item._id}>
                  <div className="watch-avatar comment-avatar">
                    {(item.user?.name || "U").charAt(0).toUpperCase()}
                  </div>

                  <div className="comment-content">
                    <div className="comment-user-info">
                      <strong>{item.user?.name || "User"}</strong>
                      <span className="comment-time">{formatCommentTime(item.createdAt)}</span>
                    </div>

                    <p className="comment-text">{item.text}</p>

                    <div className="comment-actions">
                      <button type="button" className="comment-action">👍 <span>Like</span></button>
                      <button type="button" className="comment-action" aria-label="Dislike">👎</button>
                      <button type="button" className="comment-action">Reply</button>

                      {canDeleteComment(item) && (
                        <button
                          type="button"
                          className="comment-delete"
                          onClick={() => handleDeleteComment(item._id)}
                          disabled={deletingComment === item._id}
                        >
                          {deletingComment === item._id ? "Deleting..." : "Delete"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </main>

        {/* Recommended Videos */}
        <aside className="watch-recommendations">
          <h3>Recommended Videos</h3>

          {recommendations.map((item) => (
            <div
              className="recommended-video"
              key={item._id}
              onClick={() => handleVideoClick(item)}
            >
              <video
                src={item.videoUrl}
                className="recommended-thumbnail"
                muted
                preload="metadata"
              />

              <div className="recommended-info">
                <h4>{item.title}</h4>
                <p>{item.user?.name || "Unknown Channel"}</p>
              </div>
            </div>
          ))}
        </aside>
      </div>
    </div>
  );
}

export default WatchPage;
