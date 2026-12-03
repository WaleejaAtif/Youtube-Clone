
import { useState, useEffect, useRef, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, Mic } from "lucide-react";

const MAX_HISTORY = 10;
const SUGGESTION_LIMIT = 8;
const REFRESH_TIME = 30 * 1000;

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

function Navbar({ onMenuClick, onUploadClick, onVideoSelect }) {
  const navigate = useNavigate();
  const searchRef = useRef(null);
  const loadingRef = useRef(false);
  const lastLoadRef = useRef(0);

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
  const [typedQuery, setTypedQuery] = useState("");
  const [allVideos, setAllVideos] = useState([]);
  const [videosLoaded, setVideosLoaded] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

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

  const hasTyped = typedQuery.trim().length > 0;

  const loadVideos = async () => {
    if (loadingRef.current) return;

    loadingRef.current = true;

    try {
      const response = await fetch("/api/videos");

      if (!response.ok) {
        throw new Error("Could not load videos");
      }

      const data = await response.json();

      if (Array.isArray(data)) {
        setAllVideos(data);
        lastLoadRef.current = Date.now();
      }
    } catch (error) {
      console.error("Load videos error:", error);
    } finally {
      loadingRef.current = false;
      setVideosLoaded(true);
    }
  };

  useEffect(() => {
    loadVideos();
  }, []);

  const results = useMemo(() => {
    const query = typedQuery.trim().toLowerCase();

    if (!query) return [];

    const terms = query.split(/\s+/);

    const rank = (title) => {
      const t = title.toLowerCase();

      if (t.startsWith(query)) return 0;

      if (t.split(/\s+/).some((word) => word.startsWith(query))) {
        return 1;
      }

      return 2;
    };

    return allVideos
      .filter((video) => {
        const title = (video.title || "").toLowerCase();
        return terms.every((term) => title.includes(term));
      })
      .sort(
        (a, b) =>
          rank(a.title || "") - rank(b.title || "")
      );
  }, [typedQuery, allVideos]);

  const suggestions = results.slice(0, SUGGESTION_LIMIT);

  const items = hasTyped
    ? suggestions.map((video) => ({
        type: "video",
        text: video.title,
        video,
      }))
    : searchHistory.map((item) => ({
        type: "history",
        text: item.text,
        video: item.video,
      }));

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target)
      ) {
        setShowSuggestions(false);
        setActiveIndex(-1);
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

  const saveSearchHistory = (query, video = null) => {
    if (!query?.trim()) return;

    const updated = [
      { text: query, video },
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

  const runSearch = (value) => {
    const query = value.trim();

    if (!query) return;

    const relatedVideo =
      allVideos.find((video) =>
        (video.title || "")
          .toLowerCase()
          .includes(query.toLowerCase())
      ) || null;

    saveSearchHistory(query, relatedVideo);

    setSearchQuery(query);
    setTypedQuery(query);
    setActiveIndex(-1);
    setShowSuggestions(false);
    setMobileSearchOpen(false);

    navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  // Selecting a suggestion opens Search Results, not Watch page.
  const handleItemClick = (item) => {
    if (item?.text) {
      runSearch(item.text);
    }
  };

  const handleSuggestionClick = (video) => {
    if (!video?.title) return;

    runSearch(video.title);
  };

  // Enter and search button always open the Search Results page.
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    runSearch(searchQuery);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      setShowSuggestions(false);
      setActiveIndex(-1);
      return;
    }

    if (!items.length) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setShowSuggestions(true);

      const next =
        activeIndex + 1 >= items.length
          ? -1
          : activeIndex + 1;

      setActiveIndex(next);
      setSearchQuery(
        next === -1 ? typedQuery : items[next].text
      );
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      setShowSuggestions(true);

      const previous =
        activeIndex - 1 < -1
          ? items.length - 1
          : activeIndex - 1;

      setActiveIndex(previous);
      setSearchQuery(
        previous === -1 ? typedQuery : items[previous].text
      );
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
                setTypedQuery(e.target.value);
                setActiveIndex(-1);
                setShowSuggestions(true);
              }}
              onFocus={() => {
                setShowSuggestions(true);

                if (
                  Date.now() - lastLoadRef.current > REFRESH_TIME
                ) {
                  loadVideos();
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

          {/* Search Suggestions */}
          {showSuggestions &&
            hasTyped &&
            (!videosLoaded || suggestions.length > 0) && (
              <div
                style={{
                  position: "absolute",
                  top: "calc(100% + 6px)",
                  left: "2px",
                  right: "54px",
                  backgroundColor: "#ffffff",
                  border: "1px solid #e5e5e5",
                  borderRadius: "12px",
                  boxShadow: "0 6px 20px rgba(0, 0, 0, 0.12)",
                  zIndex: 1200,
                  padding: "6px 0",
                  maxHeight: "300px",
                  overflowY: "auto",
                }}
              >
                {!videosLoaded ? (
                  <div className="suggestion-skeleton-list">
                    {Array.from({ length: 4 }).map((_, index) => (
                      <div
                        className="suggestion-skeleton"
                        key={index}
                      >
                        <div className="suggestion-skeleton-icon"></div>
                        <div className="suggestion-skeleton-line"></div>
                        <div className="suggestion-skeleton-thumbnail"></div>
                      </div>
                    ))}
                  </div>
                ) : (
                  suggestions.map((video) => (
                    <button
                      key={video._id || video.id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSuggestionClick(video);
                      }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "10px",
                        width: "100%",
                        padding: "7px 14px",
                        border: "none",
                        backgroundColor: "transparent",
                        textAlign: "left",
                        cursor: "pointer",
                        color: "#0f0f0f",
                        fontSize: "13.5px",
                        transition: "background-color 0.12s ease",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = "#f2f2f2";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = "transparent";
                      }}
                    >
                      <span
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                          minWidth: 0,
                          flex: 1,
                        }}
                      >
                        <Search
                          size={14}
                          color="#606060"
                          style={{ flexShrink: 0 }}
                        />

                        <span
                          style={{
                            fontWeight: 500,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {video.title}
                        </span>
                      </span>

                      {getThumbnail(video) && (
                        <img
                          src={getThumbnail(video)}
                          alt={video.title || "Video"}
                          style={{
                            width: "40px",
                            height: "24px",
                            objectFit: "cover",
                            borderRadius: "4px",
                            flexShrink: 0,
                          }}
                        />
                      )}
                    </button>
                  ))
                )}
              </div>
            )}

          {/* Recent Search History */}
          {showSuggestions && !hasTyped && (
            <div className="search-suggestions">
              <div className="search-message">
                Recent searches
              </div>

              {items.length === 0 && (
                <div className="search-message">
                  No recent searches
                </div>
              )}

              {items.map((item, index) => (
                <div
                  key={`${item.text}-${index}`}
                  className="search-suggestion-item history-item"
                  onMouseEnter={() => setActiveIndex(index)}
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
