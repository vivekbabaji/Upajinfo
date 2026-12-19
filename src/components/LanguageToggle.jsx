import { useEffect, useState } from "react";
import "./LanguageToggle.css";

const LANGUAGE_OVERRIDE_KEY = "upajinfo-language-override";

function getInitialLanguage() {
  const sessionOverride = sessionStorage.getItem(LANGUAGE_OVERRIDE_KEY);
  if (sessionOverride === "hi" || sessionOverride === "en") {
    return sessionOverride;
  }

  const preferredLocale = navigator.languages?.[0] || navigator.language || "";
  const [languageCode, regionCode] = preferredLocale.split(/[-_]/);
  return regionCode?.toUpperCase() === "IN" || languageCode?.toLowerCase() === "hi"
    ? "hi"
    : "en";
}

export default function LanguageToggle() {
  const [language, setLanguage] = useState(getInitialLanguage);

  useEffect(() => {
    sessionStorage.removeItem(LANGUAGE_OVERRIDE_KEY);
    document.cookie = `googtrans=/hi/${language}; path=/`;
    document.documentElement.lang = language === "hi" ? "hi-IN" : "en";
    document.documentElement.dataset.upajLanguage = language;

    window.googleTranslateElementInit = () => {
      if (!window.google?.translate) return;

      new window.google.translate.TranslateElement(
        {
          pageLanguage: "hi",
          includedLanguages: "hi,en",
          autoDisplay: false,
        },
        "google_translate_element"
      );
    };

    if (!document.querySelector('script[src*="translate.googleapis.com"]')) {
      const script = document.createElement("script");
      script.src =
        "https://translate.googleapis.com/translate_a/element.js?cb=googleTranslateElementInit";
      script.async = true;
      document.body.appendChild(script);
    } else if (window.google?.translate) {
      window.googleTranslateElementInit();
    }
  }, []);

  const toggleLanguage = () => {
    const nextLanguage = language === "hi" ? "en" : "hi";

    sessionStorage.setItem(LANGUAGE_OVERRIDE_KEY, nextLanguage);
    document.cookie = `googtrans=/hi/${nextLanguage}; path=/`;

    setLanguage(nextLanguage);
    window.location.reload();
  };

  return (
    <>
      <div id="google_translate_element" aria-hidden="true" />
      <button
        type="button"
        className="language-toggle"
        onClick={toggleLanguage}
        aria-label={
          language === "hi"
            ? "Website ko English mein badlein"
            : "Website को हिंदी में बदलें"
        }
      >
        {language === "hi" ? "EN" : "हिंदी"}
      </button>
    </>
  );
}
