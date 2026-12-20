import type { TFunction } from 'i18next';
import { SubmissionType, SubmissionStatus } from '@/features/VisitorSubmissions/types/visitorSubmission';

/**
 * Returns localized string for RealEstate Project Status.
 */
export function getLocalizedProjectStatus(status: string | undefined | null, t: TFunction): string {
    if (!status) return '';
    const key = `enums.projectStatus.${status}`;
    const translated = t(key, { defaultValue: '' });
    if (translated) return translated;

    // Fuzzy matching for partial/alternate status forms
    const lower = status.toLowerCase();
    if (lower.includes('upcom') || lower.includes('lance')) {
        return t('enums.projectStatus.Lancement', { defaultValue: status });
    }
    if (lower.includes('construct') || lower.includes('cours')) {
        return t('enums.projectStatus.En Construction', { defaultValue: status });
    }
    if (lower.includes('complet') || lower.includes('livr')) {
        return t('enums.projectStatus.Livré', { defaultValue: status });
    }
    if (lower.includes('dispo') || lower.includes('avail')) {
        return t('enums.projectStatus.Disponible', { defaultValue: status });
    }
    if (lower.includes('plan')) {
        return t('enums.projectStatus.Planification', { defaultValue: status });
    }
    return status;
}

/**
 * Returns localized string for Unit / Apartment Status.
 */
export function getLocalizedUnitStatus(status: string | undefined | null, t: TFunction): string {
    if (!status) return '';
    const key = `enums.unitStatus.${status}`;
    const translated = t(key, { defaultValue: '' });
    if (translated) return translated;

    const lower = status.toLowerCase();
    if (lower.includes('dispo') || lower.includes('avail')) {
        return t('enums.unitStatus.Disponible', { defaultValue: status });
    }
    if (lower.includes('réserv') || lower.includes('reserv')) {
        return t('enums.unitStatus.Réservé', { defaultValue: status });
    }
    if (lower.includes('vend') || lower.includes('sold')) {
        return t('enums.unitStatus.Vendu', { defaultValue: status });
    }
    if (lower.includes('demand') || lower.includes('request')) {
        return t('enums.unitStatus.Sur demande', { defaultValue: status });
    }
    return status;
}

/**
 * Returns localized string for Unit / Apartment Typology.
 */
export function getLocalizedTypology(typology: string | undefined | null, t: TFunction): string {
    if (!typology) return '';
    const trimmed = typology.trim();
    if (!trimmed) return '';

    // Direct key lookup if an exact enum translation exists (e.g. for simple standard keys)
    const directKey = `enums.typology.${trimmed}`;
    const direct = t(directKey, { defaultValue: '' });
    if (direct && direct !== directKey) return direct;

    // Return the exact text entered by the user
    return trimmed;
}

/**
 * Returns localized string for Visitor Submission Type.
 */
export function getLocalizedSubmissionType(type: SubmissionType | string | number | undefined, t: TFunction): string {
    if (type === undefined || type === null) return '';

    let typeKey: string;
    if (type === SubmissionType.GeneralInquiry || type === 0 || type === 'GeneralInquiry') {
        typeKey = 'GeneralInquiry';
    } else if (type === SubmissionType.PrivateTour || type === 1 || type === 'PrivateTour') {
        typeKey = 'PrivateTour';
    } else if (type === SubmissionType.Partnership || type === 2 || type === 'Partnership') {
        typeKey = 'Partnership';
    } else if (type === SubmissionType.JobApplication || type === 3 || type === 'JobApplication') {
        typeKey = 'JobApplication';
    } else {
        typeKey = String(type);
    }

    return t(`enums.submissionType.${typeKey}`, { defaultValue: typeKey });
}

/**
 * Returns localized string for Visitor Submission Status.
 */
export function getLocalizedSubmissionStatus(status: SubmissionStatus | string | number | undefined, t: TFunction): string {
    if (status === undefined || status === null) return '';

    let statusKey: string;
    if (status === SubmissionStatus.Pending || status === 0 || status === 'Pending') {
        statusKey = 'Pending';
    } else if (status === SubmissionStatus.Contacted || status === 1 || status === 'Contacted') {
        statusKey = 'Contacted';
    } else if (status === SubmissionStatus.Scheduled || status === 2 || status === 'Scheduled') {
        statusKey = 'Scheduled';
    } else if (status === SubmissionStatus.Completed || status === 3 || status === 'Completed') {
        statusKey = 'Completed';
    } else if (status === SubmissionStatus.Archived || status === 4 || status === 'Archived') {
        statusKey = 'Archived';
    } else {
        statusKey = String(status);
    }

    return t(`enums.submissionStatus.${statusKey}`, { defaultValue: statusKey });
}

/**
 * Returns localized string for Audit Type / Action.
 */
export function getLocalizedAuditType(type: string | number | undefined, t: TFunction): string {
    if (type === undefined || type === null) return '';
    const key = String(type);
    return t(`enums.auditType.${key}`, { defaultValue: key });
}

/**
 * Returns localized string for Audit Category.
 */
export function getLocalizedAuditCategory(category: string | number | undefined, t: TFunction): string {
    if (category === undefined || category === null) return '';
    const key = String(category);
    return t(`enums.auditCategory.${key}`, { defaultValue: key });
}
