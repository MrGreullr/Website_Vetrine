import React from 'react';
import { CalendarClock, UserCheck, Briefcase, MessageSquare } from 'lucide-react';
import { SubmissionStatus, SubmissionType } from '@/features/VisitorSubmissions/types/visitorSubmission';

export const parseStatus = (rawStatus: unknown): SubmissionStatus => {
    if (typeof rawStatus === 'number') return rawStatus as SubmissionStatus;
    if (typeof rawStatus === 'string') {
        const parsed = parseInt(rawStatus, 10);
        if (!isNaN(parsed)) return parsed as SubmissionStatus;
        const lower = rawStatus.toLowerCase();
        if (lower === 'pending') return SubmissionStatus.Pending;
        if (lower === 'contacted') return SubmissionStatus.Contacted;
        if (lower === 'scheduled') return SubmissionStatus.Scheduled;
        if (lower === 'completed') return SubmissionStatus.Completed;
        if (lower === 'archived') return SubmissionStatus.Archived;
    }
    return SubmissionStatus.Pending;
};

export const parseType = (rawType: unknown): SubmissionType => {
    if (typeof rawType === 'number') return rawType as SubmissionType;
    if (typeof rawType === 'string') {
        const parsed = parseInt(rawType, 10);
        if (!isNaN(parsed)) return parsed as SubmissionType;
        const lower = rawType.toLowerCase();
        if (lower.includes('tour') || lower.includes('privat')) return SubmissionType.PrivateTour;
        if (lower.includes('partner')) return SubmissionType.Partnership;
        if (lower.includes('job') || lower.includes('appli')) return SubmissionType.JobApplication;
        if (lower.includes('inquiry') || lower.includes('general')) return SubmissionType.GeneralInquiry;
    }
    return SubmissionType.GeneralInquiry;
};

export const getTypeBadge = (rawType: unknown): React.ReactNode => {
    const type = parseType(rawType);
    switch (type) {
        case SubmissionType.PrivateTour:
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold bg-indigo-500/10 text-indigo-600 border border-indigo-500/20 dark:bg-indigo-500/20 dark:text-indigo-400">
                    <CalendarClock className="w-3.5 h-3.5" /> Visite Privée
                </span>
            );
        case SubmissionType.Partnership:
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold bg-purple-500/10 text-purple-600 border border-purple-500/20 dark:bg-purple-500/20 dark:text-purple-400">
                    <UserCheck className="w-3.5 h-3.5" /> Partenariat
                </span>
            );
        case SubmissionType.JobApplication:
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold bg-sky-500/10 text-sky-600 border border-sky-500/20 dark:bg-sky-500/20 dark:text-sky-400">
                    <Briefcase className="w-3.5 h-3.5" /> Candidature
                </span>
            );
        case SubmissionType.GeneralInquiry:
        default:
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 dark:bg-emerald-500/20 dark:text-emerald-400">
                    <MessageSquare className="w-3.5 h-3.5" /> Message Direct
                </span>
            );
    }
};

export const getStatusBadge = (rawStatus: unknown): string => {
    const status = parseStatus(rawStatus);
    switch (status) {
        case SubmissionStatus.Pending: return 'bg-amber-500/10 text-amber-600 border-amber-500/30 dark:text-amber-400';
        case SubmissionStatus.Contacted: return 'bg-blue-500/10 text-blue-600 border-blue-500/30 dark:text-blue-400';
        case SubmissionStatus.Scheduled: return 'bg-purple-500/10 text-purple-600 border-purple-500/30 dark:text-purple-400';
        case SubmissionStatus.Completed: return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30 dark:text-emerald-400';
        case SubmissionStatus.Archived: return 'bg-gray-500/10 text-gray-500 border-gray-500/30';
        default: return 'bg-surface-sunken text-text-caption border-border-strong';
    }
};

export const getStatusLabel = (rawStatus: unknown): string => {
    const status = parseStatus(rawStatus);
    switch (status) {
        case SubmissionStatus.Pending: return 'En attente';
        case SubmissionStatus.Contacted: return 'Contacté';
        case SubmissionStatus.Scheduled: return 'RDV Planifié';
        case SubmissionStatus.Completed: return 'Traité';
        case SubmissionStatus.Archived: return 'Archivé';
        default: return 'Inconnu';
    }
};

export const formatLocalDate = (dateStr?: string, fallback: string = 'Non spécifié'): string => {
    if (!dateStr) return fallback;
    const dateOnly = dateStr.slice(0, 10);
    const [year, month, day] = dateOnly.split('-');
    if (!year || !month || !day) return dateStr;
    return `${day}/${month}/${year}`;
};

export const getAllowedStatuses = (currentStatus: SubmissionStatus): SubmissionStatus[] => {
    switch (currentStatus) {
        case SubmissionStatus.Pending:
            return [
                SubmissionStatus.Pending, 
                SubmissionStatus.Contacted, 
                SubmissionStatus.Scheduled, 
                SubmissionStatus.Completed, 
                SubmissionStatus.Archived
            ];
        case SubmissionStatus.Contacted:
            return [
                SubmissionStatus.Contacted, 
                SubmissionStatus.Scheduled, 
                SubmissionStatus.Completed, 
                SubmissionStatus.Archived
            ];
        case SubmissionStatus.Scheduled:
            return [
                SubmissionStatus.Scheduled, 
                SubmissionStatus.Contacted, 
                SubmissionStatus.Completed, 
                SubmissionStatus.Archived
            ];
        case SubmissionStatus.Completed:
            return [
                SubmissionStatus.Completed, 
                SubmissionStatus.Archived
            ];
        case SubmissionStatus.Archived:
            return [
                SubmissionStatus.Archived, 
                SubmissionStatus.Pending
            ];
        default:
            return [currentStatus];
    }
};
