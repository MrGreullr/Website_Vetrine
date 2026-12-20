import type { AboutValue, Stat, Project } from "@/types/landingpage.types.ts";
import type { City, NavItem, Pillar, Property, Slide } from "@/types/landingpage.types";

export const aboutValues: AboutValue[] = [
  {
    title: "Reliable & Scalable Architecture",
    text: "Engineered with Clean Architecture principles, ensuring modularity, testability, and high maintainability across projects.",
  },
  {
    title: "Enterprise Engineering Standards",
    text: "Equipped with strict type safety, Outbox audit logging, robust authorization policies, and responsive layouts.",
  },
  {
    title: "Production Ready Foundation",
    text: "Comprehensive feature sets including media pipelines, notifications, secure auth flows, and dynamic system settings.",
  },
];

export const stats: Stat[] = [
  {
    value: "100%",
    label: "Clean Architecture",
  },
  {
    value: "99.9%",
    label: "Uptime Reliability",
  },
  {
    value: "15+",
    label: "Core Modules",
  },
  {
    value: "0",
    label: "Domain Coupling",
  },
];

export const projects: Project[] = [
  { 
    id: "item-alpha", 
    name: "Flagship Catalog Solution", 
    location: "Global Region Alpha", 
    status: "Active", 
    image: "/logo.svg", 
    href: "/catalog" 
  },
  { 
    id: "item-beta", 
    name: "Enterprise Module Beta", 
    location: "Global Region Beta", 
    status: "Active", 
    image: "/logo.svg", 
    href: "/catalog" 
  },
  { 
    id: "item-gamma", 
    name: "Integration Gateway Gamma", 
    location: "Global Region Gamma", 
    status: "Active", 
    image: "/logo.svg", 
    href: "/catalog" 
  },
];

export const pillars: Pillar[] = [
  { icon: "layers", title: "Clean Architecture", description: "Clear separation across Domain, Application, Infrastructure, and Presentation layers." },
  { icon: "shield-check", title: "Security & RBAC", description: "Fine-grained permission authorization, JWT authentication, and refresh token rotation." },
  { icon: "database", title: "Auditing & Outbox", description: "Transactional outbox pattern with automatic historical audit trail generation." },
  { icon: "cloud", title: "Storage & Pipelines", description: "Multi-provider storage adapters supporting Local, S3, and Azure Blob storage." },
];

export const properties: Property[] = [
  { id: "variant-01", type: "Standard", title: "Standard Specification", location: "Global Region", status: "Available", image: "/logo.svg", surface: 100, bedrooms: 2, bathrooms: 1, price: 1000, href: "/catalog" },
  { id: "variant-02", type: "Premium", title: "Premium Specification", location: "Global Region", status: "Available", image: "/logo.svg", surface: 150, bedrooms: 3, bathrooms: 2, price: 1500, href: "/catalog" },
  { id: "variant-03", type: "Enterprise", title: "Enterprise Specification", location: "Global Region", status: "Available", image: "/logo.svg", surface: 200, bedrooms: 4, bathrooms: 3, price: 2000, href: "/catalog" },
];

export const nav: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Catalog", href: "/catalog" },
  { label: "About", href: "/about" },
  { label: "News", href: "/actualites" },
  { label: "Contact", href: "/contact" },
];

export const company = {
  name: "Enterprise Platform",
  phone: "+1 (555) 000-0000",
  secondaryPhone: "+1 (555) 000-0001",
  phoneHref: "tel:+15550000000",
  whatsapp: "https://wa.me/15550000000",
  email: "contact@example.com",
  address: "100 Enterprise Way, Suite 500, Technology Park",
  showroomAddress: "100 Enterprise Way, Suite 500",
  workingHours: "Monday - Friday : 09:00 - 18:00",
  ouedkniss: "",
  linkedin: "https://linkedin.com/company/example",
  tiktok: "",
};

export const slides: Slide[] = [
  { image: "/logo.svg", alt: "Enterprise Platform Architecture" },
  { image: "/logo.svg", alt: "Modular Design System" },
  { image: "/logo.svg", alt: "Production Ready Fullstack Boilerplate" },
];

export const locations = ["Region Alpha", "Region Beta", "Region Gamma"];
export const propertyTypes = ["Tier 1", "Tier 2", "Tier 3"];
export const statuses = ["Available", "Reserved", "Active"];

export const cities: City[] = [
  { name: "Region Alpha", x: 50, y: 14, note: "Primary deployment zone." },
  { name: "Region Beta", x: 22, y: 20, note: "Secondary cluster." },
  { name: "Region Gamma", x: 86, y: 14, note: "Expansion zone." },
];

export const footerProjects = projects.map((p) => ({ label: p.name, href: p.href }));
export const footerProperties = properties.map((p) => ({ label: p.title, href: p.href }));

export const socials = [
  { name: "GitHub", href: "https://github.com/example" },
  { name: "LinkedIn", href: "https://linkedin.com/company/example" },
  { name: "X", href: "https://x.com/example" },
];
