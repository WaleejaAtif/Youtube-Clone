
import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, Mic } from "lucide-react";

const MAX_HISTORY = 10;

function getThumbnail(video) {
  if (!video) return "";

  const thumbnail =
    video.thumbnail ||
    video.thumbnailUrl ||
    video.thumbnailURL ||
    video.thumbnail_url ||
    video.image ||
    video.imageUrl ||
    video.imageURL;

  if (typeof thumbnail === "string") return thumbnail;

  if (typeof thumbnail === "object" && thumbnail !== null) {
    return (
      thumbnail.url ||
      thumbnail.secure_url ||
      thumbnail.src ||
      thumbnail.path ||
      ""
    );
  }

  return "";
}

function Navbar({ onMenuClick, onUploadClick }) {
  const navigate = useNavigate();
  const searchRef = useRef(null);

  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("user");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [searchHistory, setSearchHistory] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("searchHistory"));

      if (!Array.isArray(saved)) return [];

      return saved.map((item) =>
        typeof item === "string"
          ? { text: item, video: null }
          : item
      );
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  const persistHistory = (updated) => {
    setSearchHistory(updated);
    localStorage.setItem("searchHistory", JSON.stringify(updated));
  };

  const saveSearchHistory = (query) => {
    if (!query.trim()) return;

    const updated = [
      { text: query, video: null },
      ...searchHistory.filter(
        (item) =>
          item.text?.toLowerCase() !== query.toLowerCase()
      ),
    ].slice(0, MAX_HISTORY);

    persistHistory(updated);
  };

  const removeFromHistory = (item) => {
    persistHistory(
      searchHistory.filter((h) => h.text !== item)
    );
  };

  // Search only after Enter or Search button click.
  const runSearch = (value) => {
    const query = value.trim();

    if (!query) return;

    saveSearchHistory(query);

    setSearchQuery(query);
    setShowSuggestions(false);
    setMobileSearchOpen(false);

    navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  const handleItemClick = (item) => {
    if (item?.text) {
      runSearch(item.text);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    runSearch(searchQuery);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  const toggleMobileSearch = () => {
    setMobileSearchOpen((previous) => !previous);
    setShowSuggestions(false);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUser(null);
    setShowProfileMenu(false);

    navigate("/login");
  };

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <button
          className="menu-btn"
          onClick={onMenuClick}
          type="button"
          aria-label="Toggle menu"
        >
          <svg viewBox="0 0 24 24">
            <path d="M3 6h18M3 12h18M3 18h18" />
          </svg>
        </button>

        <Link to="/" className="logo" aria-label="YouTube Home">
          <svg
            className="youtube-logo-icon"
            viewBox="0 0 90 64"
          >
            <rect
              x="2"
              y="8"
              width="86"
              height="48"
              rx="13"
              fill="#FF0033"
            />
            <path d="M38 21L62 32L38 43Z" fill="white" />
          </svg>

          <span>YouTube</span>
          <sup className="logo-country">PK</sup>
        </Link>
      </div>

      <button
        className="mobile-search-btn"
        type="button"
        onClick={toggleMobileSearch}
        aria-label="Open search"
      >
        <Search size={22} />
      </button>

      <div className="navbar-center">
        <div
          className={`search-container ${
            mobileSearchOpen ? "mobile-search-active" : ""
          }`}
          ref={searchRef}
        >
          <form
            className="search-box"
            onSubmit={handleSearchSubmit}
          >
            <input
              type="text"
              placeholder="Search"
              value={searchQuery}
              autoComplete="off"
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSuggestions(false);
              }}
              onFocus={() => {
                if (!searchQuery.trim()) {
                  setShowSuggestions(true);
                }
              }}
              onKeyDown={handleKeyDown}
              aria-label="Search uploaded videos"
            />

            <button
              type="submit"
              className="search-submit"
              aria-label="Search"
            >
              <Search size={20} />
            </button>
          </form>

          {/* Recent Search History */}
          {showSuggestions && !searchQuery.trim() && (
            <div className="search-suggestions">
              <div className="search-message">
                Recent searches
              </div>

              {searchHistory.length === 0 && (
                <div className="search-message">
                  No recent searches
                </div>
              )}

              {searchHistory.map((item, index) => (
                <div
                  key={`${item.text}-${index}`}
                  className="search-suggestion-item history-item"
                  onClick={() => handleItemClick(item)}
                >
                  {getThumbnail(item.video) ? (
                    <img
                      src={getThumbnail(item.video)}
                      alt={item.video?.title || "Video"}
                      className="history-thumbnail"
                    />
                  ) : (
                    <span className="history-icon">◷</span>
                  )}

                  <span className="suggestion-text">
                    {item.text}
                  </span>

                  <button
                    type="button"
                    aria-label={`Remove ${item.text}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFromHistory(item.text);
                    }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          className="icon-button mic-button mic-btn"
          aria-label="Voice search"
        >
          <Mic size={23} />
        </button>
      </div>

      <div className="navbar-actions">
        <button
          className="create-btn"
          onClick={onUploadClick}
          type="button"
        >
          <svg viewBox="0 0 24 24">
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span>Create</span>
        </button>

        <button
          className="notification-btn"
          type="button"
          aria-label="Notifications"
        >
          <svg viewBox="0 0 24 24">
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
          </svg>
          <span className="notification-badge">9+</span>
        </button>

        {user ? (
          <>
            <button
              className="profile"
              onClick={() =>
                setShowProfileMenu((previous) => !previous)
              }
              type="button"
              aria-label="Profile"
            >
              {(user.name || user.username || "U")
                .charAt(0)
                .toUpperCase()}
            </button>

            {showProfileMenu && (
              <div className="profile-dropdown">
                <p>{user.name || user.username || "User"}</p>
                <p>{user.email}</p>
                <hr />

                <button
                  onClick={handleLogout}
                  type="button"
                >
                  Sign out
                </button>
              </div>
            )}
          </>
        ) : (
          <Link to="/login" className="signin-btn">
            Sign in
          </Link>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
