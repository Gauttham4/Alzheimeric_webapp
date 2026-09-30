import React, { useEffect, useRef } from "react";

const SCRIPT_SRC = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
const ELEMENT_ID = "google_translate_element";

// Language picker. Loads the Google Translate script once and attaches the widget each time it mounts.
const GoogleTranslate = ({ className = "" }) => {
  const containerRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const init = () => {
      const TranslateElement = window.google?.translate?.TranslateElement;
      if (cancelled || !containerRef.current || !TranslateElement) return;

      try {
        containerRef.current.innerHTML = "";
        new TranslateElement(
          {
            pageLanguage: "en",
            includedLanguages: "en,hi,ta,te,kn,ml,bn,gu,mr,pa,ur,es,fr,de,zh-CN,ja,ko,ar",
            layout: TranslateElement.InlineLayout?.SIMPLE,
            autoDisplay: false
          },
          ELEMENT_ID
        );
      } catch (error) {
        console.log("Google Translate initialization skipped");
      }
    };

    if (window.google?.translate?.TranslateElement) {
      init();
    } else {
      // The script calls this once it has loaded
      window.googleTranslateElementInit = init;

      if (!document.querySelector('script[src*="translate.google.com"]')) {
        const script = document.createElement("script");
        script.src = SCRIPT_SRC;
        script.async = true;
        script.onerror = () => console.log("Google Translate script failed to load");
        document.body.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
    };
  }, []);

  return <div id={ELEMENT_ID} ref={containerRef} className={className}></div>;
};

export default GoogleTranslate;
