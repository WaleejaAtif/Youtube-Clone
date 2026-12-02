import { useState, useEffect, useRef, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";

const MAX_HISTORY = 10;
const SUGGESTION_LIMIT = 8;
const REFRESH_TIME = 30 * 1000;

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
  const [showAll, setShowAll] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const [searchHistory, setSearchHistory] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("searchHistory"));
      return Array.isArray(saved) ? saved : [];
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
      if (!response.ok) throw new Error("Could not load videos");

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
      if (t.split(/\s+/).some((word) => word.startsWith(query))) return 1;
      return 2;
    };

    return allVideos
      .filter((video) => {
        const title = (video.title || "").toLowerCase();
        return terms.every((term) => title.includes(term));
      })
      .sort((a, b) => rank(a.title || "") - rank(b.title || ""));
  }, [typedQuery, allVideos]);

  const suggestions = showAll ? results : results.slice(0, SUGGESTION_LIMIT);

  const items = hasTyped
    ? suggestions.map((video) => ({
        type: "video",
        text: video.title,
        video,
      }))
    : searchHistory.map((text) => ({ type: "history", text }));

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSuggestions(false);
        setActiveIndex(-1);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const persistHistory = (updated) => {
    setSearchHistory(updated);
    localStorage.setItem("searchHistory", JSON.stringify(updated));
  };

  const saveSearchHistory = (query) => {
    persistHistory(
      [
        query,
        ...searchHistory.filter(
          (item) => item.toLowerCase() !== query.toLowerCase()
        ),
      ].slice(0, MAX_HISTORY)
    );
  };

  const removeFromHistory = (item) => {
    persistHistory(searchHistory.filter((h) => h !== item));
  };

  const runSearch = (value) => {
    const query = value.trim();
    if (!query) return;

    saveSearchHistory(query);
    setSearchQuery(query);
    setTypedQuery(query);
    setActiveIndex(-1);
    setShowAll(false);
    setShowSuggestions(false);
    setMobileSearchOpen(false);

    navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  const openVideo = (video) => {
    if (!video?._id) return;

    saveSearchHistory(video.title);
    setShowSuggestions(false);
    setShowAll(false);
    setActiveIndex(-1);
    setMobileSearchOpen(false);

    if (onVideoSelect) {
      onVideoSelect(video);
    }

    navigate(`/watch/${video._id}`, {
      state: { video },
    });
  };

  const handleItemClick = (item) => {
    if (item.type === "video") {
      openVideo(item.video);
    } else {
      runSearch(item.text);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const active = items[activeIndex];
    runSearch(active ? active.text : searchQuery);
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
      const next = activeIndex + 1 >= items.length ? -1 : activeIndex + 1;
      setActiveIndex(next);
      setSearchQuery(next === -1 ? typedQuery : items[next].text);
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      setShowSuggestions(true);
      const prev = activeIndex - 1 < -1 ? items.length - 1 : activeIndex - 1;
      setActiveIndex(prev);
      setSearchQuery(prev === -1 ? typedQuery : items[prev].text);
    }

    if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      handleItemClick(items[activeIndex]);
    }
  };

  const renderTitle = (text) => {
    const base = typedQuery.trim();

    if (base && text.toLowerCase().startsWith(base.toLowerCase())) {
      return (
        <>
          {text.slice(0, base.length)}
          <b>{text.slice(base.length)}</b>
        </>
      );
    }

    return text;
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

  const dropdownVisible =
    showSuggestions &&
    (!hasTyped || suggestions.length > 0 || showAll || !videosLoaded);

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <button
          className="menu-btn"
          onClick={onMenuClick}
          type="button"
          aria-label="Toggle menu"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 6h18M3 12h18M3 18h18" />
          </svg>
        </button>

        <Link to="/" className="logo" aria-label="YouTube Home">
          <svg className="youtube-logo-icon" viewBox="0 0 90 64">
            <rect x="2" y="8" width="86" height="48" rx="13" fill="#FF0033" />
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
        <svg viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-4-4" />
        </svg>
      </button>

      <div className="navbar-center">
        <div
          className={`search-container ${
            mobileSearchOpen ? "mobile-search-active" : ""
          }`}
          ref={searchRef}
        >
          <form className="search-box" onSubmit={handleSearchSubmit}>
            <input
              type="text"
              placeholder="Search"
              value={searchQuery}
              autoComplete="off"
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setTypedQuery(e.target.value);
                setActiveIndex(-1);
                setShowAll(false);
                setShowSuggestions(true);
              }}
              onFocus={() => {
                setShowSuggestions(true);
                if (Date.now() - lastLoadRef.current > REFRESH_TIME) {
                  loadVideos();
                }
              }}
              onKeyDown={handleKeyDown}
              aria-label="Search uploaded videos"
            />

            <button type="submit" className="search-submit" aria-label="Search">
              <svg viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>
            </button>
          </form>

          {dropdownVisible && (
            <div className="search-suggestions">
              {!hasTyped && (
                <>
                  {searchHistory.length === 0 && (
                    <div className="search-message">No recent searches</div>
                  )}

                  {items.map((item, index) => (
                    <div
                      key={`${item.text}-${index}`}
                      className="search-suggestion-item"
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => handleItemClick(item)}
                    >
                      <span>◷</span>
                      <span className="suggestion-text">{item.text}</span>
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
                </>
              )}

              {hasTyped && !videosLoaded && (
                <div className="search-message">Loading...</div>
              )}

              {hasTyped && videosLoaded && showAll && suggestions.length === 0 && (
                <div className="search-message">No videos found</div>
              )}

              {hasTyped &&
                items.map((item, index) => (
                  <div
                    key={item.video._id}
                    className="search-suggestion-item"
                    style={{
                      background:
                        index === activeIndex ? "#3f3f3f" : "transparent",
                    }}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => handleItemClick(item)}
                  >
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7" />
                      <path d="m20 20-4-4" />
                    </svg>
                    <span className="suggestion-text">
                      {renderTitle(item.text)}
                    </span>
                    {showAll && item.video.user?.name && (
                      <span className="suggestion-channel">
                        {item.video.user.name}
                      </span>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>

        <button className="mic-btn" type="button" aria-label="Voice search">
          <svg viewBox="0 0 24 24">
            <rect x="9" y="2" width="6" height="13" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v4M9 22h6" />
          </svg>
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
              onClick={() => setShowProfileMenu((previous) => !previous)}
              type="button"
              aria-label="Profile"
            >
              {(user.name || user.username || "U").charAt(0).toUpperCase()}
            </button>

            {showProfileMenu && (
              <div className="profile-dropdown">
                <p>{user.name || user.username || "User"}</p>
                <p>{user.email}</p>
                <hr />
                <button onClick={handleLogout} type="button">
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