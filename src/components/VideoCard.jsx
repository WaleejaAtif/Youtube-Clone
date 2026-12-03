
import { useState, useEffect, useRef } from "react";
import {
  ListVideo,
  Bookmark,
  Download,
  Share2,
  Trash2,
} from "lucide-react";
import "./VideoCard.css";

function VideoCard({ video, onVideoClick }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const loggedInUser = JSON.parse(localStorage.getItem("user") || "null");

  const isOwner =
    loggedInUser?.id &&
    String(video.user?._id || video.user) === String(loggedInUser.id);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const handleDelete = async () => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this video?"
    );

    if (!confirmDelete) return;

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(`/api/videos/${video._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete video");
      }

      alert("Video deleted successfully!");
      window.location.reload();
    } catch (error) {
      alert(error.message);
    }
  };

  const handleMenuAction = async (e, action) => {
    e.stopPropagation();

    switch (action) {
      case "Add to queue":
        alert("Video added to queue!");
        break;

      case "Save to playlist":
        alert("Playlist functionality will be added next.");
        break;

      case "Download":
        window.open(video.videoUrl, "_blank");
        break;

      case "Share":
        try {
          await navigator.clipboard.writeText(
            `${window.location.origin}/?video=${video._id}`
          );
          alert("Video link copied!");
        } catch {
          alert("Could not copy video link.");
        }
        break;

      case "Delete":
        setMenuOpen(false);
        handleDelete();
        return;

      default:
        break;
    }

    setMenuOpen(false);
  };

 const menuItems = [
  [ListVideo, "Add to queue"],
  [Bookmark, "Save to playlist"],
  [Download, "Download"],
  [Share2, "Share"],
  ...(isOwner ? [[Trash2, "Delete"]] : []),
];

  return (
    <div
      className="video-card"
      onClick={() => onVideoClick(video)}
      style={{ cursor: "pointer" }}
    >
      <div className="video-thumbnail-wrapper" ref={menuRef}>
        <video
          className="video-thumbnail"
          src={video.videoUrl}
          muted
          preload="metadata"
        />

        <button
          className="video-menu-button"
          type="button"
          aria-label="Video options"
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((previous) => !previous);
          }}
        >
          ⋮
        </button>

        {menuOpen && (
          <div
            className="video-menu"
            onClick={(e) => e.stopPropagation()}
          >
            {menuItems.map(([Icon, label]) => (
              <button
                className={`video-menu-item ${
                  label === "Delete" ? "delete-menu-item" : ""
                }`}
                type="button"
                key={label}
                onClick={(e) => handleMenuAction(e, label)}
              >
                <Icon size={19} strokeWidth={1.8} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="video-info">
        <div className="channel-avatar">
          {(video.user?.name || "U").charAt(0).toUpperCase()}
        </div>

        <div className="video-details">
          <h3>{video.title}</h3>
          <p>{video.user?.name || "Unknown Channel"}</p>
          <p>{video.description || "No description available"}</p>
        </div>
      </div>
    </div>
  );
}

export default VideoCard;
