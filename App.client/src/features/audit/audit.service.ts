import apiClient from '@/api/axiosInterceptor';
import type {
    AuditFilter,
    AuditTrail,
    SecurityLedgerEntry,
    SecurityLedgerFilter,
    LedgerVerificationResult,
    PurgeAuditsRequest,
    PurgeAuditsPreview,
    PurgeAuditsResult
} from '@/types/audit.types';
import type { PagedResult } from '@/types/PagedResult.types';

const BASE_URL = '/audits';

export const AuditService = {
    getTables: async (): Promise<Record<string, string>> => {
        const response = await apiClient.get(`${BASE_URL}/tables`);
        return response.data;
    },

    searchAudits: async (filter: AuditFilter): Promise<PagedResult<AuditTrail>> => {
        const response = await apiClient.post(`${BASE_URL}/search`, filter);
        return response.data;
    },

    getEntityHistory: async (tableName: string, primaryKey: string): Promise<AuditTrail[]> => {
        const response = await apiClient.get(`${BASE_URL}/history/${tableName}/${primaryKey}`);
        return response.data;
    },

    getSecurityLedger: async (filter: SecurityLedgerFilter): Promise<PagedResult<SecurityLedgerEntry>> => {
        const response = await apiClient.post(`${BASE_URL}/security-ledger`, filter);
        return response.data;
    },

    verifySecurityLedger: async (): Promise<LedgerVerificationResult> => {
        const response = await apiClient.get(`${BASE_URL}/security-ledger/verify`);
        return response.data;
    },

    verifyDataLedger: async (): Promise<LedgerVerificationResult> => {
        const response = await apiClient.get(`${BASE_URL}/data-ledger/verify`);
        return response.data;
    },

    getPurgePreview: async (request: PurgeAuditsRequest): Promise<PurgeAuditsPreview> => {
        const response = await apiClient.post(`${BASE_URL}/purge/preview`, request);
        return response.data;
    },

    purgeAudits: async (request: PurgeAuditsRequest): Promise<PurgeAuditsResult> => {
        const response = await apiClient.post(`${BASE_URL}/purge`, request);
        return response.data;
    }
};
