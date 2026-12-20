import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import AppRouter from "@/router/AppRouter";
import { ThemeProvider } from "@/features/theme/ThemeProvider";
import { useLanguageStore } from "@/stores/language.store";
import { useSiteSettings } from "@/features/settings/useSiteSettings";

function LanguageDocumentSync() {
    const language = useLanguageStore((s) => s.language);
    const direction = useLanguageStore((s) => s.direction);
    const { i18n } = useTranslation();
    useSiteSettings();

    useEffect(() => {
        document.documentElement.lang = language;
        document.documentElement.dir = direction;
        if (i18n.language !== language) {
            void i18n.changeLanguage(language);
        }
    }, [language, direction, i18n]);

    return null;
}

function App() {
    return (
        <ThemeProvider>
            <LanguageDocumentSync />
            <AppRouter />
        </ThemeProvider>
    );
}

export default App;
