import {
    Building,
    Home,
    FileText,
    Image as ImageIcon,
    Archive,
    type LucideIcon
} from 'lucide-react';

export interface EntityConfig {
    labelKey: string;
    label: string;
    icon: LucideIcon;
    badgeStyle: string;
    indicatorColor: string;
}

export const getEntityConfig = (type: string): EntityConfig => {
    switch (type.toLowerCase()) {
        case 'media':
            return {
                labelKey: 'archives.filters.media',
                label: 'Media Assets',
                icon: ImageIcon,
                badgeStyle: 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border-emerald-500/20',
                indicatorColor: 'bg-emerald-500',
            };
        case 'project':
            return {
                labelKey: 'archives.filters.catalogItems',
                label: 'Catalog Items',
                icon: Building,
                badgeStyle: 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/20',
                indicatorColor: 'bg-amber-500',
            };
        case 'unit':
            return {
                labelKey: 'archives.filters.variants',
                label: 'Variants',
                icon: Home,
                badgeStyle: 'bg-purple-500/10 text-purple-800 dark:text-purple-300 border-purple-500/20',
                indicatorColor: 'bg-purple-500',
            };
        case 'submission':
            return {
                labelKey: 'archives.filters.inquiries',
                label: 'Inquiries',
                icon: FileText,
                badgeStyle: 'bg-blue-500/10 text-blue-800 dark:text-blue-300 border-blue-500/20',
                indicatorColor: 'bg-blue-500',
            };
        default:
            return {
                labelKey: 'common.item',
                label: 'Item',
                icon: Archive,
                badgeStyle: 'bg-muted text-text-body border-border-subtle',
                indicatorColor: 'bg-muted-foreground',
            };
    }
};
