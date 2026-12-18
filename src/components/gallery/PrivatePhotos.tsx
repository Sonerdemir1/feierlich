// Hinweis fuer Gaeste, wenn das Paar die Fotos nicht fuer alle freigegeben hat.
export function PrivatePhotos({ lang }: { lang: "de" | "tr" }) {
  return (
    <p style={{ margin: "0 0 18px", padding: "18px 20px", textAlign: "center", fontSize: 14, lineHeight: 1.6, opacity: 0.8 }}>
      {lang === "tr"
        ? "Fotoğraflar özel. Kimin göreceğine çift karar verir. Size bir bağlantı gönderdilerse onu açın."
        : "Die Fotos sind privat. Das Brautpaar entscheidet, wer sie sieht. Habt ihr einen persönlichen Link bekommen, öffnet ihn."}
    </p>
  );
}
