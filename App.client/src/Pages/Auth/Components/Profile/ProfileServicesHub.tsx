import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
    Calendar,
    FileText,
    Building,
    Bell,
    Sparkles,
} from 'lucide-react';
import { useDialogStore } from '@/stores/dialog.store';

export const ProfileServicesHub: React.FC = () => {
    const { t } = useTranslation();
    const { openContact, openApplication } = useDialogStore();
    const navigate = useNavigate();

    return (
        <div className="p-6 sm:p-7 rounded-3xl bg-surface-raised border border-border-subtle shadow-xs space-y-5">
            <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest bg-secondary/15 text-secondary border border-secondary/30 mb-1.5">
                    <Sparkles className="w-3 h-3" />
                    {t('profile.servicesCategory', 'Services Disponibles')}
                </span>
                <h3 className="text-xl font-heading font-bold text-text-heading">
                    Services & Accompagnement
                </h3>
                <p className="text-xs text-text-body mt-1">
                    Bénéficiez d'un accès direct à nos formulaires de demande, rendez-vous privés et dossiers personnalisés.
                </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Service 1: Schedule Private Tour */}
                <div className="p-4 sm:p-5 rounded-2xl bg-surface border border-border-subtle hover:border-secondary/40 transition-all flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                        <div className="p-2.5 w-fit rounded-xl bg-secondary/15 text-secondary">
                            <Calendar className="w-5 h-5" />
                        </div>
                        <h4 className="text-sm font-bold text-text-heading">
                            Planifier une Visite Showroom & Chantier
                        </h4>
                        <p className="text-xs text-text-body leading-relaxed">
                            Prenez rendez-vous privilégié avec un architecte ou conseiller pour découvrir les maquettes et visiter les résidences.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => openContact()}
                        className="w-full px-4 py-2.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Réserver une visite</span>
                    </button>
                </div>

                {/* Service 2: Submit Acquisition Application */}
                <div className="p-4 sm:p-5 rounded-2xl bg-surface border border-border-subtle hover:border-secondary/40 transition-all flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                        <div className="p-2.5 w-fit rounded-xl bg-secondary/15 text-secondary">
                            <FileText className="w-5 h-5" />
                        </div>
                        <h4 className="text-sm font-bold text-text-heading">
                            Déposer un Dossier d'Acquisition
                        </h4>
                        <p className="text-xs text-text-body leading-relaxed">
                            Transmettez votre demande ou vos pièces justificatives pour réserver une offre ou planifier un accompagnement.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => openApplication()}
                        className="w-full px-4 py-2.5 rounded-xl text-xs font-bold bg-secondary text-secondary-foreground hover:bg-secondary/90 shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Constituer mon dossier</span>
                    </button>
                </div>

                {/* Service 3: Custom Financial Study & Brochure */}
                <div className="p-4 sm:p-5 rounded-2xl bg-surface border border-border-subtle hover:border-secondary/40 transition-all flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                        <div className="p-2.5 w-fit rounded-xl bg-secondary/15 text-secondary">
                            <Building className="w-5 h-5" />
                        </div>
                        <h4 className="text-sm font-bold text-text-heading">
                            Brochure & Devis Personnalisé
                        </h4>
                        <p className="text-xs text-text-body leading-relaxed">
                            Recevez la documentation complète par offre, le cahier des charges et une proposition adaptée.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => openContact()}
                        className="w-full px-4 py-2.5 rounded-xl text-xs font-bold bg-surface-raised hover:bg-state-hover border border-border-subtle text-text-heading flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                        <span>Demander une brochure</span>
                    </button>
                </div>

                {/* Service 4: Notification Alerts */}
                <div className="p-4 sm:p-5 rounded-2xl bg-surface border border-border-subtle hover:border-secondary/40 transition-all flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                        <div className="p-2.5 w-fit rounded-xl bg-secondary/15 text-secondary">
                            <Bell className="w-5 h-5" />
                        </div>
                        <h4 className="text-sm font-bold text-text-heading">
                            Centre de Notifications
                        </h4>
                        <p className="text-xs text-text-body leading-relaxed">
                            Consultez les dernières alertes d'avancement de chantier, disponibilités de nouveaux lots et actualités officielles.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => navigate('/notifications')}
                        className="w-full px-4 py-2.5 rounded-xl text-xs font-bold bg-surface-raised hover:bg-state-hover border border-border-subtle text-text-heading flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                        <Bell className="w-3.5 h-3.5 text-secondary" />
                        <span>Voir les alertes</span>
                    </button>
                </div>
            </div>
        </div>
    );
};
