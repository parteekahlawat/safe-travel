"use client";
import { useState, useRef, useEffect } from "react";
import PLACES from "@/data/bangalore-places";

const CAT_ICONS = {
  area: { icon: "📍", bg: "bg-red-100 text-red-600" },
  transit: { icon: "🚉", bg: "bg-blue-100 text-blue-600" },
  mall: { icon: "🛍", bg: "bg-purple-100 text-purple-600" },
  work: { icon: "🏢", bg: "bg-green-100 text-green-600" },
  landmark: { icon: "🏛", bg: "bg-amber-100 text-amber-600" },
  hospital: { icon: "🏥", bg: "bg-pink-100 text-pink-600" },
  college: { icon: "🎓", bg: "bg-indigo-100 text-indigo-600" },
  temple: { icon: "🛕", bg: "bg-orange-100 text-orange-600" },
  hotel: { icon: "🏨", bg: "bg-teal-100 text-teal-600" },
  food: { icon: "🍽", bg: "bg-yellow-100 text-yellow-600" },
  park: { icon: "🌳", bg: "bg-emerald-100 text-emerald-600" },
  junction: { icon: "🔀", bg: "bg-slate-100 text-slate-600" },
  market: { icon: "🛒", bg: "bg-violet-100 text-violet-600" },
  cinema: { icon: "🎬", bg: "bg-rose-100 text-rose-600" },
  sports: { icon: "🏟", bg: "bg-cyan-100 text-cyan-600" },
  govt: { icon: "🏛", bg: "bg-stone-100 text-stone-600" },
};

const AVOID_OPTIONS = [
  { group: "Reports", items: [
    { key: "checkpoint", label: "Checkpoints", color: "#dc2626" },
    { key: "patrol", label: "Patrol Cars", color: "#ea580c" },
    { key: "speed_trap", label: "Speed Traps", color: "#ca8a04" },
    { key: "drunk_driving", label: "Drunk Driving Checks", color: "#be123c" },
    { key: "camera_van", label: "Camera Vans", color: "#9f1239" },
  ]},
  { group: "Cameras", items: [
    { key: "speed", label: "Speed Cameras", color: "#d97706" },
    { key: "red_light", label: "Red Light Cameras", color: "#c2410c" },
    { key: "anpr", label: "ANPR Cameras", color: "#b45309" },
    { key: "cctv", label: "CCTV", color: "#64748b" },
  ]},
  { group: "Hotspots", items: [
    { key: "hotspot", label: "Police Hotspots", color: "#ea580c" },
  ]},
];

const RECENTS_KEY = "saferoute_recent_destinations";
const MAX_RECENTS = 5;

function loadRecents() {
  try {
    return JSON.parse(localStorage.getItem(RECENTS_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveRecent(place) {
  try {
    const recents = loadRecents().filter(
      (r) => r.name !== place.name
    );
    recents.unshift({ name: place.name, area: place.area, lat: place.lat, lng: place.lng });
    localStorage.setItem(RECENTS_KEY, JSON.stringify(recents.slice(0, MAX_RECENTS)));
  } catch {}
}

function fuzzyMatch(query, place) {
  const q = query.toLowerCase().trim();
  if (!q) return { match: false, score: 0 };

  const name = place.name.toLowerCase();
  const area = place.area.toLowerCase();
  const keywords = place.keywords || [];

  if (name === q) return { match: true, score: 100 };
  if (name.startsWith(q)) return { match: true, score: 90 };
  if (keywords.some((k) => k === q)) return { match: true, score: 85 };
  if (keywords.some((k) => k.startsWith(q))) return { match: true, score: 80 };
  if (name.includes(q)) return { match: true, score: 70 };
  if (area.startsWith(q)) return { match: true, score: 60 };
  if (keywords.some((k) => k.includes(q))) return { match: true, score: 55 };
  if (area.includes(q)) return { match: true, score: 50 };

  const words = q.split(/\s+/);
  if (words.length > 1) {
    const allMatch = words.every(
      (w) =>
        name.includes(w) ||
        area.includes(w) ||
        keywords.some((k) => k.includes(w))
    );
    if (allMatch) return { match: true, score: 65 };
  }

  return { match: false, score: 0 };
}

function highlightMatch(text, query) {
  if (!query) return text;
  const q = query.trim();
  if (!q) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <span className="text-red-600 font-semibold">{text.slice(idx, idx + q.length)}</span>
      {text.slice(idx + q.length)}
    </>
  );
}

export default function RoutePanel({
  onRoute,
  onClear,
  normalRoute,
  safeRoute,
  loading,
  avoidFilters,
  onAvoidFiltersChange,
}) {
  const [destination, setDestination] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [selectedDest, setSelectedDest] = useState(null);
  const [searchError, setSearchError] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showAvoidMenu, setShowAvoidMenu] = useState(false);
  const [recents, setRecents] = useState([]);
  const debounceRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    setRecents(loadRecents());
  }, []);

  const activeFilterCount = Object.values(avoidFilters).filter(Boolean).length;
  const totalFilters = Object.keys(avoidFilters).length;

  const toggleFilter = (key) => {
    onAvoidFiltersChange((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const selectAll = () => {
    const all = {};
    Object.keys(avoidFilters).forEach((k) => (all[k] = true));
    onAvoidFiltersChange(all);
  };

  const selectNone = () => {
    const none = {};
    Object.keys(avoidFilters).forEach((k) => (none[k] = false));
    onAvoidFiltersChange(none);
  };

  const getLocalMatches = (query) => {
    if (!query || !query.trim()) return [];
    return PLACES
      .map((p) => ({ ...p, ...fuzzyMatch(query, p) }))
      .filter((p) => p.match)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);
  };

  const searchPlace = async (query) => {
    if (!query || query.length < 1) {
      setSuggestions([]);
      setSearchError(null);
      return;
    }

    setSearchError(null);

    const localMatches = getLocalMatches(query);
    if (localMatches.length > 0) {
      setSuggestions(
        localMatches.map((p) => ({
          name: p.name,
          area: p.area,
          cat: p.cat,
          lat: p.lat,
          lng: p.lng,
          isLocal: true,
        }))
      );
    }

    if (query.length < 3) return;

    try {
      const params = new URLSearchParams({
        q: `${query}, Bengaluru, Karnataka`,
        format: "json",
        limit: "5",
        countrycodes: "in",
        viewbox: "77.35,12.75,77.85,13.25",
        bounded: "1",
        addressdetails: "1",
      });

      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?${params}`,
        { headers: { Accept: "application/json" } }
      );

      if (res.ok) {
        const data = await res.json();
        const apiResults = data.map((d) => {
          const parts = d.display_name.split(",").map((s) => s.trim());
          const name = parts[0];
          const area = parts.length > 1 ? parts[1] : "";
          return {
            name,
            area,
            cat: null,
            lat: parseFloat(d.lat),
            lng: parseFloat(d.lon),
            isLocal: false,
          };
        });

        setSuggestions((prev) => {
          const localNames = new Set(
            prev.filter((s) => s.isLocal).map((s) => s.name.toLowerCase())
          );
          const newApi = apiResults.filter(
            (r) => !localNames.has(r.name.toLowerCase())
          );
          return [...prev.filter((s) => s.isLocal), ...newApi].slice(0, 10);
        });
      }
    } catch {
      if (localMatches.length === 0) {
        setSearchError("Search failed — try a different term");
      }
    }
  };

  const handleInput = (value) => {
    setDestination(value);
    setSelectedDest(null);
    setShowDropdown(true);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => searchPlace(value), 250);
  };

  const handleFocus = () => {
    setShowDropdown(true);
  };

  const handleBlur = () => {
    setTimeout(() => setShowDropdown(false), 200);
  };

  const selectSuggestion = (s) => {
    setDestination(s.name);
    setSelectedDest({ lat: s.lat, lng: s.lng });
    setSuggestions([]);
    setShowDropdown(false);
    setSearchError(null);
    saveRecent(s);
    setRecents(loadRecents());
  };

  const handleRoute = () => {
    if (selectedDest) {
      onRoute(selectedDest);
    }
  };

  const handleClear = () => {
    setDestination("");
    setSelectedDest(null);
    setSuggestions([]);
    setSearchError(null);
    setShowDropdown(false);
    onClear();
  };

  const formatDistance = (meters) => {
    if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
    return `${Math.round(meters)} m`;
  };

  const formatDuration = (seconds) => {
    const mins = Math.round(seconds / 60);
    if (mins >= 60) return `${Math.floor(mins / 60)}h ${mins % 60}m`;
    return `${mins} min`;
  };

  const showRecentsSection = showDropdown && !destination && recents.length > 0;
  const showPopularSection = showDropdown && !destination && suggestions.length === 0;
  const showSuggestions = showDropdown && destination && suggestions.length > 0;

  const popularForDisplay = PLACES.slice(0, 8);

  return (
    <div className="absolute top-4 left-4 right-14 sm:left-4 sm:right-auto sm:w-96 z-[500]">
      <div className="bg-white rounded-xl shadow-lg overflow-visible">
        <div className="p-3">
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <div className="relative">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                    clipRule="evenodd"
                  />
                </svg>
                <input
                  ref={inputRef}
                  type="text"
                  value={destination}
                  onChange={(e) => handleInput(e.target.value)}
                  onFocus={handleFocus}
                  onBlur={handleBlur}
                  placeholder="Search destination..."
                  className="w-full pl-9 pr-4 py-2.5 bg-gray-100 rounded-lg text-sm text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500"
                />
                {destination && (
                  <button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setDestination("");
                      setSelectedDest(null);
                      setSuggestions([]);
                      setSearchError(null);
                      inputRef.current?.focus();
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </button>
                )}
              </div>

              {/* Dropdown */}
              {(showRecentsSection || showPopularSection || showSuggestions) && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg shadow-lg border border-gray-200 max-h-80 overflow-y-auto z-[600]">

                  {/* Recent searches */}
                  {showRecentsSection && (
                    <>
                      <div className="px-4 py-2 text-[10px] text-gray-400 border-b border-gray-100 font-semibold uppercase tracking-wider">
                        Recent
                      </div>
                      {recents.map((r, i) => (
                        <button
                          key={`recent-${i}`}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => selectSuggestion({ ...r, isLocal: true })}
                          className="w-full text-left px-4 py-2.5 hover:bg-gray-50 border-b border-gray-50 last:border-0 flex items-center gap-3"
                        >
                          <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm bg-gray-100 text-gray-500">
                            🕐
                          </div>
                          <div className="min-w-0">
                            <div className="font-medium text-gray-800 text-sm truncate">{r.name}</div>
                            {r.area && <div className="text-xs text-gray-400 truncate">{r.area}</div>}
                          </div>
                        </button>
                      ))}
                    </>
                  )}

                  {/* Popular places when empty */}
                  {showPopularSection && (
                    <>
                      <div className="px-4 py-2 text-[10px] text-gray-400 border-b border-gray-100 font-semibold uppercase tracking-wider">
                        Popular Destinations
                      </div>
                      {popularForDisplay.map((p, i) => {
                        const catInfo = CAT_ICONS[p.cat] || CAT_ICONS.area;
                        return (
                          <button
                            key={`popular-${i}`}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => selectSuggestion({ ...p, isLocal: true })}
                            className="w-full text-left px-4 py-2.5 hover:bg-gray-50 border-b border-gray-50 last:border-0 flex items-center gap-3"
                          >
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm ${catInfo.bg}`}>
                              {catInfo.icon}
                            </div>
                            <div className="min-w-0">
                              <div className="font-medium text-gray-800 text-sm truncate">{p.name}</div>
                              <div className="text-xs text-gray-400 truncate">{p.area}</div>
                            </div>
                          </button>
                        );
                      })}
                    </>
                  )}

                  {/* Search suggestions */}
                  {showSuggestions && (
                    <>
                      <div className="px-4 py-2 text-[10px] text-gray-400 border-b border-gray-100 font-semibold uppercase tracking-wider flex items-center justify-between">
                        <span>Results</span>
                        <span>{suggestions.length} found</span>
                      </div>
                      {suggestions.map((s, i) => {
                        const catInfo = s.cat ? (CAT_ICONS[s.cat] || CAT_ICONS.area) : null;
                        return (
                          <button
                            key={`suggestion-${i}`}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => selectSuggestion(s)}
                            className="w-full text-left px-4 py-2.5 hover:bg-gray-50 border-b border-gray-50 last:border-0 flex items-center gap-3"
                          >
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm ${
                              catInfo ? catInfo.bg : s.isLocal ? "bg-red-100 text-red-600" : "bg-gray-100 text-gray-500"
                            }`}>
                              {catInfo ? catInfo.icon : s.isLocal ? "📍" : "🔍"}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-medium text-gray-800 text-sm truncate">
                                {highlightMatch(s.name, destination)}
                              </div>
                              <div className="flex items-center gap-1.5">
                                {s.area && (
                                  <span className="text-xs text-gray-400 truncate">{s.area}</span>
                                )}
                                {s.isLocal && (
                                  <span className="text-[9px] text-green-600 bg-green-50 px-1 py-0.5 rounded font-medium">
                                    Instant
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </>
                  )}
                </div>
              )}

              {searchError && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-red-50 text-red-600 text-xs px-3 py-2 rounded-lg">
                  {searchError}
                </div>
              )}
            </div>
            {selectedDest && !normalRoute && (
              <button
                onClick={handleRoute}
                disabled={loading}
                className="px-4 py-2.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 whitespace-nowrap"
              >
                {loading ? "..." : "Go"}
              </button>
            )}
            {normalRoute && (
              <button
                onClick={handleClear}
                className="px-4 py-2.5 bg-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-300"
              >
                Clear
              </button>
            )}
          </div>

          {/* Avoid filter toggle */}
          <div className="mt-2 relative">
            <button
              onClick={() => setShowAvoidMenu(!showAvoidMenu)}
              className="w-full flex items-center justify-between px-3 py-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
            >
              <div className="flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M3 3a1 1 0 011-1h12a1 1 0 011 1v3a1 1 0 01-.293.707L12 11.414V15a1 1 0 01-.293.707l-2 2A1 1 0 018 17v-5.586L3.293 6.707A1 1 0 013 6V3z" clipRule="evenodd" />
                </svg>
                <span className="text-xs font-medium text-gray-700">
                  Avoid on route
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-semibold text-red-600 bg-red-50 px-1.5 py-0.5 rounded">
                  {activeFilterCount}/{totalFilters}
                </span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className={`h-3.5 w-3.5 text-gray-400 transition ${showAvoidMenu ? "rotate-180" : ""}`}
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </div>
            </button>

            {showAvoidMenu && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg shadow-lg border border-gray-200 z-[700] max-h-80 overflow-y-auto">
                <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100">
                  <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                    Select threats to avoid
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={selectAll}
                      className="text-[10px] text-red-600 font-medium hover:underline"
                    >
                      All
                    </button>
                    <button
                      onClick={selectNone}
                      className="text-[10px] text-gray-400 font-medium hover:underline"
                    >
                      None
                    </button>
                  </div>
                </div>

                {AVOID_OPTIONS.map((group) => (
                  <div key={group.group}>
                    <div className="px-3 pt-2 pb-1 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                      {group.group}
                    </div>
                    {group.items.map((item) => (
                      <label
                        key={item.key}
                        className="flex items-center gap-3 px-3 py-2 hover:bg-gray-50 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={avoidFilters[item.key]}
                          onChange={() => toggleFilter(item.key)}
                          className="rounded border-gray-300 text-red-600 focus:ring-red-500"
                        />
                        <div
                          className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                          style={{ background: item.color }}
                        >
                          <span className="text-white text-[7px] font-bold">
                            {item.key.slice(0, 2).toUpperCase()}
                          </span>
                        </div>
                        <span className="text-xs text-gray-700">{item.label}</span>
                      </label>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {normalRoute && (
          <div className="border-t border-gray-100 p-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between p-2 rounded-lg bg-gray-50">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-gray-400" />
                  <span className="text-sm font-medium text-gray-700">
                    Normal Route
                  </span>
                </div>
                <div className="text-sm text-gray-500">
                  {formatDistance(normalRoute.distance)} &middot;{" "}
                  {formatDuration(normalRoute.duration)}
                </div>
              </div>

              {safeRoute ? (
                <div className="flex items-center justify-between p-2 rounded-lg bg-green-50">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-green-500" />
                    <span className="text-sm font-medium text-green-700">
                      Safe Route
                    </span>
                  </div>
                  <div className="text-sm text-green-600">
                    {formatDistance(safeRoute.distance)} &middot;{" "}
                    {formatDuration(safeRoute.duration)}
                  </div>
                </div>
              ) : (
                <div className="text-xs text-gray-400 text-center py-1">
                  No police on this route — you&apos;re clear!
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
