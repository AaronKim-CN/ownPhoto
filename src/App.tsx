import { useEffect, useMemo, useRef, useState } from "react";
import {
  Album as AlbumIcon,
  ArchiveRestore,
  CalendarRange,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Cloud,
  Download,
  Ellipsis,
  FolderPlus,
  Grid2X2,
  HardDrive,
  Heart,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings2,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import PhotoImage from "./components/PhotoImage";
import { demoStore, initialAlbums, initialPhotos, type Album, type Photo } from "./data/photos";

type View = "photos" | "timeline" | "favorites" | "albums" | "recent" | "trash" | "settings";
type Sort = "newest" | "oldest" | "name";
type TimelineMode = "year" | "month" | "all";

const nav: { id: View; label: string; icon: typeof ImageIcon }[] = [
  { id: "photos", label: "All Photos", icon: ImageIcon },
  { id: "timeline", label: "Timeline", icon: CalendarRange },
  { id: "favorites", label: "Favorites", icon: Heart },
  { id: "albums", label: "Albums", icon: AlbumIcon },
  { id: "recent", label: "Recently Added", icon: Grid2X2 },
  { id: "trash", label: "Trash", icon: Trash2 },
];

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" }).format(
    new Date(date),
  );

function IconButton({
  label,
  children,
  onClick,
  active,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  onClick?: () => void;
  active?: boolean;
  className?: string;
}) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`icon-button ${active ? "bg-blue-50 text-blue-600" : ""} ${className}`}
    >
      {children}
    </button>
  );
}

function Modal({
  children,
  onClose,
  wide = false,
}: {
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  useEffect(() => {
    const close = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/35 p-4 backdrop-blur-[2px]"
      onMouseDown={onClose}
    >
      <div
        className={`animate-in max-h-[92vh] overflow-auto rounded-2xl border border-black/10 bg-[#fffefa] shadow-2xl ${wide ? "w-full max-w-4xl" : "w-full max-w-md"}`}
        onMouseDown={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState<View>("photos");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileNav, setMobileNav] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() =>
    demoStore.load("favorites", ["photo-2", "photo-4", "photo-8", "photo-16", "photo-25"]),
  );
  const [trashed, setTrashed] = useState<string[]>(() => demoStore.load("trashed", []));
  const [albums, setAlbums] = useState<Album[]>(() => demoStore.load("albums", initialAlbums));
  const [uploads, setUploads] = useState<Photo[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [viewer, setViewer] = useState<string | null>(null);
  const [showInfo, setShowInfo] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<Sort>("newest");
  const [gridSize, setGridSize] = useState(3);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [albumModal, setAlbumModal] = useState<"create" | "add" | null>(null);
  const [albumName, setAlbumName] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string[] | null>(null);
  const [activeAlbum, setActiveAlbum] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const photos = [...initialPhotos, ...uploads];
  useEffect(() => demoStore.save("favorites", favorites), [favorites]);
  useEffect(() => demoStore.save("trashed", trashed), [trashed]);
  useEffect(() => demoStore.save("albums", albums), [albums]);

  const visiblePhotos = useMemo(() => {
    let list = photos.filter((photo) =>
      view === "trash" ? trashed.includes(photo.id) : !trashed.includes(photo.id),
    );
    if (view === "favorites") list = list.filter((photo) => favorites.includes(photo.id));
    if (view === "recent") list = list.filter((_, index) => index < 12);
    if (activeAlbum)
      list = list.filter((photo) =>
        albums.find((album) => album.id === activeAlbum)?.photoIds.includes(photo.id),
      );
    const term = search.toLowerCase();
    if (term)
      list = list.filter((photo) =>
        `${photo.title} ${photo.location} ${photo.filename}`.toLowerCase().includes(term),
      );
    return [...list].sort((a, b) =>
      sort === "name"
        ? a.title.localeCompare(b.title)
        : sort === "oldest"
          ? +new Date(a.date) - +new Date(b.date)
          : +new Date(b.date) - +new Date(a.date),
    );
  }, [photos, view, favorites, trashed, activeAlbum, albums, search, sort]);

  const currentPhoto = photos.find((photo) => photo.id === viewer);
  const toggleFavorite = (id: string) =>
    setFavorites((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  const toggleSelected = (id: string) =>
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );

  const moveViewer = (direction: number) => {
    if (!viewer) return;
    const index = visiblePhotos.findIndex((photo) => photo.id === viewer);
    const next = visiblePhotos[(index + direction + visiblePhotos.length) % visiblePhotos.length];
    if (next) setViewer(next.id);
  };

  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (!viewer) return;
      if (event.key === "ArrowLeft") moveViewer(-1);
      if (event.key === "ArrowRight") moveViewer(1);
      if (event.key.toLowerCase() === "f") toggleFavorite(viewer);
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });

  const changeView = (next: View) => {
    setView(next);
    setActiveAlbum(null);
    setSelected([]);
    setMobileNav(false);
  };

  const handleFiles = (files: FileList | null) => {
    if (!files?.length) return;
    setUploadProgress(8);
    const timer = window.setInterval(() => {
      setUploadProgress((progress) => {
        if (progress === null || progress >= 92) return progress;
        return progress + 14;
      });
    }, 180);
    window.setTimeout(() => {
      clearInterval(timer);
      const added = Array.from(files).map((file, index): Photo => ({
        id: `upload-${Date.now()}-${index}`,
        title: file.name.replace(/\.[^.]+$/, ""),
        filename: file.name,
        date: new Date().toISOString(),
        width: 4032,
        height: 3024,
        size: `${(file.size / 1024 / 1024).toFixed(1)} MB`,
        camera: "Imported photo",
        location: "Location not available",
        sheet: index % 3,
        cell: (index * 4 + 6) % 12,
      }));
      setUploads((current) => [...added, ...current]);
      setUploadProgress(100);
      window.setTimeout(() => {
        setUploadOpen(false);
        setUploadProgress(null);
        changeView("recent");
      }, 500);
    }, 1500);
  };

  const deletePhotos = (ids: string[]) => {
    if (view === "trash") {
      setTrashed((current) => current.filter((id) => !ids.includes(id)));
      setUploads((current) => current.filter((photo) => !ids.includes(photo.id)));
    } else {
      setTrashed((current) => [...new Set([...current, ...ids])]);
    }
    setSelected([]);
    setViewer(null);
    setConfirmDelete(null);
  };

  const createAlbum = () => {
    if (!albumName.trim()) return;
    const album: Album = {
      id: `album-${Date.now()}`,
      name: albumName.trim(),
      photoIds: selected,
      createdAt: new Date().toISOString(),
    };
    setAlbums((current) => [album, ...current]);
    setAlbumName("");
    setAlbumModal(null);
    setSelected([]);
    changeView("albums");
  };

  const pageTitle = activeAlbum
    ? albums.find((album) => album.id === activeAlbum)?.name
    : nav.find((item) => item.id === view)?.label;
  const emptyCopy =
    view === "favorites"
      ? "Favorite photos to keep your best memories close."
      : view === "trash"
        ? "Deleted photos will appear here for review."
        : "No photos match your search.";

  return (
    <div className="flex h-dvh overflow-hidden bg-[#fdfcf9] text-[#1d1d1b]">
      <aside
        className={`sidebar ${sidebarOpen ? "w-[252px]" : "w-[76px]"} ${mobileNav ? "mobile-open" : ""}`}
      >
        <div className="flex h-[72px] items-center justify-between px-5">
          <button
            className="flex items-center gap-2.5 overflow-hidden"
            onClick={() => changeView("photos")}
            aria-label="OwnPhoto home"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-[#1d1d1b] text-white">
              <ImageIcon size={17} strokeWidth={1.8} />
            </span>
            {sidebarOpen && (
              <span className="text-[17px] font-semibold tracking-[-0.03em]">OwnPhoto</span>
            )}
          </button>
          {sidebarOpen && (
            <IconButton label="Collapse sidebar" onClick={() => setSidebarOpen(false)}>
              <PanelLeftClose size={17} />
            </IconButton>
          )}
        </div>
        {!sidebarOpen && (
          <button
            className="mx-auto mb-2 flex size-9 items-center justify-center text-stone-500 hover:text-stone-900"
            onClick={() => setSidebarOpen(true)}
          >
            <PanelLeftOpen size={17} />
          </button>
        )}
        <nav className="flex flex-1 flex-col gap-1 px-3">
          {nav.map((item) => {
            const Icon = item.icon;
            const count =
              item.id === "trash" && trashed.length
                ? trashed.length
                : item.id === "favorites" && favorites.length
                  ? favorites.length
                  : null;
            return (
              <button
                key={item.id}
                onClick={() => changeView(item.id)}
                className={`nav-item ${item.id === "timeline" ? "timeline-accent" : ""} ${view === item.id && !activeAlbum ? "active" : ""}`}
              >
                <Icon size={18} strokeWidth={1.7} />
                {sidebarOpen && <span>{item.label}</span>}
                {sidebarOpen && count ? (
                  <span className="ml-auto text-[11px] text-stone-400">{count}</span>
                ) : null}
              </button>
            );
          })}
          <div className="my-3 border-t border-stone-200/80" />
          <button
            onClick={() => changeView("settings")}
            className={`nav-item ${view === "settings" ? "active" : ""}`}
          >
            <Settings2 size={18} strokeWidth={1.7} />
            {sidebarOpen && <span>Storage Settings</span>}
          </button>
        </nav>
        <div className="m-3 border-t border-stone-200/80 pt-4">
          {sidebarOpen ? (
            <div className="px-2">
              <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-stone-500">
                <span>Cloud storage</span>
                <span>18.4 GB</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-stone-200">
                <div className="h-full w-[37%] rounded-full bg-blue-500" />
              </div>
              <p className="mt-2 text-[10px] text-stone-400">of 50 GB used</p>
            </div>
          ) : (
            <div
              className="mx-auto flex size-9 items-center justify-center text-stone-400"
              title="18.4 GB of 50 GB used"
            >
              <Cloud size={18} />
            </div>
          )}
        </div>
      </aside>

      <main className="min-w-0 flex-1 overflow-y-auto">
        <header className="sticky top-0 z-20 flex h-[72px] items-center gap-4 border-b border-stone-200/80 bg-[#fdfcf9]/90 px-5 backdrop-blur-xl lg:px-8">
          <button
            className="icon-button md:hidden"
            onClick={() => setMobileNav(true)}
            aria-label="Open navigation"
          >
            <Menu size={19} />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[17px] font-semibold tracking-[-0.02em]">
              {pageTitle || "OwnPhoto"}
            </h1>
          </div>
          {view !== "settings" && view !== "albums" && (
            <label className="search-box">
              <Search size={16} className="text-stone-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search photos"
              />
              {search && (
                <button onClick={() => setSearch("")} aria-label="Clear search">
                  <X size={14} />
                </button>
              )}
            </label>
          )}
          <button className="primary-button" onClick={() => setUploadOpen(true)}>
            <Upload size={16} />
            <span className="hidden sm:inline">Upload</span>
          </button>
        </header>

        {view === "albums" && !activeAlbum ? (
          <AlbumsPage
            albums={albums}
            photos={photos}
            onOpen={(id) => setActiveAlbum(id)}
            onCreate={() => setAlbumModal("create")}
          />
        ) : view === "settings" ? (
          <SettingsPage />
        ) : view === "timeline" ? (
          <TimelinePage
            photos={visiblePhotos}
            favorites={favorites}
            selected={selected}
            onOpen={setViewer}
            onToggleFavorite={toggleFavorite}
            onToggleSelected={toggleSelected}
            onClearSelection={() => setSelected([])}
            onAddToAlbum={() => setAlbumModal("add")}
            onDelete={() => setConfirmDelete(selected)}
          />
        ) : (
          <section className="px-5 py-7 lg:px-8 lg:py-9">
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="mb-1 text-xs font-medium uppercase tracking-[0.12em] text-stone-400">
                  {activeAlbum
                    ? "Album"
                    : view === "recent"
                      ? "Last 30 days"
                      : view === "trash"
                        ? "Recently deleted"
                        : "Your library"}
                </p>
                <h2 className="text-[28px] font-medium tracking-[-0.04em]">{pageTitle}</h2>
                <p className="mt-1 text-sm text-stone-500">
                  {visiblePhotos.length} {visiblePhotos.length === 1 ? "photo" : "photos"}
                  {view === "trash" && visiblePhotos.length > 0
                    ? " · Items remain until permanently removed"
                    : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="segmented">
                  {[2, 3, 4].map((size) => (
                    <button
                      key={size}
                      className={gridSize === size ? "active" : ""}
                      onClick={() => setGridSize(size)}
                      aria-label={`${size} column grid`}
                    >
                      {size === 2 ? <LayoutGrid size={15} /> : <Grid2X2 size={15} />}
                    </button>
                  ))}
                </div>
                <label className="select-control">
                  <SlidersHorizontal size={14} />
                  <select value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="name">Name</option>
                  </select>
                  <ChevronDown size={13} />
                </label>
              </div>
            </div>

            {selected.length > 0 && (
              <div className="sticky top-[84px] z-10 mb-5 flex items-center gap-2 rounded-xl border border-stone-200 bg-white/95 p-2 pl-4 shadow-lg shadow-stone-900/5 backdrop-blur">
                <span className="mr-auto text-sm font-medium">{selected.length} selected</span>
                {view === "trash" ? (
                  <button
                    className="secondary-button"
                    onClick={() => {
                      setTrashed((current) => current.filter((id) => !selected.includes(id)));
                      setSelected([]);
                    }}
                  >
                    <ArchiveRestore size={15} /> Restore
                  </button>
                ) : (
                  <button className="secondary-button" onClick={() => setAlbumModal("add")}>
                    <FolderPlus size={15} /> Add to album
                  </button>
                )}
                <button className="danger-button" onClick={() => setConfirmDelete(selected)}>
                  <Trash2 size={15} /> {view === "trash" ? "Delete forever" : "Move to trash"}
                </button>
                <IconButton label="Clear selection" onClick={() => setSelected([])}>
                  <X size={17} />
                </IconButton>
              </div>
            )}

            {visiblePhotos.length ? (
              <div className="photo-grid" style={{ "--cols": gridSize } as React.CSSProperties}>
                {visiblePhotos.map((photo, index) => (
                  <article
                    key={photo.id}
                    className={`photo-tile group ${selected.includes(photo.id) ? "selected" : ""}`}
                    onDoubleClick={() => setViewer(photo.id)}
                  >
                    <button
                      className="absolute inset-0 z-[1]"
                      onClick={() =>
                        selected.length ? toggleSelected(photo.id) : setViewer(photo.id)
                      }
                      aria-label={`Open ${photo.title}`}
                    />
                    <PhotoImage
                      photo={photo}
                      className="absolute inset-0 transition duration-500 group-hover:scale-[1.025]"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/45 to-transparent opacity-0 transition group-hover:opacity-100" />
                    <button
                      className={`selection-check ${selected.includes(photo.id) ? "visible" : ""}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        toggleSelected(photo.id);
                      }}
                      aria-label={`Select ${photo.title}`}
                    >
                      {selected.includes(photo.id) && <Check size={13} strokeWidth={3} />}
                    </button>
                    <button
                      className={`favorite-button ${favorites.includes(photo.id) ? "visible text-white" : ""}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        toggleFavorite(photo.id);
                      }}
                      aria-label={`Favorite ${photo.title}`}
                    >
                      <Heart
                        size={17}
                        fill={favorites.includes(photo.id) ? "currentColor" : "none"}
                      />
                    </button>
                    <div className="absolute inset-x-0 bottom-0 translate-y-2 p-4 text-white opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
                      <p className="truncate text-sm font-medium">{photo.title}</p>
                      <p className="mt-0.5 text-[11px] text-white/70">{formatDate(photo.date)}</p>
                    </div>
                    {index < 4 && view === "recent" && (
                      <span className="absolute bottom-3 left-3 rounded bg-white/90 px-2 py-1 text-[10px] font-semibold text-stone-700">
                        NEW
                      </span>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
                <div className="mb-5 flex size-12 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-400">
                  {view === "trash" ? (
                    <Trash2 size={20} />
                  ) : view === "favorites" ? (
                    <Heart size={20} />
                  ) : (
                    <ImageIcon size={20} />
                  )}
                </div>
                <h3 className="text-base font-medium">Nothing here yet</h3>
                <p className="mt-2 max-w-xs text-sm leading-6 text-stone-500">{emptyCopy}</p>
              </div>
            )}
          </section>
        )}
      </main>

      {mobileNav && (
        <button
          className="fixed inset-0 z-30 bg-black/30 md:hidden"
          onClick={() => setMobileNav(false)}
          aria-label="Close navigation"
        />
      )}

      {currentPhoto && (
        <div className="fixed inset-0 z-50 flex bg-[#11110f] text-white">
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex h-16 items-center gap-2 px-4">
              <IconButton
                label="Close viewer"
                onClick={() => setViewer(null)}
                className="text-white hover:bg-white/10 hover:text-white"
              >
                <X size={20} />
              </IconButton>
              <div className="ml-2 min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{currentPhoto.title}</p>
                <p className="text-[11px] text-white/45">{formatDate(currentPhoto.date)}</p>
              </div>
              <IconButton
                label="Favorite"
                active={favorites.includes(currentPhoto.id)}
                onClick={() => toggleFavorite(currentPhoto.id)}
                className="text-white hover:bg-white/10 hover:text-white"
              >
                <Heart
                  size={18}
                  fill={favorites.includes(currentPhoto.id) ? "currentColor" : "none"}
                />
              </IconButton>
              <IconButton
                label="Download"
                className="text-white hover:bg-white/10 hover:text-white"
                onClick={() => window.alert("Demo download prepared.")}
              >
                <Download size={18} />
              </IconButton>
              <IconButton
                label="Delete"
                className="text-white hover:bg-white/10 hover:text-white"
                onClick={() => setConfirmDelete([currentPhoto.id])}
              >
                <Trash2 size={18} />
              </IconButton>
              <IconButton
                label="Photo info"
                active={showInfo}
                className="text-white hover:bg-white/10 hover:text-white"
                onClick={() => setShowInfo(!showInfo)}
              >
                <Info size={18} />
              </IconButton>
            </div>
            <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-5 md:p-10">
              <button
                className="viewer-nav left-4"
                onClick={() => moveViewer(-1)}
                aria-label="Previous photo"
              >
                <ChevronLeft />
              </button>
              <PhotoImage photo={currentPhoto} className="viewer-photo" />
              <button
                className="viewer-nav right-4"
                onClick={() => moveViewer(1)}
                aria-label="Next photo"
              >
                <ChevronRight />
              </button>
            </div>
            <div className="flex h-14 items-center justify-center text-[11px] text-white/45">
              Use ← → to navigate · F to favorite
            </div>
          </div>
          {showInfo && (
            <aside className="hidden w-[310px] shrink-0 border-l border-white/10 bg-[#181816] p-6 md:block">
              <div className="mb-8 flex items-center justify-between">
                <h3 className="text-sm font-medium">Photo details</h3>
                <Ellipsis size={18} className="text-white/40" />
              </div>
              <dl className="space-y-6">
                {[
                  ["Filename", currentPhoto.filename],
                  ["Date taken", formatDate(currentPhoto.date)],
                  ["Dimensions", `${currentPhoto.width} × ${currentPhoto.height}`],
                  ["File size", currentPhoto.size],
                  ["Camera", currentPhoto.camera],
                  ["Location", currentPhoto.location],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="mb-1 text-[10px] font-medium uppercase tracking-[0.12em] text-white/35">
                      {label}
                    </dt>
                    <dd className="text-sm text-white/85">{value}</dd>
                  </div>
                ))}
              </dl>
            </aside>
          )}
        </div>
      )}

      {uploadOpen && (
        <Modal onClose={() => uploadProgress === null && setUploadOpen(false)}>
          <div className="p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">Upload photos</h2>
                <p className="mt-1 text-sm text-stone-500">Add images to your personal cloud.</p>
              </div>
              <IconButton label="Close" onClick={() => setUploadOpen(false)}>
                <X size={18} />
              </IconButton>
            </div>
            <button
              className="flex w-full flex-col items-center rounded-xl border border-dashed border-stone-300 bg-stone-50/70 px-6 py-12 transition hover:border-blue-400 hover:bg-blue-50/40"
              onClick={() => fileRef.current?.click()}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                handleFiles(event.dataTransfer.files);
              }}
            >
              <span className="mb-4 flex size-11 items-center justify-center rounded-full bg-white text-stone-600 shadow-sm ring-1 ring-stone-200">
                <Upload size={19} />
              </span>
              <span className="text-sm font-medium">Drop photos here or choose files</span>
              <span className="mt-2 text-xs text-stone-400">JPEG, PNG, HEIC, or WebP</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={(event) => handleFiles(event.target.files)}
            />
            {uploadProgress !== null && (
              <div className="mt-5">
                <div className="mb-2 flex justify-between text-xs">
                  <span>{uploadProgress === 100 ? "Upload complete" : "Uploading securely…"}</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-stone-200">
                  <div
                    className="h-full bg-blue-600 transition-all"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {albumModal && (
        <Modal onClose={() => setAlbumModal(null)}>
          <div className="p-6">
            {albumModal === "create" ? (
              <>
                <h2 className="text-lg font-semibold">Create album</h2>
                <p className="mt-1 text-sm text-stone-500">
                  {selected.length
                    ? `${selected.length} selected photos will be included.`
                    : "Start a new collection."}
                </p>
                <input
                  autoFocus
                  className="text-input mt-6"
                  placeholder="Album name"
                  value={albumName}
                  onChange={(event) => setAlbumName(event.target.value)}
                  onKeyDown={(event) => event.key === "Enter" && createAlbum()}
                />
                <div className="mt-6 flex justify-end gap-2">
                  <button className="secondary-button" onClick={() => setAlbumModal(null)}>
                    Cancel
                  </button>
                  <button
                    className="primary-button"
                    disabled={!albumName.trim()}
                    onClick={createAlbum}
                  >
                    Create album
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-lg font-semibold">Add to album</h2>
                <p className="mt-1 text-sm text-stone-500">
                  Choose an album for {selected.length} selected photos.
                </p>
                <div className="mt-5 space-y-2">
                  {albums.map((album) => (
                    <button
                      key={album.id}
                      className="flex w-full items-center gap-3 rounded-lg border border-stone-200 p-3 text-left hover:bg-stone-50"
                      onClick={() => {
                        setAlbums((current) =>
                          current.map((item) =>
                            item.id === album.id
                              ? { ...item, photoIds: [...new Set([...item.photoIds, ...selected])] }
                              : item,
                          ),
                        );
                        setAlbumModal(null);
                        setSelected([]);
                      }}
                    >
                      <span className="flex size-9 items-center justify-center rounded-md bg-stone-100">
                        <AlbumIcon size={16} />
                      </span>
                      <span className="flex-1 text-sm font-medium">{album.name}</span>
                      <span className="text-xs text-stone-400">{album.photoIds.length} photos</span>
                    </button>
                  ))}
                </div>
                <button
                  className="mt-3 flex items-center gap-2 text-sm font-medium text-blue-600"
                  onClick={() => setAlbumModal("create")}
                >
                  <Plus size={15} /> New album
                </button>
              </>
            )}
          </div>
        </Modal>
      )}

      {confirmDelete && (
        <Modal onClose={() => setConfirmDelete(null)}>
          <div className="p-6">
            <span className="mb-5 flex size-11 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 size={19} />
            </span>
            <h2 className="text-lg font-semibold">
              {view === "trash" ? "Delete permanently?" : "Move to trash?"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-stone-500">
              {view === "trash"
                ? "This cannot be undone. The selected photos will be permanently removed."
                : "You can restore these photos later from Trash."}
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button className="secondary-button" onClick={() => setConfirmDelete(null)}>
                Cancel
              </button>
              <button className="danger-button" onClick={() => deletePhotos(confirmDelete)}>
                {view === "trash" ? "Delete forever" : "Move to trash"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function TimelinePage({
  photos,
  favorites,
  selected,
  onOpen,
  onToggleFavorite,
  onToggleSelected,
  onClearSelection,
  onAddToAlbum,
  onDelete,
}: {
  photos: Photo[];
  favorites: string[];
  selected: string[];
  onOpen: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onToggleSelected: (id: string) => void;
  onClearSelection: () => void;
  onAddToAlbum: () => void;
  onDelete: () => void;
}) {
  const [mode, setMode] = useState<TimelineMode>("month");
  const [activeJump, setActiveJump] = useState<string | null>(null);

  const years = useMemo(() => {
    const sorted = [...photos].sort((a, b) => +new Date(b.date) - +new Date(a.date));
    const grouped = new Map<
      number,
      Map<number, { key: string; label: string; shortLabel: string; photos: Photo[] }>
    >();

    sorted.forEach((photo) => {
      const date = new Date(photo.date);
      const year = date.getFullYear();
      const month = date.getMonth();
      if (!grouped.has(year)) grouped.set(year, new Map());
      const yearMonths = grouped.get(year)!;
      if (!yearMonths.has(month)) {
        yearMonths.set(month, {
          key: `${year}-${String(month + 1).padStart(2, "0")}`,
          label: new Intl.DateTimeFormat("en-US", { month: "long" }).format(date),
          shortLabel: new Intl.DateTimeFormat("en-US", { month: "short" }).format(date),
          photos: [],
        });
      }
      yearMonths.get(month)!.photos.push(photo);
    });

    return [...grouped.entries()]
      .sort(([a], [b]) => b - a)
      .map(([year, months]) => ({
        year,
        photos: [...months.values()].flatMap((month) => month.photos),
        months: [...months.entries()].sort(([a], [b]) => b - a).map(([, month]) => month),
      }));
  }, [photos]);

  const jumpTo = (id: string) => {
    setActiveJump(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const tile = (photo: Photo, compact = false) => (
    <TimelinePhoto
      key={photo.id}
      photo={photo}
      compact={compact}
      favorite={favorites.includes(photo.id)}
      selected={selected.includes(photo.id)}
      selectionActive={selected.length > 0}
      onOpen={() => onOpen(photo.id)}
      onToggleFavorite={() => onToggleFavorite(photo.id)}
      onToggleSelected={() => onToggleSelected(photo.id)}
    />
  );

  return (
    <section className="timeline-page px-5 py-7 lg:px-8 lg:py-9">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="mb-1 text-xs font-medium uppercase tracking-[0.12em] text-stone-400">
            Rediscover your library
          </p>
          <h2 className="text-[28px] font-medium tracking-[-0.04em]">Your timeline</h2>
          <p className="mt-1 max-w-lg text-sm leading-6 text-stone-500">
            {photos.length} memories across {years.length} {years.length === 1 ? "year" : "years"},
            organized by when they happened.
          </p>
        </div>
        <div className="timeline-view-switch" role="tablist" aria-label="Timeline view">
          {(
            [
              ["year", "Year"],
              ["month", "Month"],
              ["all", "All Photos"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              role="tab"
              aria-selected={mode === value}
              className={mode === value ? "active" : ""}
              onClick={() => setMode(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {selected.length > 0 && (
        <div className="sticky top-[84px] z-10 mb-5 flex items-center gap-2 rounded-xl border border-stone-200 bg-white/95 p-2 pl-4 shadow-lg shadow-stone-900/5 backdrop-blur">
          <span className="mr-auto text-sm font-medium">{selected.length} selected</span>
          <button className="secondary-button" onClick={onAddToAlbum}>
            <FolderPlus size={15} /> Add to album
          </button>
          <button className="danger-button" onClick={onDelete}>
            <Trash2 size={15} /> Move to trash
          </button>
          <IconButton label="Clear selection" onClick={onClearSelection}>
            <X size={17} />
          </IconButton>
        </div>
      )}

      {years.length ? (
        <div className="timeline-layout">
          <div className="min-w-0">
            {mode === "year"
              ? years.map((year) => (
                  <section
                    id={`timeline-year-${year.year}`}
                    key={year.year}
                    className="timeline-year-section scroll-mt-28"
                  >
                    <div className="timeline-year-heading">
                      <span className="timeline-year-number">{year.year}</span>
                      <span>
                        {year.photos.length} {year.photos.length === 1 ? "photo" : "photos"} ·{" "}
                        {year.months.length} {year.months.length === 1 ? "month" : "months"}
                      </span>
                    </div>
                    <div className="timeline-year-months">
                      {year.months.map((month) => (
                        <div
                          id={`timeline-month-${month.key}`}
                          key={month.key}
                          className="scroll-mt-28"
                        >
                          <div className="mb-3 flex items-baseline justify-between">
                            <h3 className="text-sm font-semibold">{month.label}</h3>
                            <span className="text-[11px] text-stone-400">
                              {month.photos.length}{" "}
                              {month.photos.length === 1 ? "memory" : "memories"}
                            </span>
                          </div>
                          <div className="timeline-year-grid">
                            {month.photos.map((photo) => tile(photo, true))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                ))
              : years.map((year) => (
                  <section
                    id={`timeline-year-${year.year}`}
                    key={year.year}
                    className="timeline-year-section scroll-mt-28"
                  >
                    <div className="timeline-year-heading">
                      <span className="timeline-year-number">{year.year}</span>
                      <span>{year.photos.length} photos</span>
                    </div>
                    <div className={mode === "all" ? "space-y-9" : "space-y-12"}>
                      {year.months.map((month) => (
                        <div
                          id={`timeline-month-${month.key}`}
                          key={month.key}
                          className="scroll-mt-28"
                        >
                          <div className="mb-4 flex items-end justify-between border-b border-stone-200/80 pb-3">
                            <div>
                              <h3 className="text-xl font-medium tracking-[-0.03em]">
                                {month.label}
                              </h3>
                              <p className="mt-1 text-xs text-stone-400">
                                {month.photos.length}{" "}
                                {month.photos.length === 1 ? "photo" : "photos"}
                              </p>
                            </div>
                            <span className="text-xs font-medium text-stone-300">{year.year}</span>
                          </div>
                          <div
                            className={`timeline-photo-grid ${mode === "all" ? "is-compact" : ""}`}
                          >
                            {month.photos.map((photo) => tile(photo, mode === "all"))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
          </div>

          <aside className="timeline-rail" aria-label="Jump through timeline">
            <div className="timeline-rail-label">Jump to</div>
            <div className="timeline-rail-years">
              {years.map((year) => (
                <div key={year.year} className="timeline-rail-group">
                  <button
                    className={activeJump === `timeline-year-${year.year}` ? "active" : ""}
                    onClick={() => jumpTo(`timeline-year-${year.year}`)}
                  >
                    {year.year}
                  </button>
                  <div className="timeline-rail-months">
                    {year.months.map((month) => (
                      <button
                        key={month.key}
                        className={
                          activeJump === `timeline-month-${month.key}` ? "active" : undefined
                        }
                        onClick={() => jumpTo(`timeline-month-${month.key}`)}
                        aria-label={`Jump to ${month.label} ${year.year}`}
                      >
                        {month.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      ) : (
        <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
          <div className="mb-5 flex size-12 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-400">
            <CalendarRange size={20} />
          </div>
          <h3 className="text-base font-medium">No moments found</h3>
          <p className="mt-2 max-w-xs text-sm leading-6 text-stone-500">
            Try clearing your search to explore your full timeline.
          </p>
        </div>
      )}
    </section>
  );
}

function TimelinePhoto({
  photo,
  compact,
  favorite,
  selected,
  selectionActive,
  onOpen,
  onToggleFavorite,
  onToggleSelected,
}: {
  photo: Photo;
  compact: boolean;
  favorite: boolean;
  selected: boolean;
  selectionActive: boolean;
  onOpen: () => void;
  onToggleFavorite: () => void;
  onToggleSelected: () => void;
}) {
  return (
    <article
      className={`photo-tile timeline-photo group ${compact ? "compact" : ""} ${selected ? "selected" : ""}`}
      onDoubleClick={onOpen}
    >
      <button
        className="absolute inset-0 z-[1]"
        onClick={() => (selectionActive ? onToggleSelected() : onOpen())}
        aria-label={`Open ${photo.title}`}
      />
      <PhotoImage
        photo={photo}
        className="absolute inset-0 transition duration-500 group-hover:scale-[1.025]"
      />
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/55 via-black/10 to-transparent opacity-70 transition group-hover:opacity-100" />
      <button
        className={`selection-check ${selected ? "visible" : ""}`}
        onClick={(event) => {
          event.stopPropagation();
          onToggleSelected();
        }}
        aria-label={`Select ${photo.title}`}
      >
        {selected && <Check size={13} strokeWidth={3} />}
      </button>
      <button
        className={`favorite-button ${favorite ? "visible text-white" : ""}`}
        onClick={(event) => {
          event.stopPropagation();
          onToggleFavorite();
        }}
        aria-label={`Favorite ${photo.title}`}
      >
        <Heart size={17} fill={favorite ? "currentColor" : "none"} />
      </button>
      <div className="absolute inset-x-0 bottom-0 z-[2] p-3 text-white">
        <p className="truncate text-xs font-medium">{photo.title}</p>
        {!compact && <p className="mt-1 truncate text-[10px] text-white/70">{photo.location}</p>}
      </div>
    </article>
  );
}

function AlbumsPage({
  albums,
  photos,
  onOpen,
  onCreate,
}: {
  albums: Album[];
  photos: Photo[];
  onOpen: (id: string) => void;
  onCreate: () => void;
}) {
  return (
    <section className="px-5 py-7 lg:px-8 lg:py-9">
      <div className="mb-8 flex items-end justify-between">
        <div>
          <p className="mb-1 text-xs font-medium uppercase tracking-[0.12em] text-stone-400">
            Collections
          </p>
          <h2 className="text-[28px] font-medium tracking-[-0.04em]">Albums</h2>
          <p className="mt-1 text-sm text-stone-500">
            {albums.length} thoughtfully organized collections
          </p>
        </div>
        <button className="secondary-button" onClick={onCreate}>
          <Plus size={16} /> New album
        </button>
      </div>
      <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
        {albums.map((album) => {
          const cover = photos.find((photo) => album.photoIds.includes(photo.id)) || photos[0];
          return (
            <button key={album.id} className="group text-left" onClick={() => onOpen(album.id)}>
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-stone-100">
                <PhotoImage
                  photo={cover}
                  className="absolute inset-0 transition duration-500 group-hover:scale-[1.025]"
                />
                <div className="absolute inset-0 ring-1 ring-inset ring-black/5" />
              </div>
              <div className="mt-3 flex items-start justify-between">
                <div>
                  <h3 className="font-medium tracking-[-0.01em]">{album.name}</h3>
                  <p className="mt-1 text-xs text-stone-400">{album.photoIds.length} photos</p>
                </div>
                <ChevronRight
                  size={17}
                  className="mt-1 text-stone-300 transition group-hover:translate-x-0.5 group-hover:text-stone-600"
                />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function SettingsPage() {
  const [tested, setTested] = useState(false);
  return (
    <section className="mx-auto max-w-3xl px-5 py-10 lg:px-8 lg:py-14">
      <div className="mb-10">
        <p className="mb-1 text-xs font-medium uppercase tracking-[0.12em] text-stone-400">
          Own your cloud
        </p>
        <h2 className="text-[30px] font-medium tracking-[-0.04em]">Storage settings</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-stone-500">
          Your photos are stored in your own cloud. This preview uses a simulated connection and
          never requests real credentials.
        </p>
      </div>
      <div className="mb-6 rounded-xl border border-stone-200 bg-white">
        <div className="flex items-center gap-4 border-b border-stone-200 p-5">
          <span className="flex size-10 items-center justify-center rounded-lg bg-[#ff9900]/10 text-[#c77800]">
            <Cloud size={19} />
          </span>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold">Amazon S3</h3>
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                Demo connection
              </span>
            </div>
            <p className="mt-1 text-xs text-stone-500">Connected to a simulated private bucket</p>
          </div>
          <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <span className="size-1.5 rounded-full bg-emerald-500" /> Connected
          </span>
        </div>
        <dl className="grid gap-px bg-stone-200 sm:grid-cols-2">
          {[
            ["Bucket name", "ownphoto-library-demo"],
            ["Region", "US East (N. Virginia)"],
            ["Access", "Private"],
            ["Encryption", "AES-256 enabled"],
          ].map(([label, value]) => (
            <div key={label} className="bg-white p-5">
              <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-stone-400">
                {label}
              </dt>
              <dd className="mt-2 text-sm font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex items-center justify-between p-5">
          <div>
            <p className="text-sm font-medium">
              {tested ? "Connection verified" : "Connection is healthy"}
            </p>
            <p className="mt-1 text-xs text-stone-400">Last checked just now</p>
          </div>
          <button
            className="secondary-button"
            onClick={() => {
              setTested(true);
              setTimeout(() => setTested(false), 2500);
            }}
          >
            {tested ? <Check size={15} /> : null}
            {tested ? "Verified" : "Test connection"}
          </button>
        </div>
      </div>
      <div className="rounded-xl border border-stone-200 bg-white p-5">
        <div className="flex items-start gap-4">
          <span className="flex size-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <HardDrive size={19} />
          </span>
          <div className="flex-1">
            <div className="flex justify-between">
              <h3 className="text-sm font-semibold">Storage usage</h3>
              <span className="text-sm font-medium">
                18.4 GB <span className="font-normal text-stone-400">/ 50 GB</span>
              </span>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-stone-100">
              <div className="h-full w-[37%] rounded-full bg-blue-600" />
            </div>
            <div className="mt-4 flex gap-5 text-xs text-stone-500">
              <span>
                <i className="mr-2 inline-block size-2 rounded-full bg-blue-600" />
                Photos 17.1 GB
              </span>
              <span>
                <i className="mr-2 inline-block size-2 rounded-full bg-blue-200" />
                Other 1.3 GB
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-6 flex items-start gap-3 rounded-xl bg-stone-100/70 p-4 text-stone-500">
        <CircleHelp size={17} className="mt-0.5 shrink-0" />
        <p className="text-xs leading-5">
          This is a product demo. A production connection flow would use secure, temporary
          permissions and encrypted environment configuration—not credentials entered into this
          page.
        </p>
      </div>
    </section>
  );
}
