"use client";

import {
  AreaSeries, CandlestickSeries, ColorType, createChart, HistogramSeries, LineStyle,
  type IChartApi, type ISeriesApi, type SeriesType, type UTCTimestamp,
} from "lightweight-charts";
import { useEffect, useRef } from "react";
import { useLocale } from "use-intl";
import { intlLocale, type Locale } from "@/lib/i18n/config";
import { useMediaQuery } from "@/lib/use-media-query";
import { useTheme } from "@/lib/theme";
import type { Candle } from "./types";

interface PriceChartProps {
  candles: Candle[];
  kind: "area" | "candles";
  /** The streaming price, applied to the last candle. */
  livePrice?: string;
  decimals: number;
  /** Intraday ranges show the time on the axis; longer ones show the date. */
  intraday: boolean;
  height: number;
  label: string;
}

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** Adds transparency to a #rrggbb colour. */
const alpha = (hex: string, a: number) =>
  /^#[0-9a-f]{6}$/i.test(hex) ? `${hex}${Math.round(a * 255).toString(16).padStart(2, "0")}` : hex;

function palette() {
  return {
    text: css("--color-text-muted"),
    grid: css("--color-border"),
    border: css("--color-border"),
    accent: css("--color-chart-1") || css("--color-accent"),
    up: css("--color-positive-solid"),
    down: css("--color-negative-solid"),
    font: getComputedStyle(document.body).fontFamily,
  };
}

/** Price history drawn with lightweight-charts, coloured from the design tokens so it follows light and dark. */
export function PriceChart({ candles, kind, livePrice, decimals, intraday, height, label }: PriceChartProps) {
  const host = useRef<HTMLDivElement>(null);
  const chart = useRef<IChartApi | null>(null);
  const main = useRef<ISeriesApi<SeriesType> | null>(null);
  const volume = useRef<ISeriesApi<"Histogram"> | null>(null);
  const { theme } = useTheme();
  const prefersDark = useMediaQuery("(prefers-color-scheme: dark)");
  const locale = intlLocale[useLocale() as Locale];

  // Build the chart once per kind; data and colours are applied below.
  useEffect(() => {
    if (!host.current) return;
    const c = createChart(host.current, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: "transparent" }, fontSize: 12 },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false, fixLeftEdge: true, fixRightEdge: true, lockVisibleTimeRangeOnResize: true },
      crosshair: { horzLine: { style: LineStyle.Dashed }, vertLine: { style: LineStyle.Dashed } },
      handleScroll: kind === "candles",
      handleScale: kind === "candles",
    });
    chart.current = c;
    const format = { type: "price" as const, precision: decimals, minMove: 10 ** -decimals };
    main.current =
      kind === "area"
        ? c.addSeries(AreaSeries, { lineWidth: 2, priceFormat: format, priceLineVisible: false, lastValueVisible: true })
        : c.addSeries(CandlestickSeries, { priceFormat: format, borderVisible: false });
    if (kind === "candles") {
      volume.current = c.addSeries(HistogramSeries, { priceScaleId: "volume", priceFormat: { type: "volume" }, lastValueVisible: false, priceLineVisible: false });
      c.priceScale("volume").applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
      c.priceScale("right").applyOptions({ scaleMargins: { top: 0.08, bottom: 0.22 } });
    } else {
      c.priceScale("right").applyOptions({ scaleMargins: { top: 0.12, bottom: 0.06 } });
    }
    return () => {
      c.remove();
      chart.current = null;
      main.current = null;
      volume.current = null;
    };
  }, [kind, decimals]);

  // Colours follow the theme, so re-read the tokens whenever it changes.
  useEffect(() => {
    const c = chart.current;
    if (!c) return;
    const p = palette();
    c.applyOptions({
      layout: { textColor: p.text, fontFamily: p.font },
      grid: { vertLines: { visible: false }, horzLines: { color: alpha(p.grid, 0.7) } },
      localization: { locale, priceFormatter: (n: number) => new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(n) },
      timeScale: { timeVisible: intraday, secondsVisible: false },
    });
    if (kind === "area") {
      main.current?.applyOptions({ lineColor: p.accent, topColor: alpha(p.accent, 0.22), bottomColor: alpha(p.accent, 0) });
    } else {
      main.current?.applyOptions({ upColor: p.up, downColor: p.down, wickUpColor: p.up, wickDownColor: p.down });
    }
  }, [theme, prefersDark, kind, intraday, locale, decimals]);

  useEffect(() => {
    if (!main.current) return;
    const p = palette();
    const time = (c: Candle) => c.time as UTCTimestamp;
    if (kind === "area") main.current.setData(candles.map((c) => ({ time: time(c), value: c.close })));
    else main.current.setData(candles.map((c) => ({ time: time(c), open: c.open, high: c.high, low: c.low, close: c.close })));
    volume.current?.setData(candles.map((c) => ({ time: time(c), value: c.volume, color: alpha(c.close >= c.open ? p.up : p.down, 0.35) })));
    chart.current?.timeScale().fitContent();
  }, [candles, kind, theme, prefersDark]);

  // Stream the live price into the last candle.
  useEffect(() => {
    const last = candles.at(-1);
    if (!main.current || !last || !livePrice) return;
    const value = Number(livePrice);
    if (kind === "area") main.current.update({ time: last.time as UTCTimestamp, value });
    else main.current.update({ time: last.time as UTCTimestamp, open: last.open, high: Math.max(last.high, value), low: Math.min(last.low, value), close: value });
  }, [livePrice, candles, kind]);

  return <div ref={host} role="img" aria-label={label} style={{ height }} className="w-full" />;
}
