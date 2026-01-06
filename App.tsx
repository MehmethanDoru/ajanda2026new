import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from "react";
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  BookOpen,
  Search,
  PenTool,
  X,
  ArrowRight,
  Type,
  Strikethrough,
  Cloud,
  Sun,
  CloudRain,
  Smile,
  Meh,
  Frown,
  Heart,
  Star,
  Clock,
} from "lucide-react";
// Using native Date constructor for ISO strings as parseISO was reported missing from date-fns
import { format, addDays, isSameDay } from "date-fns";
import { tr } from "date-fns/locale/tr";
import { COLORS, Note } from "./types";

const YEAR_START = new Date(2026, 0, 1);
const YEAR_END = new Date(2026, 11, 31);

const MOODS = [
  { id: "happy", icon: Smile, label: "Mutlu" },
  { id: "neutral", icon: Meh, label: "Normal" },
  { id: "sad", icon: Frown, label: "Üzgün" },
  { id: "love", icon: Heart, label: "Sevgi" },
  { id: "star", icon: Star, label: "Yıldız" },
];

const CATEGORIES = [
  { id: "work", label: "İş", color: "#ef4444" }, // Red
  { id: "private", label: "Özel", color: "#3b82f6" }, // Blue
  { id: "plan", label: "Plan", color: "#10b981" }, // Green
  { id: "note", label: "Not", color: "#f59e0b" }, // Orange
];

const stripHtml = (html: string) => {
  if (!html) return "";
  // Satır sonlarını boşlukla değiştirerek kelimelerin bitişik olmasını engelle
  const cleanHtml = html
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/div>/gi, " ")
    .replace(/<div>/gi, " ");
  const tmp = document.createElement("DIV");
  tmp.innerHTML = cleanHtml;
  return (tmp.textContent || tmp.innerText || "").trim().replace(/\s+/g, " ");
};

const App: React.FC = () => {
  const getInitialDate = () => {
    const today = new Date();
    if (today < YEAR_START) return YEAR_START;
    if (today > YEAR_END) return YEAR_END;
    return today;
  };

  const [currentDate, setCurrentDate] = useState(getInitialDate());
  const [notes, setNotes] = useState<Record<string, Note>>({});
  const [selectedColor, setSelectedColor] = useState(COLORS[0].value);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showIndex, setShowIndex] = useState(false);
  const [filterCategory, setFilterCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const editorRef = useRef<HTMLDivElement>(null);

  const applyStrikeThrough = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;

    const range = selection.getRangeAt(0);
    if (range.collapsed) return;

    // Check if selection is already struck through
    let parent = range.commonAncestorContainer as HTMLElement;
    if (parent.nodeType === 3) parent = parent.parentElement!;

    if (parent.classList.contains("strike-drawn")) {
      // Remove strike-through
      const text = parent.innerText;
      parent.replaceWith(text);
    } else {
      // Apply strike-through
      const span = document.createElement("span");
      span.className = "strike-drawn";
      range.surroundContents(span);
    }

    if (editorRef.current) {
      saveNote(
        currentDate,
        editorRef.current.innerHTML,
        selectedColor,
        currentNote.mood,
        currentNote.weather,
        currentNote.categories
      );
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem("agenda_2026_notes");
    if (saved) {
      setNotes(JSON.parse(saved));
    }
  }, []);

  const saveNote = useCallback(
    (
      date: Date,
      content: string,
      color: string,
      mood?: string,
      weather?: any,
      categories?: string[]
    ) => {
      const dateKey = format(date, "yyyy-MM-dd");
      setNotes((prev) => {
        const newNotes = {
          ...prev,
          [dateKey]: {
            ...prev[dateKey],
            content,
            color,
            date: dateKey,
            mood: mood !== undefined ? mood : prev[dateKey]?.mood,
            weather: weather !== undefined ? weather : prev[dateKey]?.weather,
            categories:
              categories !== undefined ? categories : prev[dateKey]?.categories,
          },
        };
        localStorage.setItem("agenda_2026_notes", JSON.stringify(newNotes));
        return newNotes;
      });
    },
    []
  );

  const fetchWeather = async (date: Date) => {
    try {
      // Basic weather fetching from Open-Meteo (Free, no key)
      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=41.0082&longitude=28.9784&current_weather=true`
      );
      const data = await res.json();
      if (data.current_weather) {
        saveNote(
          date,
          currentNote.content,
          currentNote.color,
          currentNote.mood,
          {
            temp: data.current_weather.temperature,
            description: "Güneşli", // Simplified
            icon: "sun",
          },
          currentNote.categories
        );
      }
    } catch (e) {
      console.error("Weather fetch failed", e);
    }
  };

  const updateMood = (moodId: string) => {
    saveNote(
      currentDate,
      currentNote.content,
      currentNote.color || selectedColor,
      moodId,
      currentNote.weather,
      currentNote.categories
    );
  };

  const handleNextPage = () => {
    if (currentDate >= YEAR_END) return;
    setCurrentDate((prev) => addDays(prev, 1));
  };

  const handlePrevPage = () => {
    if (currentDate <= YEAR_START) return;
    setCurrentDate((prev) => addDays(prev, -1));
  };

  const updateCategory = (categoryId: string) => {
    const currentCategories = currentNote.categories || [];
    const newCategories = currentCategories.includes(categoryId)
      ? currentCategories.filter((id) => id !== categoryId)
      : [...currentCategories, categoryId];

    saveNote(
      currentDate,
      currentNote.content,
      currentNote.color || selectedColor,
      currentNote.mood,
      currentNote.weather,
      newCategories
    );
  };

  const jumpToCategory = (categoryId: string) => {
    // Find the next occurrence of this category
    const entries = (Object.values(notes) as Note[]).sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    const match = entries.find(
      (n) => (n.categories || []).includes(categoryId) && n.date > dateKey
    );
    const firstMatch = entries.find((n) =>
      (n.categories || []).includes(categoryId)
    );

    if (match) {
      setCurrentDate(new Date(match.date));
    } else if (firstMatch) {
      setCurrentDate(new Date(firstMatch.date));
    }
  };

  const indexedNotes = useMemo(() => {
    const entries = (Object.values(notes) as Note[]).sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    if (!filterCategory) return entries;
    return entries.filter((n) => (n.categories || []).includes(filterCategory));
  }, [notes, filterCategory]);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const query = searchQuery.toLowerCase();
    return (Object.values(notes) as Note[])
      .filter(
        (note) =>
          stripHtml(note.content).toLowerCase().includes(query) ||
          note.date.includes(query)
      )
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [notes, searchQuery]);

  const dateKey = format(currentDate, "yyyy-MM-dd");
  const currentNote = notes[dateKey] || {
    content: "",
    color: selectedColor,
    date: dateKey,
  };

  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML = currentNote.content;
    }
    // Auto fetch weather if not exists for today's note
    if (!currentNote.weather && isSameDay(currentDate, new Date())) {
      fetchWeather(currentDate);
    }
  }, [dateKey]);

  return (
    <div className="flex flex-col h-[100dvh] max-h-[100dvh] max-w-md mx-auto bg-stone-100 shadow-2xl relative overflow-hidden">
      {/* Header */}
      <header className="p-4 bg-white border-b border-stone-200 flex items-center justify-between z-10 shadow-sm">
        <div className="flex items-center gap-2">
          <BookOpen className="text-stone-800" size={20} />
          <h1 className="font-bold text-stone-900 tracking-tight">
            2026 AJANDA
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowIndex(true)}
            className="p-2 hover:bg-stone-100 rounded-full transition-colors text-stone-600"
            title="Fihrist"
          >
            <BookOpen size={20} />
          </button>
          <button
            onClick={() => setShowSearch(true)}
            className="p-2 hover:bg-stone-100 rounded-full transition-colors text-stone-600"
            title="Ara"
          >
            <Search size={20} />
          </button>
          <button
            onClick={() => setCurrentDate(getInitialDate())}
            className="p-2 hover:bg-stone-100 rounded-full transition-colors text-stone-600"
            title="Bugüne Git"
          >
            <Clock size={20} />
          </button>
          <button
            onClick={() => setShowCalendar(!showCalendar)}
            className="p-2 hover:bg-stone-100 rounded-full transition-colors text-stone-600"
            title="Takvim"
          >
            <Calendar size={20} />
          </button>
        </div>
      </header>

      {/* Main Agenda Page */}
      <main className="flex-1 relative p-4 bg-stone-200 overflow-hidden flex items-center justify-center">
        <div className="w-full h-full bg-white rounded-r-xl rounded-l shadow-lg notebook-border flex flex-col relative">
          {/* Tabs Sidebar */}
          <div className="notebook-tabs">
            {CATEGORIES.map((cat) => {
              const isActive = (currentNote.categories || []).includes(cat.id);
              return (
                <div
                  key={cat.id}
                  onClick={() => updateCategory(cat.id)}
                  onDoubleClick={() => jumpToCategory(cat.id)}
                  className={`notebook-tab ${isActive ? "active" : ""}`}
                  style={{
                    backgroundColor: cat.color,
                    opacity: isActive ? 1 : 0.4,
                    transform: isActive ? "scale(1.1) translateX(5px)" : "none",
                  }}
                  title={`${cat.label} (Ekle/Çıkar)`}
                >
                  {cat.label}
                </div>
              );
            })}
          </div>

          <div className="flex-1 flex flex-col p-6 overflow-hidden min-h-0">
            <div className="flex-none flex justify-between items-start mb-4 border-b border-stone-300 pb-2">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-4xl font-black text-stone-900 leading-none">
                    {format(currentDate, "d", { locale: tr })}
                  </h2>
                  {currentNote.weather && (
                    <div className="flex items-center gap-1 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">
                      <Sun size={12} className="text-blue-500" />
                      <span className="text-[10px] font-bold text-blue-600">
                        {currentNote.weather.temp}°C
                      </span>
                    </div>
                  )}
                </div>
                <p className="text-stone-500 font-bold uppercase text-[10px] tracking-widest mt-1">
                  {format(currentDate, "MMMM yyyy", { locale: tr })}
                </p>
              </div>
              <div className="text-right flex-none">
                <p className="text-stone-800 font-black uppercase text-xs">
                  {format(currentDate, "EEEE", { locale: tr })}
                </p>
                <div className="flex gap-1 mt-2 justify-end">
                  {MOODS.map((m) => {
                    const MoodIcon = m.icon;
                    const isSelected = currentNote.mood === m.id;
                    return (
                      <button
                        key={m.id}
                        onClick={() => updateMood(m.id)}
                        className={`transition-all ${
                          isSelected
                            ? "scale-125 text-stone-900"
                            : "text-stone-300 hover:text-stone-400"
                        }`}
                        title={m.label}
                      >
                        <MoodIcon size={16} />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div
              ref={editorRef}
              contentEditable
              spellCheck="false"
              className="flex-1 min-h-0 w-full bg-transparent resize-none focus:outline-none handwritten text-2xl leading-[2.5rem] selection:bg-stone-200 overflow-y-auto lined-paper pb-20"
              data-placeholder="Notlarını buraya yaz..."
              style={{
                color: currentNote.color || selectedColor,
                backgroundAttachment: "local",
              }}
              onInput={(e) =>
                saveNote(
                  currentDate,
                  e.currentTarget.innerHTML,
                  currentNote.color || selectedColor,
                  currentNote.mood,
                  currentNote.weather,
                  currentNote.categories
                )
              }
              suppressContentEditableWarning={true}
            />
          </div>
        </div>

        {/* Quick Nav */}
        <button
          onClick={handlePrevPage}
          disabled={currentDate <= YEAR_START}
          className="absolute left-6 top-1/2 -translate-y-1/2 p-2 bg-white/80 backdrop-blur rounded-full shadow border disabled:opacity-0 active:scale-95 transition-transform"
        >
          <ChevronLeft size={24} />
        </button>
        <button
          onClick={handleNextPage}
          disabled={currentDate >= YEAR_END}
          className="absolute right-6 top-1/2 -translate-y-1/2 p-2 bg-white/80 backdrop-blur rounded-full shadow border disabled:opacity-0 active:scale-95 transition-transform"
        >
          <ChevronRight size={24} />
        </button>
      </main>

      {/* Tools */}
      <div className="p-4 bg-stone-100 border-t border-stone-200 flex justify-center">
        <div className="flex items-center gap-3 px-4 py-2 bg-white shadow-md rounded-full border border-stone-200">
          {COLORS.map((color) => (
            <button
              key={color.id}
              onClick={() => {
                setSelectedColor(color.value);
                saveNote(
                  currentDate,
                  currentNote.content,
                  color.value,
                  currentNote.mood,
                  currentNote.weather,
                  currentNote.categories
                );
              }}
              className={`w-6 h-6 rounded-full transition-transform active:scale-75 ${
                selectedColor === color.value
                  ? "scale-125 ring-2 ring-stone-400 ring-offset-2"
                  : "opacity-70"
              }`}
              style={{ backgroundColor: color.value }}
            />
          ))}
          <div className="w-px h-6 bg-stone-200 mx-1" />
          <button
            onClick={applyStrikeThrough}
            className="p-2 hover:bg-stone-100 rounded-full transition-colors text-stone-600 active:scale-90"
            title="Üstünü Çiz"
          >
            <Strikethrough size={20} />
          </button>
        </div>
      </div>

      {/* Index Modal */}
      {showIndex && (
        <div className="absolute inset-0 bg-stone-900/60 backdrop-blur-sm z-50 p-4 flex flex-col">
          <div className="bg-white w-full max-h-full rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            <div className="p-4 border-b border-stone-100 flex items-center justify-between">
              <h2 className="text-xl font-black text-stone-900">Fihrist</h2>
              <button
                onClick={() => {
                  setShowIndex(false);
                  setFilterCategory(null);
                }}
              >
                <X size={20} className="text-stone-400" />
              </button>
            </div>

            <div className="flex gap-2 p-4 bg-stone-50 border-b border-stone-100 overflow-x-auto">
              <button
                onClick={() => setFilterCategory(null)}
                className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${
                  !filterCategory
                    ? "bg-stone-900 text-white"
                    : "bg-white text-stone-400 border border-stone-200"
                }`}
              >
                Hepsi
              </button>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setFilterCategory(cat.id)}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all whitespace-nowrap`}
                  style={{
                    backgroundColor:
                      filterCategory === cat.id ? cat.color : "#fff",
                    color: filterCategory === cat.id ? "#fff" : cat.color,
                    border: `1px solid ${cat.color}`,
                  }}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-2 bg-stone-50">
              {indexedNotes.length === 0 ? (
                <p className="text-center text-stone-400 text-sm py-10">
                  Bu kategoride henüz not yok.
                </p>
              ) : (
                <div className="space-y-2">
                  {indexedNotes.map((note) => {
                    const d = new Date(note.date);
                    return (
                      <button
                        key={note.date}
                        onClick={() => {
                          setCurrentDate(d);
                          setShowIndex(false);
                          setFilterCategory(null);
                        }}
                        className="w-full text-left p-4 bg-white rounded-xl shadow-sm hover:shadow-md transition-all flex items-center justify-between group index-item"
                      >
                        <div className="flex-1 pr-4">
                          <div className="flex gap-1 mb-1">
                            {(note.categories || []).map((catId) => {
                              const cat = CATEGORIES.find(
                                (c) => c.id === catId
                              );
                              return (
                                <span
                                  key={catId}
                                  className="w-2 h-2 rounded-full"
                                  style={{ backgroundColor: cat?.color }}
                                />
                              );
                            })}
                          </div>
                          <p className="text-[10px] font-bold text-stone-400 uppercase tracking-tighter">
                            {format(d, "d MMMM yyyy, EEEE", { locale: tr })}
                          </p>
                          <p
                            className="text-stone-700 line-clamp-1 text-sm mt-1 handwritten text-lg"
                            style={{ color: note.color }}
                          >
                            {stripHtml(note.content)}
                          </p>
                        </div>
                        <ArrowRight
                          size={16}
                          className="text-stone-300 group-hover:text-stone-800 transition-colors"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Search Modal */}
      {showSearch && (
        <div className="absolute inset-0 bg-stone-900/60 backdrop-blur-sm z-50 p-4 flex flex-col">
          <div className="bg-white w-full max-h-full rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            <div className="p-4 border-b border-stone-100 flex items-center gap-3">
              <Search size={20} className="text-stone-400" />
              <input
                type="text"
                autoFocus
                placeholder="Notlarda veya tarihlerde ara..."
                className="flex-1 outline-none text-stone-800 font-medium"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button
                onClick={() => {
                  setShowSearch(false);
                  setSearchQuery("");
                }}
              >
                <X size={20} className="text-stone-400" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-2 bg-stone-50">
              {searchQuery.trim() === "" ? (
                <p className="text-center text-stone-400 text-sm py-10">
                  Aramak için bir şeyler yazın...
                </p>
              ) : searchResults.length === 0 ? (
                <p className="text-center text-stone-400 text-sm py-10">
                  Sonuç bulunamadı.
                </p>
              ) : (
                <div className="space-y-2">
                  {searchResults.map((result) => {
                    // Using new Date() instead of parseISO as result.date is YYYY-MM-DD
                    const d = new Date(result.date);
                    return (
                      <button
                        key={result.date}
                        onClick={() => {
                          setCurrentDate(d);
                          setShowSearch(false);
                          setSearchQuery("");
                        }}
                        className="w-full text-left p-4 bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow flex items-center justify-between group"
                      >
                        <div className="flex-1 pr-4">
                          <p className="text-[10px] font-bold text-stone-400 uppercase tracking-tighter">
                            {format(d, "d MMMM yyyy, EEEE", { locale: tr })}
                          </p>
                          <p
                            className="text-stone-700 line-clamp-2 text-sm mt-1 handwritten text-lg leading-tight"
                            style={{ color: result.color }}
                          >
                            {stripHtml(result.content)}
                          </p>
                        </div>
                        <ArrowRight
                          size={16}
                          className="text-stone-300 group-hover:text-stone-800 transition-colors"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Calendar Modal */}
      {showCalendar && (
        <div className="absolute inset-0 bg-stone-900/60 backdrop-blur-sm z-40 flex items-end">
          <div className="bg-white w-full rounded-t-[32px] p-6 shadow-2xl max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6 sticky top-0 bg-white pb-2">
              <h3 className="text-2xl font-black text-stone-900">2026</h3>
              <button
                onClick={() => setShowCalendar(false)}
                className="text-stone-400 hover:text-stone-900 transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-8">
              {Array.from({ length: 12 }).map((_, i) => {
                const monthDate = new Date(2026, i, 1);
                return (
                  <div key={i}>
                    <h4 className="font-bold text-stone-400 text-xs uppercase mb-3 tracking-widest">
                      {format(monthDate, "MMMM", { locale: tr })}
                    </h4>
                    <div className="grid grid-cols-7 gap-1">
                      {["P", "S", "Ç", "P", "C", "C", "P"].map((d, idx) => (
                        <span
                          key={idx}
                          className="text-[9px] text-stone-300 font-bold text-center"
                        >
                          {d}
                        </span>
                      ))}
                      {Array.from({ length: 31 }).map((_, dIdx) => {
                        const dayDate = new Date(2026, i, dIdx + 1);
                        if (dayDate.getMonth() !== i) return null;
                        const hasNote = !!notes[format(dayDate, "yyyy-MM-dd")];
                        const isCurrent = isSameDay(currentDate, dayDate);
                        return (
                          <button
                            key={dIdx}
                            onClick={() => {
                              setCurrentDate(dayDate);
                              setShowCalendar(false);
                            }}
                            className={`
                              aspect-square flex items-center justify-center rounded-lg text-xs font-bold transition-all
                              ${
                                isCurrent
                                  ? "bg-stone-900 text-white"
                                  : "text-stone-600 hover:bg-stone-100"
                              }
                              ${
                                hasNote && !isCurrent
                                  ? "border-b-2 border-stone-800 rounded-none"
                                  : ""
                              }
                            `}
                          >
                            {dIdx + 1}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <footer className="py-2 bg-stone-900 text-[8px] text-stone-500 text-center tracking-[0.3em] uppercase">
        2026 Digital Journal
      </footer>
    </div>
  );
};

export default App;
