import React from 'react';
import { useTranslation } from 'react-i18next';
import {
    Mail, Phone, Calendar, Trash2, Clock, Eye,
    Paperclip, CalendarClock, Building2
} from 'lucide-react';
import type { VisitorSubmission } from '@/features/VisitorSubmissions/types/visitorSubmission';
import { parseLocalDate } from '@/utils/dateUtils';
import { formatLocalizedDate } from '@/utils/formatDate';
import { getTypeBadge, getStatusBadge, getStatusLabel } from './submissionUtils';

interface SubmissionTableRowProps {
    sub: VisitorSubmission;
    onRowClick: (sub: VisitorSubmission) => void;
    onOpenAppointment: (sub: VisitorSubmission) => void;
    onDelete: (id: string) => void;
}

export const SubmissionTableRow: React.FC<SubmissionTableRowProps> = ({
    sub,
    onRowClick,
    onOpenAppointment,
    onDelete,
}) => {
    const { t } = useTranslation();
    // Smart Date & Time Renderer (Past, Today, Soon, Future)
    const renderAppointmentCell = () => {
        if (!sub.preferredDate) {
            return (
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onOpenAppointment(sub); }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-text-caption hover:text-primary transition-colors hover:underline cursor-pointer"
                >
                    <CalendarClock className="w-3.5 h-3.5" /> + {t('submissionsBackoffice.kpis.scheduled')}
                </button>
            );
        }

        const appDate = parseLocalDate(sub.preferredDate);
        if (!appDate) return null;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const target = new Date(appDate);
        target.setHours(0, 0, 0, 0);

        const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 3600 * 24));

        const getStatusConfig = () => {
            if (diffDays < 0) {
                return {
                    colorClass: "text-destructive/80 font-semibold",
                    iconColor: "text-destructive/80",
                    statusTag: (
                        <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-bold bg-destructive/10 text-destructive border border-destructive/20">
                            Passé ({Math.abs(diffDays)}j)
                        </span>
                    )
                };
            }
            if (diffDays === 0) {
                return {
                    colorClass: "text-amber-600 dark:text-amber-400 font-extrabold",
                    iconColor: "text-amber-500",
                    statusTag: (
                        <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 animate-pulse">
                            Aujourd'hui
                        </span>
                    )
                };
            }
            if (diffDays <= 3) {
                return {
                    colorClass: "text-amber-600 dark:text-amber-400 font-bold",
                    iconColor: "text-amber-500",
                    statusTag: (
                        <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                            Dans {diffDays}j
                        </span>
                    )
                };
            }
            
            return {
                colorClass: "text-emerald-600 dark:text-emerald-400 font-semibold",
                iconColor: "text-emerald-500",
                statusTag: (
                    <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        À venir
                    </span>
                )
            };
        };

        const { colorClass, iconColor, statusTag } = getStatusConfig();

        return (
            <div className="flex flex-col gap-1">
                <div className="flex items-center gap-1.5">
                    <span className={`flex items-center gap-1.5 text-xs ${colorClass}`}>
                        <Calendar className={`w-3.5 h-3.5 ${iconColor}`} />
                        {formatLocalizedDate(appDate, { day: '2-digit', month: '2-digit', year: 'numeric' })}
                    </span>
                    {statusTag}
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-text-caption">
                    <Clock className="w-3 h-3" />
                    {sub.preferredTimeSlot || '—'}
                </div>
            </div>
        );
    };

    return (
        <tr 
            className={`hover:bg-state-hover transition-colors cursor-pointer ${!sub.isRead ? 'bg-primary/5 font-medium' : ''}`}
            onClick={() => onRowClick(sub)}
        >
            {/* 1. Client / Contact */}
            <td className="px-6 py-4">
                <div className="font-bold text-text-heading flex items-center gap-2">
                    {!sub.isRead && (
                        <span className="w-2 h-2 rounded-full bg-primary shadow-[0_0_6px_var(--color-primary)] shrink-0" />
                    )}
                    <span className="truncate">{sub.fullName}</span>

                    {sub.hasAttachments && (
                        <Paperclip className="w-3.5 h-3.5 text-text-caption shrink-0" />
                    )}
                </div>
                <div className="flex items-center gap-3 mt-1 text-xs text-text-caption">
                    <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {sub.phone}</span>
                    {sub.email && <span className="hidden sm:flex items-center gap-1 truncate"><Mail className="w-3 h-3" /> {sub.email}</span>}
                </div>
            </td>

            {/* 2. Type */}
            <td className="px-6 py-4 whitespace-nowrap">
                {getTypeBadge(sub.type)}
            </td>

            {/* 3. Projet / Intérêt */}
            <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex items-center gap-1.5 text-text-heading text-xs font-semibold">
                    <Building2 className="w-3.5 h-3.5 text-primary" />
                    {sub.buildingName || 'Siège / Corporate'}
                </div>
                <div className="text-[11px] text-text-caption mt-0.5">
                    {sub.typologyInterest || 'N/A'}
                </div>
            </td>

            {/* 4. Date & Time RDV */}
            <td className="px-6 py-4 whitespace-nowrap">
                {renderAppointmentCell()}
            </td>

            {/* 5. Statut */}
            <td className="px-6 py-4 text-center whitespace-nowrap">
                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide border ${getStatusBadge(sub.status)}`}>
                    {getStatusLabel(sub.status)}
                </span>
            </td>

            {/* 6. Actions */}
            <td className="px-6 py-4 text-right whitespace-nowrap">
                <div className="flex items-center justify-end gap-2">
                    <button 
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onOpenAppointment(sub); }}
                        title="Fixer / Modifier RDV"
                        className="p-2 text-xs font-semibold rounded-lg bg-surface-inset hover:bg-[#e0ddd5] text-primary border border-border-subtle transition-colors flex items-center gap-1 cursor-pointer"
                    >
                        <CalendarClock className="w-4 h-4" />
                    </button>
                    <button 
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onRowClick(sub); }}
                        title="Voir le détail"
                        className="p-2 text-xs font-semibold rounded-lg bg-surface-inset hover:bg-state-hover text-text-body border border-border-subtle transition-colors flex items-center gap-1 cursor-pointer"
                    >
                        <Eye className="w-4 h-4" />
                    </button>
                    <button 
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onDelete(sub.id); }}
                        title="Supprimer"
                        className="p-2 text-xs font-semibold rounded-lg bg-surface-inset hover:bg-destructive/10 text-destructive border border-border-subtle transition-colors flex items-center gap-1 cursor-pointer"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </td>
        </tr>
    );
};
