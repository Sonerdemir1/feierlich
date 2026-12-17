// Laeuft einmal beim Start des Servers. Hier: ein kleiner Zeitgeber, der alle
// 5 Minuten prueft, ob ein geplanter Film entwickelt werden soll, und dann die
// einmalige Mail an das Paar schickt. Doppelversand verhindert die
// Datenbank-Marke in film-mail.ts (auch wenn mehrere Server laufen).
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { processDueFilms } = await import("@/lib/film-mail");
  const tick = () => {
    processDueFilms().catch((err) => console.error("Film-Zeitgeber:", err));
  };
  // Erste Pruefung kurz nach dem Start, dann regelmaessig.
  setTimeout(tick, 30_000).unref?.();
  setInterval(tick, 5 * 60_000).unref?.();
}
