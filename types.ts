export interface Note {
  content: string;
  color: string;
  date: string; // ISO string YYYY-MM-DD
  mood?: string;
  weather?: {
    temp: number;
    description: string;
    icon: string;
  };
  categories?: string[];
}

export interface AgendaState {
  currentDate: Date;
  notes: Record<string, Note>;
  selectedColor: string;
}

export const COLORS = [
  { id: "black", value: "#1a1a1a", label: "Siyah" },
  { id: "blue", value: "#2563eb", label: "Mavi" },
  { id: "red", value: "#dc2626", label: "Kırmızı" },
  { id: "green", value: "#16a34a", label: "Yeşil" },
  { id: "purple", value: "#9333ea", label: "Mor" },
  { id: "gold", value: "#ca8a04", label: "Altın" },
];
