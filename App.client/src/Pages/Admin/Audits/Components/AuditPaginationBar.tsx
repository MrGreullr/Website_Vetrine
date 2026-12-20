import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface AuditPaginationBarProps {
    pageIndex: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    onPageChange: (page: number) => void;
}

export const AuditPaginationBar: React.FC<AuditPaginationBarProps> = ({
    pageIndex,
    pageSize,
    totalCount,
    totalPages,
    onPageChange
}) => {
    const { t } = useTranslation();

    if (totalCount === 0) return null;

    const startItem = (pageIndex - 1) * pageSize + 1;
    const endItem = Math.min(pageIndex * pageSize, totalCount);

    return (
        <div className="px-4 py-3 border-t border-border-subtle bg-surface-sunken/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-caption">
            <div>
                <strong className="text-text-heading">{startItem}</strong>–
                <strong className="text-text-heading">{endItem}</strong> /{' '}
                <strong className="text-text-heading">{totalCount}</strong>
            </div>
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    disabled={pageIndex <= 1}
                    onClick={() => onPageChange(Math.max(1, pageIndex - 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border-subtle bg-surface hover:bg-state-hover text-text-body disabled:opacity-40 transition-colors cursor-pointer"
                >
                    <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                    <span>{t('common.previous', 'Previous')}</span>
                </button>
                <span className="px-2 font-mono font-bold text-text-heading">
                    {pageIndex} / {Math.max(1, totalPages)}
                </span>
                <button
                    type="button"
                    disabled={pageIndex >= totalPages}
                    onClick={() => onPageChange(Math.min(totalPages, pageIndex + 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border-subtle bg-surface hover:bg-state-hover text-text-body disabled:opacity-40 transition-colors cursor-pointer"
                >
                    <span>{t('common.next', 'Next')}</span>
                    <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </button>
            </div>
        </div>
    );
};
