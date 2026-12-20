import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { X, Check, CalendarClock, AlertCircle } from 'lucide-react';
import { useVisitorSubmissionStore } from '@/features/VisitorSubmissions/stores/visitorSubmissionStore';
import { SubmissionStatus } from '@/features/VisitorSubmissions/types/visitorSubmission';
import type { VisitorSubmission, UpdateSubmissionStatusDto } from '@/features/VisitorSubmissions/types/visitorSubmission';

interface ScheduleAppointmentModalProps {
    target: VisitorSubmission;
    onClose: () => void;
}

const PRESET_TIME_SLOTS = [
    '09:00 - 11:00',
    '11:00 - 13:00',
    '14:00 - 16:00',
    '16:00 - 18:00'
];

export const ScheduleAppointmentModal: React.FC<ScheduleAppointmentModalProps> = ({ target, onClose }) => {
    const { t } = useTranslation();
    const { updateSubmissionStatus } = useVisitorSubmissionStore();
    
    // Safely parse ISO date string (YYYY-MM-DD) without local UTC-shift conversions
    const [appointmentDate, setAppointmentDate] = useState(() => 
        target.preferredDate ? target.preferredDate.slice(0, 10) : ''
    );
    const [appointmentTime, setAppointmentTime] = useState(
        target.preferredTimeSlot || PRESET_TIME_SLOTS[0]
    );
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Prevent scheduling dates in the past
    const todayLocal = useMemo(() => {
        const now = new Date();
        return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
            .toISOString()
            .split('T')[0];
    }, []);

    const handleSaveAppointment = async () => {
        if (!appointmentDate) {
            setError(t('dialogs.appointment.errorDateRequired', 'Veuillez sélectionner une date de rendez-vous.'));
            return;
        }

        if (appointmentDate < todayLocal) {
            setError(t('dialogs.appointment.errorDatePast', 'La date du rendez-vous ne peut pas être dans le passé.'));
            return;
        }
        
        setIsSubmitting(true);
        setError(null);

        try {
            const appointmentPayload: UpdateSubmissionStatusDto = {
                status: SubmissionStatus.Scheduled,
                preferredDate: appointmentDate,
                preferredTimeSlot: appointmentTime
            };

            await updateSubmissionStatus(target.id, appointmentPayload);
            onClose();
        } catch (err: unknown) {
            const errMsg = err instanceof Error ? err.message : t('dialogs.appointment.errorDefault', 'Échec de la planification du rendez-vous.');
            setError(errMsg);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="bg-surface-raised border border-border-subtle rounded-2xl p-6 w-full max-w-md shadow-2xl space-y-5 animate-modal-in">
                <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                    <h3 className="text-lg font-heading font-bold text-text-heading flex items-center gap-2">
                        <CalendarClock className="w-5 h-5 text-primary" /> {t('dialogs.appointment.title', 'Planifier Rendez-vous')}
                    </h3>
                    <button onClick={onClose} className="text-text-caption hover:text-text-heading transition-colors" aria-label={t('common.close', 'Fermer')}>
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {error && (
                    <div className="p-3 bg-red-500/10 text-red-500 text-xs rounded-lg border border-red-500/20 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 flex-shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                <div className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold uppercase text-text-caption mb-1">{t('dialogs.appointment.clientLabel', 'Client')}</label>
                        <div className="text-sm font-bold text-text-heading">{target.fullName}</div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold uppercase text-text-caption mb-1">{t('dialogs.appointment.dateLabel', 'Date du RDV')} *</label>
                        <input 
                            type="date"
                            min={todayLocal}
                            value={appointmentDate}
                            onChange={(e) => {
                                setAppointmentDate(e.target.value);
                                if (error) setError(null);
                            }}
                            className="w-full h-10 px-3 text-sm bg-surface-inset border border-border rounded-lg text-text-body focus:outline-none focus:ring-2 focus:ring-primary/50"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-bold uppercase text-text-caption mb-1">{t('dialogs.appointment.timeLabel', 'Créneau Horaire')}</label>
                        <select 
                            value={appointmentTime}
                            onChange={(e) => setAppointmentTime(e.target.value)}
                            className="w-full h-10 px-3 text-sm bg-surface-inset border border-border rounded-lg text-text-body focus:outline-none focus:ring-2 focus:ring-primary/50"
                        >
                            {PRESET_TIME_SLOTS.map((slot) => (
                                <option key={slot} value={slot}>
                                    {slot}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-border-subtle">
                    <button
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="px-4 py-2 text-xs font-bold text-text-caption hover:bg-state-hover rounded-lg transition-colors disabled:opacity-50"
                    >
                        {t('dialogs.appointment.cancelButton', 'Annuler')}
                    </button>
                    <button
                        onClick={handleSaveAppointment}
                        disabled={!appointmentDate || isSubmitting}
                        className="px-5 py-2 text-xs font-bold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors flex items-center gap-1.5"
                    >
                        <Check className="w-4 h-4" /> {isSubmitting ? t('dialogs.appointment.savingButton', 'Enregistrement...') : t('dialogs.appointment.saveButton', 'Enregistrer & Marquer RDV')}
                    </button>
                </div>
            </div>
        </div>
    );
};