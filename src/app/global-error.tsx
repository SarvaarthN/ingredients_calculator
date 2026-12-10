"use client";

/**
 * Last resort if the layout itself fails: no site styles or translations are
 * guaranteed here, so it reads the language cookie directly and says it both ways.
 */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  const german = typeof document !== "undefined" && /(?:^|;\s*)lang=de/.test(document.cookie);

  return (
    <html lang={german ? "de" : "en"}>
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "4rem 1rem", textAlign: "center" }}>
        <h1 style={{ fontSize: 28, marginBottom: 12 }}>
          {german ? "Etwas ist schiefgelaufen" : "Something went wrong"}
        </h1>
        <p style={{ color: "#666", marginBottom: 24 }}>
          {german ? "Bitte versuche es gleich noch einmal." : "Please try again in a moment."}
        </p>
        <button type="button" onClick={reset} style={{ padding: "10px 18px", borderRadius: 8, cursor: "pointer" }}>
          {german ? "Erneut versuchen" : "Try again"}
        </button>
      </body>
    </html>
  );
}
