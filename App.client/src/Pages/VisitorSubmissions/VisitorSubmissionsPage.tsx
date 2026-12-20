import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useVisitorSubmissionStore } from '@/features/VisitorSubmissions/stores/visitorSubmissionStore';
import { SubmissionStatus, SubmissionType } from '@/features/VisitorSubmissions/types/visitorSubmission';
import type { VisitorSubmission } from '@/features/VisitorSubmissions/types/visitorSubmission';
import { 
    AlertCircle, RefreshCw, Filter, ChevronLeft, ChevronRight
} from 'lucide-react';
import { VisitorSubmissionDetailModal } from '@/Pages/VisitorSubmissions/components/VisitorSubmissionDetailModal';
import { ScheduleAppointmentModal } from '@/Pages/VisitorSubmissions/components/ScheduleAppointmentModal';
import { SubmissionFilterToolbar } from './components/SubmissionFilterToolbar';
import { SubmissionTableRow } from './components/SubmissionTableRow';

export const VisitorSubmissionsPage: React.FC = () => {
    const { t } = useTranslation();
    const { 
        submissions, 
        totalCount,
        isLoading, 
        error,
        fetchSubmissions, 
        updateSubmissionStatus, 
        deleteSubmission 
    } = useVisitorSubmissionStore();

    // Filtering & Search state
    const [searchQuery, setSearchQuery] = useState('');
    const [filterStatus, setFilterStatus] = useState<SubmissionStatus | 'ALL'>('ALL');
    const [filterType, setFilterType] = useState<SubmissionType | 'ALL'>('ALL');

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    // Modals state
    const [selectedSubmission, setSelectedSubmission] = useState<VisitorSubmission | null>(null);
    const [appointmentTarget, setAppointmentTarget] = useState<VisitorSubmission | null>(null);

    // Debounced Server-Side Fetching
    useEffect(() => {
        const timer = setTimeout(() => {
            fetchSubmissions({
                page: currentPage,
                pageSize: itemsPerPage,
                search: searchQuery.trim() || undefined,
                status: filterStatus !== 'ALL' ? filterStatus : undefined,
                type: filterType !== 'ALL' ? filterType : undefined,
            });
        }, 300);

        return () => clearTimeout(timer);
    }, [fetchSubmissions, currentPage, itemsPerPage, searchQuery, filterStatus, filterType]);

    // Handle Manual Refresh
    const handleRefresh = () => {
        fetchSubmissions({
            page: currentPage,
            pageSize: itemsPerPage,
            search: searchQuery.trim() || undefined,
            status: filterStatus !== 'ALL' ? filterStatus : undefined,
            type: filterType !== 'ALL' ? filterType : undefined,
        });
    };

    const handleResetFilters = () => {
        setSearchQuery('');
        setFilterStatus('ALL');
        setFilterType('ALL');
        setCurrentPage(1);
    };

    // Calculate Pagination bounds
    const totalRecords = totalCount ?? (Array.isArray(submissions) ? submissions.length : 0);
    const totalPages = Math.ceil(totalRecords / itemsPerPage) || 1;
    const safeSubmissions = Array.isArray(submissions) ? submissions : [];

    const handleMarkAsRead = (id: string, currentStatus: SubmissionStatus) => {
        updateSubmissionStatus(id, { isRead: true, status: currentStatus });
    };

    const handleUpdateStatus = (id: string, status: SubmissionStatus) => {
        updateSubmissionStatus(id, { status });
        if (selectedSubmission?.id === id) {
            setSelectedSubmission({ ...selectedSubmission, status });
        }
    };

    const handleDelete = async (id: string) => {
        if (window.confirm(t('submissionsBackoffice.confirmDelete', 'Are you sure you want to delete this inquiry?'))) {
            await deleteSubmission(id);
            if (selectedSubmission?.id === id) setSelectedSubmission(null);
        }
    };

    const handleRowClick = (sub: VisitorSubmission) => {
        if (!sub.isRead) {
            handleMarkAsRead(sub.id, sub.status);
            setSelectedSubmission({ ...sub, isRead: true });
        } else {
            setSelectedSubmission(sub);
        }
    };

    return (
        <div className="max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 pt-8 pb-24 sm:pb-32 space-y-6">
            {/* Header Section */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-heading font-bold text-text-heading">
                        {t('adminPages.submissions.title')}
                    </h1>
                    <p className="text-sm text-text-caption mt-1">
                        {t('adminPages.submissions.subtitle')}
                    </p>
                </div>
                <button 
                    type="button"
                    onClick={handleRefresh}
                    className="self-start sm:self-auto px-4 py-2 bg-surface-inset border border-border-subtle rounded-xl text-xs font-bold text-text-body hover:bg-state-hover transition-colors flex items-center gap-2 cursor-pointer"
                >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} /> {t('adminPages.submissions.refresh')}
                </button>
            </div>

            {/* Filtering & Search Bar */}
            <SubmissionFilterToolbar
                searchQuery={searchQuery}
                filterStatus={filterStatus}
                filterType={filterType}
                onSearchChange={(val) => { setSearchQuery(val); setCurrentPage(1); }}
                onStatusChange={(status) => { setFilterStatus(status); setCurrentPage(1); }}
                onTypeChange={(type) => { setFilterType(type); setCurrentPage(1); }}
                onReset={handleResetFilters}
            />

            {/* Error Banner */}
            {error && (
                <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive text-sm flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4" />
                        <span className="font-medium">{error}</span>
                    </div>
                </div>
            )}

            {/* Data Table */}
            <div className="border border-border-subtle rounded-xl overflow-hidden bg-surface-raised shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-start border-collapse">
                        <thead className="bg-surface-sunken/60 text-text-caption uppercase text-[11px] font-bold tracking-wider border-b border-border-subtle">
                            <tr>
                                <th className="px-4 sm:px-6 py-4">{t('submissionsBackoffice.table.client')}</th>
                                <th className="px-4 sm:px-6 py-4">{t('submissionsBackoffice.table.type')}</th>
                                <th className="px-4 sm:px-6 py-4">{t('submissionsBackoffice.table.interest')}</th>
                                <th className="px-4 sm:px-6 py-4">{t('submissionsBackoffice.kpis.scheduled')}</th>
                                <th className="px-4 sm:px-6 py-4 text-center">{t('submissionsBackoffice.table.status')}</th>
                                <th className="px-4 sm:px-6 py-4 text-end">{t('submissionsBackoffice.table.actions')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-subtle">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-16 text-center text-text-caption">
                                        <div className="flex flex-col items-center justify-center gap-3">
                                            <RefreshCw className="w-6 h-6 animate-spin text-primary" />
                                            <span className="text-sm font-medium">{t('common.loading', 'Loading...')}</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : safeSubmissions.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-16 text-center text-text-caption">
                                        <div className="flex flex-col items-center gap-3">
                                            <Filter className="w-8 h-8 opacity-40" />
                                            <span className="font-medium">{t('submissionsBackoffice.table.emptyTitle')}</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : safeSubmissions.map((sub) => (
                                <SubmissionTableRow
                                    key={sub.id}
                                    sub={sub}
                                    onRowClick={handleRowClick}
                                    onOpenAppointment={setAppointmentTarget}
                                    onDelete={handleDelete}
                                />
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Server-Side Pagination Footer */}
                <div className="p-4 bg-surface-sunken/40 border-t border-border-subtle flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-4 text-xs text-text-caption">
                        <span>
                            {totalRecords > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}–{Math.min(currentPage * itemsPerPage, totalRecords)} / <strong className="text-text-heading">{totalRecords}</strong>
                        </span>

                        <div className="flex items-center gap-2">
                            <span>{t('common.perPageLabel', 'Per page:')}</span>
                            <select
                                value={itemsPerPage}
                                onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                                className="h-8 px-2 bg-surface-inset border border-border-subtle rounded text-xs text-text-heading focus:outline-none cursor-pointer"
                            >
                                <option value={5}>5</option>
                                <option value={10}>10</option>
                                <option value={20}>20</option>
                                <option value={50}>50</option>
                            </select>
                        </div>
                    </div>

                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                            disabled={currentPage === 1}
                            className="p-2 rounded-lg border border-border-subtle bg-surface hover:bg-state-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <span className="px-3 text-xs font-bold text-text-heading">
                            {currentPage} / {totalPages}
                        </span>
                        <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                            disabled={currentPage >= totalPages || totalPages === 0}
                            className="p-2 rounded-lg border border-border-subtle bg-surface hover:bg-state-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>

            <VisitorSubmissionDetailModal 
                submission={selectedSubmission}
                isOpen={!!selectedSubmission}
                onClose={() => setSelectedSubmission(null)}
                onUpdateStatus={handleUpdateStatus}
            />

            {appointmentTarget && (
                <ScheduleAppointmentModal
                    target={appointmentTarget}
                    onClose={() => setAppointmentTarget(null)}
                />
            )}
        </div>
    );
};

export default VisitorSubmissionsPage;
