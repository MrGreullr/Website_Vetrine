export const SubmissionType = {
    GeneralInquiry: 0,
    PrivateTour: 1,
    Partnership: 2,
    JobApplication: 3
} as const;
export type SubmissionType = (typeof SubmissionType)[keyof typeof SubmissionType];

export const SubmissionStatus = {
    Pending: 0,
    Contacted: 1,
    Scheduled: 2,
    Completed: 3,
    Archived: 4,
} as const;
export type SubmissionStatus = (typeof SubmissionStatus)[keyof typeof SubmissionStatus];

export interface MediaAssetSummary {
    id: string;
    fileName: string;
    contentType?: string;
}

export interface VisitorSubmission {
    id: string;
    fullName: string;
    phone: string;
    email?: string;
    buildingName?: string;
    typologyInterest?: string;
    message?: string;
    type: SubmissionType;
    preferredDate?: string;
    preferredTimeSlot?: string;
    status: SubmissionStatus;
    isRead: boolean;
    adminNotes?: string;
    createdAt: string;
    hasAttachments: boolean; // NEW: Replaces the need to fetch all media assets for the list
    mediaAssets?: MediaAssetSummary[];
}

// NEW: Standard Pagination Response Type
export interface PagedResult<T> {
    items: T[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}

export interface CreateVisitorSubmissionDto {
    fullName: string;
    phone: string;
    email?: string;
    buildingName?: string;
    typologyInterest?: string;
    message?: string;
    type: SubmissionType;
    preferredDate?: string;
    preferredTimeSlot?: string;
    mediaAssetIds?: string[];
}

export interface UpdateSubmissionStatusDto {
    status?: SubmissionStatus;
    isRead?: boolean;
    adminNotes?: string;
    preferredDate?: string;
    preferredTimeSlot?: string;
}

export interface VisitorSubmissionFilters {
    status?: SubmissionStatus;
    type?: SubmissionType;
    unreadOnly?: boolean;
    page?: number;
    pageSize?: number;
    search?: string;
}