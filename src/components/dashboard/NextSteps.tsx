import type { ReactNode } from "react";
import styles from "./next-steps.module.css";

export type Step = { title: string; text: string; done: boolean; action?: ReactNode };

// Anleitung zum Abhaken: der erste offene Schritt ist hervorgehoben und
// zeigt seinen Knopf, damit immer klar ist, was als Naechstes zu tun ist.
export function NextSteps({ steps }: { steps: Step[] }) {
  const current = steps.findIndex((step) => !step.done);
  const done = steps.filter((step) => step.done).length;
  return (
    <section className={styles.box} aria-label="Eure nächsten Schritte">
      <div className={styles.head}>
        <strong>{current === -1 ? "Alles bereit 🎉" : "So geht es weiter"}</strong>
        <span>
          {done} von {steps.length} erledigt
        </span>
      </div>
      <div className={styles.bar} aria-hidden="true">
        {steps.map((step) => (
          <span key={step.title} className={step.done ? styles.filled : ""} />
        ))}
      </div>
      <ol className={styles.list}>
        {steps.map((step, i) => (
          <li key={step.title} className={i === current ? styles.current : step.done ? styles.done : ""}>
            <span className={styles.mark} aria-hidden="true">
              {step.done ? "✓" : i + 1}
            </span>
            <span className={styles.body}>
              <b>{step.title}</b>
              {(i === current || (current === -1 && step.action)) && <span>{step.text}</span>}
            </span>
            {(i === current || (current === -1 && step.action)) && <span className={styles.action}>{step.action}</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}
