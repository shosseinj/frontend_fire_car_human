"use client";

import { useMemo, useRef, useState, type PointerEvent } from "react";
import type { AttendanceTrendPoint, MetricPoint, OvertimeTrendPoint, WorkTrendPoint } from "../attendance-reports/utils/timesheetReportAnalytics";
import { formatAnalyticsDuration } from "../attendance-reports/utils/timesheetReportAnalytics";
import styles from "./ReportCenter.module.css";

type TrendSeries = {
  key: string;
  label: string;
  values: number[];
  tone: "primary" | "secondary" | "tertiary";
  formatter?: (value: number) => string;
};

const VIEWBOX_WIDTH = 640;
const VIEWBOX_HEIGHT = 260;
const PLOT_LEFT = 48;
const PLOT_RIGHT = 620;
const PLOT_TOP = 24;
const PLOT_BOTTOM = 208;
const PLOT_WIDTH = PLOT_RIGHT - PLOT_LEFT;
const PLOT_HEIGHT = PLOT_BOTTOM - PLOT_TOP;

const getTickIndexes = (length: number, maxTicks = 6): number[] => {
  if (length <= maxTicks) return Array.from({ length }, (_, index) => index);
  const indexes = new Set<number>([0, length - 1]);
  const step = (length - 1) / (maxTicks - 1);
  for (let index = 1; index < maxTicks - 1; index += 1) indexes.add(Math.round(index * step));
  return Array.from(indexes).sort((a, b) => a - b);
};

const getX = (index: number, length: number): number => {
  if (length <= 1) return PLOT_LEFT + PLOT_WIDTH / 2;
  return PLOT_LEFT + (index / (length - 1)) * PLOT_WIDTH;
};

const getY = (value: number, maxValue: number): number => PLOT_BOTTOM - (maxValue > 0 ? (value / maxValue) * PLOT_HEIGHT : 0);

const buildPolyline = (values: readonly number[], maxValue: number): string =>
  values.map((value, index) => `${getX(index, values.length).toFixed(2)},${getY(value, maxValue).toFixed(2)}`).join(" ");

const useHoverIndex = (length: number) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const handlePointer = (event: PointerEvent<SVGSVGElement>) => {
    if (!length || !svgRef.current) return;
    const bounds = svgRef.current.getBoundingClientRect();
    const viewBoxX = ((event.clientX - bounds.left) / Math.max(1, bounds.width)) * VIEWBOX_WIDTH;
    const ratio = Math.max(0, Math.min(1, (viewBoxX - PLOT_LEFT) / PLOT_WIDTH));
    const index = length <= 1 ? 0 : Math.round(ratio * (length - 1));
    setHoverIndex(Math.max(0, Math.min(length - 1, index)));
  };

  return { svgRef, hoverIndex, setHoverIndex, handlePointer };
};

const ChartTooltip = ({
  index,
  labels,
  series,
}: {
  index: number;
  labels: readonly string[];
  series: readonly TrendSeries[];
}) => {
  const left = labels.length <= 1 ? 50 : 4 + (index / (labels.length - 1)) * 92;
  return (
    <div className={styles.chartTooltip} style={{ left: `${left}%` }} dir="rtl">
      <strong><bdi dir="ltr">{labels[index]}</bdi></strong>
      {series.map((item) => (
        <span key={item.key}>
          <i className={styles[`legend_${item.tone}`]} />
          <em>{item.label}</em>
          <bdi dir="ltr">{item.formatter ? item.formatter(item.values[index] ?? 0) : (item.values[index] ?? 0).toLocaleString("fa-IR")}</bdi>
        </span>
      ))}
    </div>
  );
};

const ChartLegend = ({ series }: { series: readonly TrendSeries[] }) => (
  <div className={styles.chartLegend} dir="rtl">
    {series.map((item) => (
      <span key={item.key}><i className={styles[`legend_${item.tone}`]} />{item.label}</span>
    ))}
  </div>
);

const EmptyChart = () => <div className={styles.chartEmpty}>داده کافی برای نمایش نمودار وجود ندارد.</div>;

const LineTrendChart = ({ labels, axisLabels, series }: { labels: string[]; axisLabels: string[]; series: TrendSeries[] }) => {
  const maxValue = Math.max(1, ...series.flatMap((item) => item.values));
  const labelIndexes = useMemo(() => getTickIndexes(labels.length), [labels.length]);
  const { svgRef, hoverIndex, setHoverIndex, handlePointer } = useHoverIndex(labels.length);
  if (!labels.length) return <EmptyChart />;

  const yTicks = [0, maxValue / 2, maxValue];
  return (
    <div className={styles.trendChart}>
      <div className={styles.chartCanvas} dir="ltr">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
          role="img"
          aria-label="نمودار روند"
          onPointerMove={handlePointer}
          onPointerEnter={handlePointer}
          onPointerLeave={() => setHoverIndex(null)}
        >
          {yTicks.map((tick) => {
            const y = getY(tick, maxValue);
            return (
              <g key={tick}>
                <line x1={PLOT_LEFT} y1={y} x2={PLOT_RIGHT} y2={y} className={tick === 0 ? styles.chartAxis : styles.chartGridLine} />
                <text x={PLOT_LEFT - 8} y={y + 4} textAnchor="end" className={styles.chartYAxisLabel}>{series.length === 1 && series[0]?.formatter ? series[0].formatter(Math.round(tick)) : Math.round(tick).toLocaleString("fa-IR")}</text>
              </g>
            );
          })}
          {series.map((item) => (
            <polyline key={item.key} points={buildPolyline(item.values, maxValue)} className={`${styles.chartLine} ${styles[`chartLine_${item.tone}`]}`} />
          ))}
          {hoverIndex !== null && (
            <>
              <line x1={getX(hoverIndex, labels.length)} y1={PLOT_TOP} x2={getX(hoverIndex, labels.length)} y2={PLOT_BOTTOM} className={styles.chartCrosshair} />
              {series.map((item) => (
                <circle key={item.key} cx={getX(hoverIndex, labels.length)} cy={getY(item.values[hoverIndex] ?? 0, maxValue)} r="5" className={`${styles.chartPoint} ${styles[`chartPoint_${item.tone}`]}`} />
              ))}
            </>
          )}
          {labelIndexes.map((index) => (
            <text key={index} x={getX(index, labels.length)} y="238" textAnchor={index === 0 ? "start" : index === labels.length - 1 ? "end" : "middle"} className={styles.chartLabel}>
              {axisLabels[index] ?? labels[index]}
            </text>
          ))}
        </svg>
        {hoverIndex !== null && <ChartTooltip index={hoverIndex} labels={labels} series={series} />}
      </div>
      <ChartLegend series={series} />
    </div>
  );
};

const BarTrendChart = ({ labels, axisLabels, series }: { labels: string[]; axisLabels: string[]; series: TrendSeries[] }) => {
  const maxValue = Math.max(1, ...series.flatMap((item) => item.values));
  const labelIndexes = useMemo(() => getTickIndexes(labels.length), [labels.length]);
  const { svgRef, hoverIndex, setHoverIndex, handlePointer } = useHoverIndex(labels.length);
  if (!labels.length) return <EmptyChart />;

  const groupWidth = labels.length ? PLOT_WIDTH / labels.length : PLOT_WIDTH;
  const barGap = 3;
  const barWidth = Math.max(4, Math.min(22, (groupWidth - 8 - barGap * (series.length - 1)) / Math.max(1, series.length)));
  const yTicks = [0, maxValue / 2, maxValue];

  return (
    <div className={styles.trendChart}>
      <div className={styles.chartCanvas} dir="ltr">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
          role="img"
          aria-label="نمودار اضافه‌کاری و تأخیر"
          onPointerMove={handlePointer}
          onPointerEnter={handlePointer}
          onPointerLeave={() => setHoverIndex(null)}
        >
          {yTicks.map((tick) => {
            const y = getY(tick, maxValue);
            return (
              <g key={tick}>
                <line x1={PLOT_LEFT} y1={y} x2={PLOT_RIGHT} y2={y} className={tick === 0 ? styles.chartAxis : styles.chartGridLine} />
                <text x={PLOT_LEFT - 8} y={y + 4} textAnchor="end" className={styles.chartYAxisLabel}>{formatAnalyticsDuration(Math.round(tick))}</text>
              </g>
            );
          })}
          {labels.map((_, index) => {
            const center = PLOT_LEFT + groupWidth * index + groupWidth / 2;
            const totalWidth = series.length * barWidth + (series.length - 1) * barGap;
            return series.map((item, seriesIndex) => {
              const value = item.values[index] ?? 0;
              const y = getY(value, maxValue);
              const x = center - totalWidth / 2 + seriesIndex * (barWidth + barGap);
              return <rect key={`${item.key}-${index}`} x={x} y={y} width={barWidth} height={Math.max(0, PLOT_BOTTOM - y)} rx="3" className={`${styles.chartBar} ${styles[`chartBar_${item.tone}`]}`} />;
            });
          })}
          {hoverIndex !== null && <rect x={PLOT_LEFT + groupWidth * hoverIndex} y={PLOT_TOP} width={groupWidth} height={PLOT_HEIGHT} className={styles.chartHoverBand} />}
          {labelIndexes.map((index) => (
            <text key={index} x={PLOT_LEFT + groupWidth * index + groupWidth / 2} y="238" textAnchor="middle" className={styles.chartLabel}>{axisLabels[index] ?? labels[index]}</text>
          ))}
        </svg>
        {hoverIndex !== null && <ChartTooltip index={hoverIndex} labels={labels} series={series} />}
      </div>
      <ChartLegend series={series} />
    </div>
  );
};


export const WorkedTimeTrendChart = ({ data }: { data: readonly WorkTrendPoint[] }) => (
  <LineTrendChart
    labels={data.map((item) => item.label)}
    axisLabels={data.map((item) => item.axisLabel)}
    series={[
      { key: "worked", label: "کارکرد خالص", values: data.map((item) => item.workedMinutes), tone: "primary", formatter: formatAnalyticsDuration },
    ]}
  />
);

export const AttendanceTrendChart = ({ data }: { data: readonly AttendanceTrendPoint[] }) => (
  <LineTrendChart
    labels={data.map((item) => item.label)}
    axisLabels={data.map((item) => item.axisLabel)}
    series={[
      { key: "present", label: "حاضر", values: data.map((item) => item.present), tone: "primary" },
      { key: "absent", label: "غایب", values: data.map((item) => item.absent), tone: "secondary" },
      { key: "incomplete", label: "تردد ناقص", values: data.map((item) => item.incomplete), tone: "tertiary" },
    ]}
  />
);

export const OvertimeTrendChart = ({ data }: { data: readonly OvertimeTrendPoint[] }) => (
  <BarTrendChart
    labels={data.map((item) => item.label)}
    axisLabels={data.map((item) => item.axisLabel)}
    series={[
      { key: "overtime", label: "اضافه‌کاری", values: data.map((item) => item.overtimeMinutes), tone: "primary", formatter: formatAnalyticsDuration },
      { key: "delay", label: "تأخیر", values: data.map((item) => item.delayMinutes), tone: "secondary", formatter: formatAnalyticsDuration },
    ]}
  />
);

export const MetricBars = ({ data, duration = false }: { data: readonly MetricPoint[]; duration?: boolean }) => {
  if (!data.length) return <EmptyChart />;
  const maxValue = Math.max(1, ...data.map((item) => item.value));
  return (
    <div className={styles.metricBars}>
      {data.map((item) => (
        <div key={item.label} className={styles.metricBarRow}>
          <div className={styles.metricBarHeader}><span title={item.label}>{item.label}</span><strong><bdi dir="ltr">{duration ? formatAnalyticsDuration(item.value) : item.value.toLocaleString("fa-IR")}</bdi></strong></div>
          <div className={styles.metricBarTrack}><span style={{ width: `${Math.max(2, (item.value / maxValue) * 100)}%` }} /></div>
        </div>
      ))}
    </div>
  );
};
