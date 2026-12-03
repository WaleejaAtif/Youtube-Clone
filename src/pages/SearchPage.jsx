
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import VideoCard from "../components/VideoCard";
import VideoSkeleton from "../components/VideoSkeleton";
import "./SearchPage.css";

function SearchPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const query = new URLSearchParams(location.search).get("q") || "";

  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchVideos = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/videos");

        if (!response.ok) {
          throw new Error("Failed to load videos.");
        }

        const data = await response.json();
        setVideos(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchVideos();
  }, []);

  const filteredVideos = videos.filter((video) => {
    const searchText = query.toLowerCase().trim();

    if (!searchText) return false;

    const title = (video.title || "").toLowerCase();
    const description = (video.description || "").toLowerCase();
    const channel = (video.user?.name || "").toLowerCase();

    return (
      title.includes(searchText) ||
      description.includes(searchText) ||
      channel.includes(searchText)
    );
  });

  const handleVideoClick = (video) => {
    navigate(`/watch/${video._id}`, {
      state: { video },
    });
  };

  return (
    <div className="search-page">
      <Navbar />

      <main className="search-results-container">
        <h2>Search results for: "{query}"</h2>

        {loading ? (
          <div className="search-results-grid">
            {Array.from({ length: 6 }).map((_, index) => (
              <VideoSkeleton key={index} />
            ))}
          </div>
        ) : error ? (
          <p className="search-status">{error}</p>
        ) : filteredVideos.length === 0 ? (
          <div className="search-empty">
            <h3>No results found</h3>
            <p>Try different keywords or check your spelling.</p>
          </div>
        ) : (
          <div className="search-results-grid">
            {filteredVideos.map((video) => (
              <VideoCard
                key={video._id}
                video={video}
                onVideoClick={handleVideoClick}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default SearchPage;
