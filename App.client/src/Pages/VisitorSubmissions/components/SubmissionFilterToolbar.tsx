import React from 'react';
import { useTranslation } from 'react-i18next';
import { Search, X } from 'lucide-react';
import { SubmissionStatus, SubmissionType } from '@/features/VisitorSubmissions/types/visitorSubmission';

interface SubmissionFilterToolbarProps {
    searchQuery: string;
    filterStatus: SubmissionStatus | 'ALL';
    filterType: SubmissionType | 'ALL';
    onSearchChange: (val: string) => void;
    onStatusChange: (status: SubmissionStatus | 'ALL') => void;
    onTypeChange: (type: SubmissionType | 'ALL') => void;
    onReset: () => void;
}

export const SubmissionFilterToolbar: React.FC<SubmissionFilterToolbarProps> = ({
    searchQuery,
    filterStatus,
    filterType,
    onSearchChange,
    onStatusChange,
    onTypeChange,
    onReset,
}) => {
    const { t } = useTranslation();
    const hasActiveFilters = Boolean(searchQuery || filterStatus !== 'ALL' || filterType !== 'ALL');

    return (
        <div className="p-4 bg-surface rounded-xl border border-border-subtle shadow-sm space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* Search Field */}
                <div className="relative">
                    <Search className="absolute start-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-caption pointer-events-none" />
                    <input
                        type="text"
                        placeholder={t('submissionsBackoffice.filters.searchPlaceholder')}
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="w-full h-10 ps-10 pe-8 text-sm bg-surface-inset border border-border rounded-lg text-text-body focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all placeholder:text-text-caption/60"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => onSearchChange('')}
                            className="absolute end-3 top-1/2 -translate-y-1/2 text-text-caption hover:text-text-heading"
                            title={t('common.clear', 'Clear search')}
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>

                {/* Filter Status */}
                <div>
                    <select
                        value={filterStatus === 'ALL' ? 'ALL' : filterStatus.toString()}
                        onChange={(e) => {
                            const val = e.target.value;
                            onStatusChange(val === 'ALL' ? 'ALL' : (Number(val) as SubmissionStatus));
                        }}
                        className="w-full h-10 px-3 text-sm bg-surface-inset border border-border rounded-lg text-text-body focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                    >
                        <option value="ALL">{t('submissionsBackoffice.filters.allStatuses')}</option>
                        <option value={SubmissionStatus.Pending.toString()}>{t('submissionsBackoffice.kpis.pending')}</option>
                        <option value={SubmissionStatus.Contacted.toString()}>{t('submissionsBackoffice.status.contacted', 'Contacted')}</option>
                        <option value={SubmissionStatus.Scheduled.toString()}>{t('submissionsBackoffice.kpis.scheduled')}</option>
                        <option value={SubmissionStatus.Completed.toString()}>{t('submissionsBackoffice.kpis.completed')}</option>
                        <option value={SubmissionStatus.Archived.toString()}>{t('mediaBackoffice.status.archived', 'Archived')}</option>
                    </select>
                </div>

                {/* Filter Type */}
                <div>
                    <select
                        value={filterType === 'ALL' ? 'ALL' : filterType.toString()}
                        onChange={(e) => {
                            const val = e.target.value;
                            onTypeChange(val === 'ALL' ? 'ALL' : (Number(val) as SubmissionType));
                        }}
                        className="w-full h-10 px-3 text-sm bg-surface-inset border border-border rounded-lg text-text-body focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                    >
                        <option value="ALL">{t('submissionsBackoffice.filters.allTypes')}</option>
                        <option value={SubmissionType.GeneralInquiry.toString()}>{t('submissionsBackoffice.type.general', 'Direct Message')}</option>
                        <option value={SubmissionType.PrivateTour.toString()}>{t('submissionsBackoffice.type.consultation', 'Consultation')}</option>
                        <option value={SubmissionType.Partnership.toString()}>{t('submissionsBackoffice.type.partnership', 'Partnership')}</option>
                        <option value={SubmissionType.JobApplication.toString()}>{t('submissionsBackoffice.type.application', 'Application')}</option>
                    </select>
                </div>

                {/* Reset Filters */}
                {hasActiveFilters && (
                    <button
                        type="button"
                        onClick={onReset}
                        className="h-10 px-4 text-xs font-bold text-destructive bg-destructive/10 border border-destructive/20 rounded-lg hover:bg-destructive/20 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <X className="w-3.5 h-3.5" /> {t('common.reset', 'Reset')}
                    </button>
                )}
            </div>
        </div>
    );
};
