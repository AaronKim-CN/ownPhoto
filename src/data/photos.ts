export type Photo = {
  id: string;
  title: string;
  filename: string;
  date: string;
  width: number;
  height: number;
  size: string;
  camera: string;
  location: string;
  sheet: number;
  cell: number;
};

export type Album = {
  id: string;
  name: string;
  photoIds: string[];
  createdAt: string;
};

const subjects = [
  ["Garden at Dawn", "Kyoto, Japan"],
  ["Shinjuku After Rain", "Tokyo, Japan"],
  ["Amalfi Morning", "Amalfi, Italy"],
  ["Alpine Water", "Lauterbrunnen, Switzerland"],
  ["The Open Road", "Atacama, Chile"],
  ["House of Light", "Lisbon, Portugal"],
  ["Slow Sunday", "Copenhagen, Denmark"],
  ["Into the Pines", "Olympic Peninsula, USA"],
  ["Rue des Fleurs", "Provence, France"],
  ["Low Tide", "Faroe Islands"],
  ["Summer Meadow", "Cotswolds, England"],
  ["Canal Light", "Venice, Italy"],
  ["Concrete Study", "London, England"],
  ["Winter Commute", "Copenhagen, Denmark"],
  ["First Snow", "Dolomites, Italy"],
  ["Lantern Alley", "Kyoto, Japan"],
  ["North Point", "Maine, USA"],
  ["Glass & Sky", "Chicago, USA"],
  ["Morning Room", "Stockholm, Sweden"],
  ["Black Sand", "Vík, Iceland"],
  ["Green Terraces", "Bali, Indonesia"],
  ["Mountain Line", "Sri Lanka"],
  ["Palm Study", "Palm Springs, USA"],
  ["Notes & Coffee", "Paris, France"],
  ["Paris, 7:10 AM", "Paris, France"],
  ["Still Water", "Lake Louise, Canada"],
  ["White House", "Paros, Greece"],
  ["October Road", "Vermont, USA"],
  ["Market Colors", "Barcelona, Spain"],
  ["Somewhere Above", "North Atlantic"],
  ["The Crossing", "Tokyo, Japan"],
  ["Falling North", "Skógafoss, Iceland"],
  ["Quiet Gallery", "Berlin, Germany"],
  ["Last Light", "Byron Bay, Australia"],
  ["Redwood Canopy", "California, USA"],
  ["Window Seat", "Reykjavík, Iceland"],
] as const;

const cameras = ["Leica Q3", "Fujifilm X100V", "Sony α7 IV", "iPhone 15 Pro", "Canon EOS R5"];

export const initialPhotos: Photo[] = subjects.map(([title, location], index) => ({
  id: `photo-${index + 1}`,
  title,
  filename: `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.jpg`,
  date: new Date(
    2021 + (index % 5),
    (index * 5) % 12,
    3 + ((index * 7) % 24),
    8 + (index % 10),
    10,
  ).toISOString(),
  width: index % 3 === 0 ? 4032 : 6000,
  height: index % 3 === 0 ? 3024 : 4000,
  size: `${(2.8 + (index % 7) * 0.7).toFixed(1)} MB`,
  camera: cameras[index % cameras.length],
  location,
  sheet: Math.floor(index / 12),
  cell: index % 12,
}));

export const initialAlbums: Album[] = [
  {
    id: "japan",
    name: "Japan",
    photoIds: ["photo-1", "photo-2", "photo-4", "photo-16", "photo-31"],
    createdAt: "2025-02-12",
  },
  {
    id: "weekend",
    name: "Weekend Trips",
    photoIds: ["photo-3", "photo-5", "photo-10", "photo-17", "photo-34"],
    createdAt: "2025-01-28",
  },
  {
    id: "architecture",
    name: "Architecture",
    photoIds: ["photo-6", "photo-13", "photo-18", "photo-27", "photo-33"],
    createdAt: "2024-12-04",
  },
  {
    id: "nature",
    name: "Nature",
    photoIds: ["photo-4", "photo-8", "photo-11", "photo-15", "photo-20", "photo-35"],
    createdAt: "2024-10-20",
  },
];

const sheets = ["/photos/journeys.jpg", "/photos/moments.jpg", "/photos/places.jpg"];

export const photoStyle = (photo: Photo) => {
  const column = photo.cell % 4;
  const row = Math.floor(photo.cell / 4);
  return {
    backgroundImage: `url(${sheets[photo.sheet]})`,
    backgroundSize: "400% 300%",
    backgroundPosition: `${column * (100 / 3)}% ${row * 50}%`,
  };
};

export const demoStore = {
  load<T>(key: string, fallback: T): T {
    try {
      const value = localStorage.getItem(`ownphoto:${key}`);
      return value ? (JSON.parse(value) as T) : fallback;
    } catch {
      return fallback;
    }
  },
  save<T>(key: string, value: T) {
    try {
      localStorage.setItem(`ownphoto:${key}`, JSON.stringify(value));
    } catch {
      // Demo state gracefully falls back to the current session.
    }
  },
};
