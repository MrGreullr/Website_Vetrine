export interface AuditTrail {
    id: string;
    sequenceNumber?: number;
    tableName: string;
    primaryKey?: string;
    action: string;
    oldValues?: string;
    newValues?: string;
    affectedColumns?: string;
    recordDisplayName: string;
    userId?: string;
    userEmail?: string;
    userName: string;
    /** ISO 8601 timestamp with offset */
    timestamp: string;
    /** Groups all audit events from the same HTTP request */
    correlationId?: string;
    /** The API endpoint that triggered the change */
    requestPath?: string;
    /** Source IP address of the client */
    sourceIp?: string;
    /** User-Agent header of the client */
    userAgent?: string;
    previousHash?: string;
    hash?: string;
}

export interface AuditFilter {
    tableName?: string;
    action?: string;
    startDate?: string;
    endDate?: string;
    userEmail?: string;
    primaryKey?: string;
    pageNumber?: number;
    pageSize?: number;
}

export interface SecurityLedgerEntry {
    id: string;
    sequenceNumber: number;
    eventType: string;
    timestamp: string;
    userId?: string;
    userEmail?: string;
    success: boolean;
    details?: string;
    sourceIp?: string;
    userAgent?: string;
    correlationId?: string;
    requestPath?: string;
    previousHash?: string;
    hash?: string;
    endpointName?: string;
}

export interface SecurityLedgerFilter {
    eventType?: string;
    userId?: string;
    userEmail?: string;
    success?: boolean;
    fromDate?: string;
    toDate?: string;
    searchTerm?: string;
    pageIndex?: number;
    pageSize?: number;
}

export interface LedgerVerificationResult {
    isValid: boolean;
    totalEntries: number;
    verifiedAt: string;
    genesisHash: string;
    latestHash?: string;
    brokenSequenceNumber?: number;
    brokenEntryId?: string;
    reason?: string;
    status: string;
}

export interface PurgeAuditsRequest {
    retentionDays?: number;
    cutoffDateUtc?: string;
}

export interface PurgeAuditsPreview {
    auditTrailsCount: number;
    totalAuditsInDb: number;
    cutoffDateUtc: string;
    retentionDays: number;
}

export interface PurgeAuditsResult {
    deletedCount: number;
    cutoffDateUtc: string;
    message: string;
}
