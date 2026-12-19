import { useState, useEffect, useRef } from "react";

import {
  Search,
  Bell,
  ChevronDown,
  LogOut,
  UserRound,
  Menu,
  LoaderCircle,
  FileText,
  Package,
  Truck,
  Building2,
  X,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { searchRecords } from "../../services/search.service";

function Topbar({ toggleSidebar }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const searchRef = useRef(null);
  const inputRef = useRef(null);
  const requestId = useRef(0);

  const userName = user?.name || "User";
  const userRole = user?.role || "Member";

  const initials = userName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // Logout
  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  // Search with debounce
  useEffect(() => {
    const trimmedQuery = query.trim();

    if (trimmedQuery.length < 2) {
      requestId.current += 1;
      setResults([]);
      setLoading(false);
      setError("");
      return;
    }

    const currentRequest = ++requestId.current;

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError("");

        const data = await searchRecords(trimmedQuery);

        if (currentRequest === requestId.current) {
          setResults(data.results || []);
        }
      } catch (err) {
        if (currentRequest === requestId.current) {
          setResults([]);
          setError(
            err.response?.data?.message ||
              "Unable to search. Please try again."
          );
        }
      } finally {
        if (currentRequest === requestId.current) {
          setLoading(false);
        }
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  // Keyboard shortcut: Cmd + K / Ctrl + K
  useEffect(() => {
    const handleShortcut = (event) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      }

      if (event.key === "Escape") {
        setIsOpen(false);
        inputRef.current?.blur();
      }
    };

    window.addEventListener("keydown", handleShortcut);

    return () => {
      window.removeEventListener("keydown", handleShortcut);
    };
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  const getResultIcon = (type) => {
    switch (type) {
      case "Supplier":
        return <Building2 size={17} />;

      case "Purchase Order":
        return <Package size={17} />;

      case "GRN":
        return <Truck size={17} />;

      case "Invoice":
        return <FileText size={17} />;

      default:
        return <Search size={17} />;
    }
  };

  const handleResultClick = (result) => {
  setQuery("");
  setResults([]);
  setIsOpen(false);

  navigate(`${result.path}?open=${encodeURIComponent(result.id)}`);
};
  const clearSearch = () => {
    requestId.current += 1;
    setQuery("");
    setResults([]);
    setError("");
    setLoading(false);
    inputRef.current?.focus();
  };

  return (
    <header className="app-topbar">

      {/* Left Section */}
      <div className="topbar-left">

        <button
          type="button"
          onClick={toggleSidebar}
          className="topbar-menu-button"
          aria-label="Toggle sidebar"
        >
          <Menu size={22} />
        </button>

        {/* Global Search */}
        <div
          className={`topbar-search-wrapper ${isOpen ? "search-active" : ""}`}
          ref={searchRef}
        >
          <div className="topbar-search">
            {loading ? (
              <LoaderCircle size={19} className="search-spinner" />
            ) : (
              <Search size={19} />
            )}

            <input
              ref={inputRef}
              type="text"
              placeholder="Search suppliers, invoices, orders..."
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setIsOpen(true);
              }}
              onFocus={() => setIsOpen(true)}
              aria-label="Search PoWise records"
              aria-expanded={isOpen}
              aria-controls="global-search-results"
              autoComplete="off"
            />

            {query ? (
              <button
                type="button"
                className="search-clear-button"
                onClick={clearSearch}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            ) : (
              <span className="search-shortcut">⌘ K</span>
            )}
          </div>

          {/* Search Results Dropdown */}
          {isOpen && query.trim().length >= 2 && (
            <div
              className="topbar-search-dropdown"
              id="global-search-results"
            >
              <div className="search-dropdown-heading">
                <span>SEARCH RESULTS</span>
                {!loading && results.length > 0 && (
                  <span>{results.length} found</span>
                )}
              </div>

              {loading && (
                <div className="search-message">
                  <LoaderCircle size={18} className="search-spinner" />
                  Searching PoWise...
                </div>
              )}

              {!loading && error && (
                <div className="search-message search-error">
                  {error}
                </div>
              )}

              {!loading && !error && results.length === 0 && (
                <div className="search-message">
                  No matching records found.
                </div>
              )}

              {!loading && results.length > 0 && (
                <div className="search-results-list">
                  {results.map((result) => (
                    <button
                      type="button"
                      key={`${result.type}-${result.id}`}
                      className="search-result-item"
                      onClick={() => handleResultClick(result)}
                    >
                      <div className="search-result-icon">
                        {getResultIcon(result.type)}
                      </div>

                      <div className="search-result-content">
                        <span className="search-result-type">
                          {result.type}
                        </span>

                        <strong>{result.title}</strong>

                        <span className="search-result-subtitle">
                          {result.subtitle}
                        </span>
                      </div>

                      <ChevronDown
                        size={16}
                        className="search-result-arrow"
                      />
                    </button>
                  ))}
                </div>
              )}

              <div className="search-dropdown-footer">
                Search across your organization's records
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Section */}
      <div className="topbar-right">

        <button
          type="button"
          className="topbar-icon-button"
          aria-label="Notifications"
        >
          <Bell size={21} />
          <span className="notification-dot" />
        </button>

        <div className="topbar-divider" />

        {/* User Profile */}
        <div className="topbar-user">

          <div className="topbar-avatar">
            {initials || <UserRound size={19} />}
          </div>

          <div className="topbar-user-details">
            <p>{userName}</p>
            <span>{userRole.toLowerCase()}</span>
          </div>

          <ChevronDown
            size={17}
            className="topbar-dropdown-icon"
          />

        </div>

        {/* Logout */}
        <button
          type="button"
          onClick={handleLogout}
          title="Logout"
          aria-label="Logout"
          className="topbar-logout-button"
        >
          <LogOut size={19} />
        </button>

      </div>

    </header>
  );
}

export default Topbar;
