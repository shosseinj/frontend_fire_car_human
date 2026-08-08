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

type ChartGeometry = {
  viewBoxWidth: number;
  viewBoxHeight: number;
  plotLeft: number;
  plotRight: number;
  plotTop: number;
  plotBottom: number;
  axisLabelY: number;
};

const DEFAULT_GEOMETRY: ChartGeometry = {
  viewBoxWidth: 640,
  viewBoxHeight: 286,
  plotLeft: 48,
  plotRight: 620,
  plotTop: 24,
  plotBottom: 222,
  axisLabelY: 258,
};

const WORKED_TIME_GEOMETRY: ChartGeometry = {
  viewBoxWidth: 1080,
  viewBoxHeight: 286,
  plotLeft: 62,
  plotRight: 1052,
  plotTop: 24,
  plotBottom: 222,
  axisLabelY: 258,
};

const getPlotWidth = (geometry: ChartGeometry): number => geometry.plotRight - geometry.plotLeft;
const getPlotHeight = (geometry: ChartGeometry): number => geometry.plotBottom - geometry.plotTop;

const getTickIndexes = (length: number, maxTicks = 6): number[] => {
  if (length <= maxTicks) return Array.from({ length }, (_, index) => index);
  const indexes = new Set<number>([0, length - 1]);
  const step = (length - 1) / (maxTicks - 1);
  for (let index = 1; index < maxTicks - 1; index += 1) indexes.add(Math.round(index * step));
  return Array.from(indexes).sort((a, b) => a - b);
};

const getX = (index: number, length: number, geometry: ChartGeometry): number => {
  const plotWidth = getPlotWidth(geometry);
  if (length <= 1) return geometry.plotLeft + plotWidth / 2;
  return geometry.plotLeft + (index / (length - 1)) * plotWidth;
};

const getY = (value: number, maxValue: number, geometry: ChartGeometry): number =>
  geometry.plotBottom - (maxValue > 0 ? (value / maxValue) * getPlotHeight(geometry) : 0);

const buildPolyline = (values: readonly number[], maxValue: number, geometry: ChartGeometry): string =>
  values.map((value, index) => `${getX(index, values.length, geometry).toFixed(2)},${getY(value, maxValue, geometry).toFixed(2)}`).join(" ");

type HoverPosition = {
  left: number;
  top: number;
};

const useHoverIndex = (length: number, geometry: ChartGeometry) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [hoverPosition, setHoverPosition] = useState<HoverPosition | null>(null);

  const handlePointer = (event: PointerEvent<Element>) => {
    const svg = svgRef.current;
    if (!length || !svg) return;

    const bounds = svg.getBoundingClientRect();
    const screenMatrix = svg.getScreenCTM();
    let viewBoxX: number;

    if (screenMatrix) {
      const point = svg.createSVGPoint();
      point.x = event.clientX;
      point.y = event.clientY;
      viewBoxX = point.matrixTransform(screenMatrix.inverse()).x;
    } else {
      viewBoxX = ((event.clientX - bounds.left) / Math.max(1, bounds.width)) * geometry.viewBoxWidth;
    }

    const ratio = Math.max(0, Math.min(1, (viewBoxX - geometry.plotLeft) / getPlotWidth(geometry)));
    const index = length <= 1 ? 0 : Math.round(ratio * (length - 1));
    const localX = event.clientX - bounds.left;
    const localY = event.clientY - bounds.top;
    const horizontalGuard = Math.min(130, Math.max(85, bounds.width * 0.1));
    const maxTop = Math.max(8, bounds.height - 92);

    setHoverIndex(Math.max(0, Math.min(length - 1, index)));
    setHoverPosition({
      left: Math.max(horizontalGuard, Math.min(bounds.width - horizontalGuard, localX)),
      top: Math.max(8, Math.min(maxTop, localY + 12)),
    });
  };

  const clearHover = () => {
    setHoverIndex(null);
    setHoverPosition(null);
  };

  return { svgRef, hoverIndex, hoverPosition, clearHover, handlePointer };
};

const ChartTooltip = ({
  index,
  labels,
  series,
  position,
}: {
  index: number;
  labels: readonly string[];
  series: readonly TrendSeries[];
  position?: HoverPosition | null;
}) => {
  const left = labels.length <= 1 ? 50 : 4 + (index / (labels.length - 1)) * 92;
  const style = position
    ? { left: `${position.left}px`, top: `${position.top}px` }
    : { left: `${left}%` };
  return (
    <div className={styles.chartTooltip} style={style} dir="rtl">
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

const LineTrendChart = ({
  labels,
  axisLabels,
  series,
  geometry = DEFAULT_GEOMETRY,
  workedTime = false,
}: {
  labels: string[];
  axisLabels: string[];
  series: TrendSeries[];
  geometry?: ChartGeometry;
  workedTime?: boolean;
}) => {
  const maxValue = Math.max(1, ...series.flatMap((item) => item.values));
  const labelIndexes = useMemo(() => getTickIndexes(labels.length), [labels.length]);
  const { svgRef, hoverIndex, hoverPosition, clearHover, handlePointer } = useHoverIndex(labels.length, geometry);
  if (!labels.length) return <EmptyChart />;

  const yTicks = [0, maxValue / 2, maxValue];
  return (
    <div className={`${styles.trendChart} ${workedTime ? styles.workedTimeTrendChart : ""}`}>
      <div
        className={styles.chartCanvas}
        dir="ltr"
        onPointerMove={workedTime ? handlePointer : undefined}
        onPointerEnter={workedTime ? handlePointer : undefined}
        onPointerLeave={workedTime ? clearHover : undefined}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${geometry.viewBoxWidth} ${geometry.viewBoxHeight}`}
          role="img"
          aria-label="نمودار روند"
          onPointerMove={workedTime ? undefined : handlePointer}
          onPointerEnter={workedTime ? undefined : handlePointer}
          onPointerLeave={workedTime ? undefined : clearHover}
        >
          {yTicks.map((tick) => {
            const y = getY(tick, maxValue, geometry);
            return (
              <g key={tick}>
                <line x1={geometry.plotLeft} y1={y} x2={geometry.plotRight} y2={y} className={tick === 0 ? styles.chartAxis : styles.chartGridLine} />
                <text x={geometry.plotLeft - 10} y={y + 4} textAnchor="end" className={styles.chartYAxisLabel}>{series.length === 1 && series[0]?.formatter ? series[0].formatter(Math.round(tick)) : Math.round(tick).toLocaleString("fa-IR")}</text>
              </g>
            );
          })}
          {series.map((item) => (
            <polyline key={item.key} points={buildPolyline(item.values, maxValue, geometry)} className={`${styles.chartLine} ${styles[`chartLine_${item.tone}`]}`} />
          ))}
          {hoverIndex !== null && (
            <>
              <line x1={getX(hoverIndex, labels.length, geometry)} y1={geometry.plotTop} x2={getX(hoverIndex, labels.length, geometry)} y2={geometry.plotBottom} className={styles.chartCrosshair} />
              {series.map((item) => (
                <circle key={item.key} cx={getX(hoverIndex, labels.length, geometry)} cy={getY(item.values[hoverIndex] ?? 0, maxValue, geometry)} r="5" className={`${styles.chartPoint} ${styles[`chartPoint_${item.tone}`]}`} />
              ))}
            </>
          )}
          {labelIndexes.map((index) => (
            <text key={index} x={getX(index, labels.length, geometry)} y={geometry.axisLabelY} textAnchor={index === 0 ? "start" : index === labels.length - 1 ? "end" : "middle"} className={styles.chartLabel}>
              {axisLabels[index] ?? labels[index]}
            </text>
          ))}
        </svg>
        {hoverIndex !== null && (
          <ChartTooltip
            index={hoverIndex}
            labels={labels}
            series={series}
            position={workedTime ? hoverPosition : null}
          />
        )}
      </div>
      <ChartLegend series={series} />
    </div>
  );
};

const BarTrendChart = ({ labels, axisLabels, series }: { labels: string[]; axisLabels: string[]; series: TrendSeries[] }) => {
  const geometry = DEFAULT_GEOMETRY;
  const maxValue = Math.max(1, ...series.flatMap((item) => item.values));
  const labelIndexes = useMemo(() => getTickIndexes(labels.length), [labels.length]);
  const { svgRef, hoverIndex, clearHover, handlePointer } = useHoverIndex(labels.length, geometry);
  if (!labels.length) return <EmptyChart />;

  const plotWidth = getPlotWidth(geometry);
  const groupWidth = labels.length ? plotWidth / labels.length : plotWidth;
  const barGap = 3;
  const barWidth = Math.max(4, Math.min(22, (groupWidth - 8 - barGap * (series.length - 1)) / Math.max(1, series.length)));
  const yTicks = [0, maxValue / 2, maxValue];

  return (
    <div className={styles.trendChart}>
      <div className={styles.chartCanvas} dir="ltr">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${geometry.viewBoxWidth} ${geometry.viewBoxHeight}`}
          role="img"
          aria-label="نمودار اضافه‌کاری و تأخیر"
          onPointerMove={handlePointer}
          onPointerEnter={handlePointer}
          onPointerLeave={clearHover}
        >
          {yTicks.map((tick) => {
            const y = getY(tick, maxValue, geometry);
            return (
              <g key={tick}>
                <line x1={geometry.plotLeft} y1={y} x2={geometry.plotRight} y2={y} className={tick === 0 ? styles.chartAxis : styles.chartGridLine} />
                <text x={geometry.plotLeft - 8} y={y + 4} textAnchor="end" className={styles.chartYAxisLabel}>{formatAnalyticsDuration(Math.round(tick))}</text>
              </g>
            );
          })}
          {labels.map((_, index) => {
            const center = geometry.plotLeft + groupWidth * index + groupWidth / 2;
            const totalWidth = series.length * barWidth + (series.length - 1) * barGap;
            return series.map((item, seriesIndex) => {
              const value = item.values[index] ?? 0;
              const y = getY(value, maxValue, geometry);
              const x = center - totalWidth / 2 + seriesIndex * (barWidth + barGap);
              return <rect key={`${item.key}-${index}`} x={x} y={y} width={barWidth} height={Math.max(0, geometry.plotBottom - y)} rx="3" className={`${styles.chartBar} ${styles[`chartBar_${item.tone}`]}`} />;
            });
          })}
          {hoverIndex !== null && <rect x={geometry.plotLeft + groupWidth * hoverIndex} y={geometry.plotTop} width={groupWidth} height={getPlotHeight(geometry)} className={styles.chartHoverBand} />}
          {labelIndexes.map((index) => (
            <text key={index} x={geometry.plotLeft + groupWidth * index + groupWidth / 2} y={geometry.axisLabelY} textAnchor="middle" className={styles.chartLabel}>{axisLabels[index] ?? labels[index]}</text>
          ))}
        </svg>
        {hoverIndex !== null && <ChartTooltip index={hoverIndex} labels={labels} series={series} />}
      </div>
      <ChartLegend series={series} />
    </div>
  );
};


const formatWorkedHoursForChart = (minutes: number): string => {
  const safeMinutes = Number.isFinite(minutes) ? Math.max(0, minutes) : 0;
  const hours = Math.floor(safeMinutes / 60);
  return `${hours.toLocaleString("fa-IR")} ساعت`;
};

export const WorkedTimeTrendChart = ({ data }: { data: readonly WorkTrendPoint[] }) => (
  <LineTrendChart
    labels={data.map((item) => item.label)}
    axisLabels={data.map((item) => item.axisLabel)}
    series={[
      { key: "worked", label: "کارکرد خالص", values: data.map((item) => item.workedMinutes), tone: "primary", formatter: formatWorkedHoursForChart },
    ]}
    geometry={WORKED_TIME_GEOMETRY}
    workedTime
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
