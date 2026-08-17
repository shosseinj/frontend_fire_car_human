"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, BrainCircuit, Cpu, ShieldCheck, Sparkles } from "lucide-react";
import styles from "./AiClock.module.css";

type ClockParts = {
  hour: string;
  minute: string;
  second: string;
  date: string;
  weekday: string;
};

const emptyClock: ClockParts = {
  hour: "--",
  minute: "--",
  second: "--",
  date: "در حال همگام‌سازی زمان...",
  weekday: "TEHRAN TIME NODE",
};

function getClockParts(value: Date): ClockParts {
  const timeParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tehran",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(value);

  const dateParts = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  }).formatToParts(value);

  const getTimePart = (type: "hour" | "minute" | "second") =>
    timeParts.find((part) => part.type === type)?.value ?? "--";

  const weekday = dateParts.find((part) => part.type === "weekday")?.value ?? "";
  const date = dateParts
    .filter((part) => part.type !== "weekday" && part.type !== "literal")
    .map((part) => part.value)
    .join(" ");

  return {
    hour: getTimePart("hour"),
    minute: getTimePart("minute"),
    second: getTimePart("second"),
    date,
    weekday,
  };
}

export default function AiClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const updateClock = () => setNow(new Date());
    updateClock();

    const intervalId = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  const clock = useMemo(() => (now ? getClockParts(now) : emptyClock), [now]);

  return (
    <section className={styles.clock} aria-label="ساعت هوشمند سامانه">
      <div className={styles.grid} aria-hidden="true" />
      <div className={styles.scanLine} aria-hidden="true" />
      <span className={`${styles.orbit} ${styles.orbitOne}`} aria-hidden="true" />
      <span className={`${styles.orbit} ${styles.orbitTwo}`} aria-hidden="true" />

      <div className={styles.topRow}>
        <div className={styles.engineBadge}>
          <BrainCircuit size={17} strokeWidth={1.9} />
          <span>NEURAL TIME CORE</span>
        </div>

        <div className={styles.liveStatus}>
          <span className={styles.liveDot} aria-hidden="true" />
          <span>LIVE SYNC</span>
        </div>
      </div>

      <div className={styles.clockBody}>
        <div className={styles.timePanel} dir="ltr">
          <div className={styles.digitGroup}>
            <span className={styles.digitGlow} aria-hidden="true" />
            <span className={styles.digits}>{clock.hour}</span>
            <small>HOUR</small>
          </div>

          <span className={styles.colon} aria-hidden="true">
            <i />
            <i />
          </span>

          <div className={styles.digitGroup}>
            <span className={styles.digitGlow} aria-hidden="true" />
            <span className={styles.digits}>{clock.minute}</span>
            <small>MIN</small>
          </div>

          <div className={styles.secondsPanel}>
            <span className={styles.secondsLabel}>SEC</span>
            <strong>{clock.second}</strong>
            <span className={styles.miniPulse} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
          </div>
        </div>

        <div className={styles.datePanel}>
          <div>
            <span className={styles.weekday}>{clock.weekday}</span>
            <strong className={styles.persianDate}>{clock.date}</strong>
          </div>
          <span className={styles.zoneBadge}>IR · UTC+03:30</span>
        </div>
      </div>

      <div className={styles.neuralRail} aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>

      <div className={styles.metrics}>
        <div className={styles.metric}>
          <span className={styles.metricIcon}>
            <ShieldCheck size={16} />
          </span>
          <div>
            <strong>Secure Clock</strong>
            <span>زمان امن سامانه</span>
          </div>
        </div>

        <div className={styles.metric}>
          <span className={styles.metricIcon}>
            <Activity size={16} />
          </span>
          <div>
            <strong>Neural Sync</strong>
            <span>همگام‌سازی زنده</span>
          </div>
        </div>

        <div className={styles.metric}>
          <span className={styles.metricIcon}>
            <Cpu size={16} />
          </span>
          <div>
            <strong>AI Node</strong>
            <span>گره دسترسی فعال</span>
          </div>
        </div>
      </div>

      <div className={styles.footerLine}>
        <span>
          <Sparkles size={13} />
          NIKAN INTELLIGENT ACCESS
        </span>
        <span className={styles.nodeCode}>NODE · 01</span>
      </div>
    </section>
  );
}
