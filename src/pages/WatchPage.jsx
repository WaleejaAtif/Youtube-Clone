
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

      // Don't interrupt inputs, buttons or other controls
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

  // Comments
  const handleCommentSubmit = (e) => {
    e.preventDefault();

    if (!comment.trim()) return;

    const newComment = {
      id: Date.now(),
      text: comment.trim(),
      user: JSON.parse(localStorage.getItem("user") || "null"),
    };

    setComments((previous) => [newComment, ...previous]);
    setComment("");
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

  const loggedInUser = JSON.parse(
    localStorage.getItem("user") || "null"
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
                <div className="comment-item" key={item.id}>
                  <div className="watch-avatar">
                    {(item.user?.name || "U").charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <strong>{item.user?.name || "User"}</strong>
                    <p>{item.text}</p>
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
