import { Search } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import fallbackAvatar from "@/assets/avatar.png";
import { useDirectMessageRecipients } from "@/services/direct-messages";

const MIN_QUERY_LENGTH = 2;
const MAX_RESULTS = 8;

const isApplePlatform = () =>
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);

/** People search in the app header. Ctrl/⌘ + K focuses it from anywhere in the app. */
export const HeaderSearch = () => {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const listId = useId();
  const inputId = useId();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setHighlighted(0);
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  const searchEnabled = debouncedQuery.length >= MIN_QUERY_LENGTH;
  const { data = [], isFetching } = useDirectMessageRecipients(debouncedQuery, searchEnabled);
  const results = searchEnabled ? data.slice(0, MAX_RESULTS) : [];
  const showPanel = open && query.trim().length >= MIN_QUERY_LENGTH;

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  useEffect(() => {
    if (!open) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [open]);

  const openProfile = (userId: string) => {
    setOpen(false);
    setQuery("");
    navigate(`/homepage/profile/${userId}`);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" && results.length > 0) {
      event.preventDefault();
      setOpen(true);
      setHighlighted((current) => (current + 1) % results.length);
    } else if (event.key === "ArrowUp" && results.length > 0) {
      event.preventDefault();
      setHighlighted((current) => (current - 1 + results.length) % results.length);
    } else if (event.key === "Enter" && showPanel && results[highlighted]) {
      event.preventDefault();
      openProfile(results[highlighted].id);
    } else if (event.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  return (
    <div className="relative hidden min-w-[340px] flex-1 xl:block" ref={containerRef}>
      <label className="sr-only" htmlFor={inputId}>
        Search people
      </label>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-[#777587]"
      />
      <input
        aria-activedescendant={
          showPanel && results[highlighted] ? `${listId}-${results[highlighted].id}` : undefined
        }
        aria-autocomplete="list"
        aria-controls={listId}
        aria-expanded={showPanel}
        autoComplete="off"
        className="w-full rounded-full bg-[#eff4ff] py-1.5 pr-14 pl-9 text-[13px] leading-[18px] text-[#0b1c30] outline-none placeholder:text-[#777587] focus:bg-white focus:ring-2 focus:ring-[#3525cd]/20"
        id={inputId}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        placeholder="Search people..."
        ref={inputRef}
        role="combobox"
        type="search"
        value={query}
      />
      <kbd className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded bg-white px-1.5 py-0.5 text-[11px] leading-[14px] font-semibold text-[#777587] shadow-sm">
        {isApplePlatform() ? "⌘K" : "Ctrl K"}
      </kbd>

      {showPanel && (
        <div className="absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-xl bg-white p-1.5 shadow-lg ring-1 ring-[#dce9ff]">
          {results.length === 0 ? (
            <p className="px-3 py-2.5 text-[13px] text-[#777587]" role="status">
              {isFetching || !searchEnabled ? "Searching…" : `No people match “${query.trim()}”.`}
            </p>
          ) : (
            <ul aria-label="People" id={listId} role="listbox">
              {results.map((person, index) => (
                <li
                  aria-selected={index === highlighted}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 ${
                    index === highlighted ? "bg-[#eff4ff]" : ""
                  }`}
                  id={`${listId}-${person.id}`}
                  key={person.id}
                  onClick={() => openProfile(person.id)}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setHighlighted(index)}
                  role="option"
                >
                  <img
                    alt=""
                    className="size-8 shrink-0 rounded-full object-cover"
                    src={person.avatar || fallbackAvatar}
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-semibold text-[#0b1c30]">
                      {person.username}
                    </span>
                    {person.bio && (
                      <span className="block truncate text-[12px] text-[#777587]">
                        {person.bio}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
