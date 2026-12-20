export interface CanvasGraphicProps {
    width?: number;
    height?: number;
    color?: string;
    secondaryColor?: string;
    className?: string;
    lineWidth?: number;
}

export interface StatItem {
    id: string;
    value: string;
    label: string;
    description?: string;
    highlight?: boolean;
}

export interface Pillar { icon: "building" | "pencil" | "hammer" | "handshake" | "layers" | "shield-check" | "database" | "cloud"; title: string; description: string }

export type PropertyStatus = "Disponible" | "Réservé" | "Vendu" | "Sur demande" | string;

export interface Property {
  id: string; type: string; title: string; location: string; status: PropertyStatus; image: string;
  surface: number; bedrooms?: number; bathrooms?: number; price: number | null; href: string;
}

export type ProjectStatus = "Lancement" | "En construction" | "Livré" | "Active" | "Planning" | "Archived" | string;
export interface NavItem { label: string; href: string }
export interface Slide { image: string; alt: string }
export interface Project { id: string; name: string; location: string; status: ProjectStatus; image: string; href: string }
export interface Stat { value: string; label: string }
export interface City { name: string; x: number; y: number; note: string }
export interface SearchFilters { location: string; type: string; status: string }

export type AboutValue = {
  title: string;
  text: string;
  author?: string;
};

export type ButtonVariant = "gold" | "outline" | "outlineDark" | "ghost";
