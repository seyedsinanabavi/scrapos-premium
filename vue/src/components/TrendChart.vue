<script setup>
import { computed } from "vue";
import { fmt } from "../lib/format.js";

// Grouped bars per day: sales and purchases. Drawn as SVG from the daily-trade report, no chart library needed.
// The chart is right-to-left: the earliest day is on the right.
const props = defineProps({
  days: { type: Array, default: () => [] },
});

const W = 720;
const H = 170;
const PAD = { top: 12, right: 12, bottom: 24, left: 60 };
const innerW = W - PAD.left - PAD.right;
const innerH = H - PAD.top - PAD.bottom;

const max = computed(() => Math.max(1, ...props.days.flatMap((d) => [d.sales_minor, d.purchases_minor])));
const band = computed(() => innerW / Math.max(1, props.days.length));
const barWidth = computed(() => band.value * 0.34);
const x = (i) => W - PAD.right - (i + 1) * band.value;
const barHeight = (v) => (v / max.value) * innerH;
const barY = (v) => PAD.top + innerH - barHeight(v);

const ticks = computed(() =>
  [0, 0.5, 1].map((f) => ({ y: PAD.top + innerH - f * innerH, label: fmt(Math.round(max.value * f)) })),
);
const labelEvery = computed(() => Math.max(1, Math.ceil(props.days.length / 6)));

// Parsed at noon so the date does not shift to the previous day in any time zone.
const dayLabel = (date) => new Date(`${date}T12:00:00`).toLocaleDateString("fa-IR", { month: "numeric", day: "numeric" });
</script>

<template>
  <div class="trend-chart-wrap">
    <svg v-if="days.length" :viewBox="`0 0 ${W} ${H}`" class="trend-chart" role="img" aria-label="نمودار فروش و خرید روزانه">
      <g v-for="t in ticks" :key="t.y">
        <line :x1="PAD.left" :x2="W - PAD.right" :y1="t.y" :y2="t.y" class="chart-grid" />
        <text :x="PAD.left - 8" :y="t.y + 4" text-anchor="end" class="chart-axis">{{ t.label }}</text>
      </g>
      <g v-for="(d, i) in days" :key="d.date">
        <title>{{ dayLabel(d.date) }}: فروش {{ fmt(d.sales_minor) }} — خرید {{ fmt(d.purchases_minor) }}</title>
        <rect :x="x(i) + band * 0.12" :y="barY(d.purchases_minor)" :width="barWidth" :height="barHeight(d.purchases_minor)" rx="3" class="chart-bar-purchase" />
        <rect :x="x(i) + band * 0.52" :y="barY(d.sales_minor)" :width="barWidth" :height="barHeight(d.sales_minor)" rx="3" class="chart-bar-sales" />
        <text v-if="i % labelEvery === 0" :x="x(i) + band / 2" :y="H - 8" text-anchor="middle" class="chart-axis">{{ dayLabel(d.date) }}</text>
      </g>
    </svg>
    <p v-else class="muted">داده‌ای برای نمودار وجود ندارد.</p>
    <div class="chart-legend">
      <span><i class="chart-dot chart-dot-sales"></i>فروش</span>
      <span><i class="chart-dot chart-dot-purchase"></i>خرید</span>
    </div>
  </div>
</template>

<style scoped>
.trend-chart { width: 100%; height: auto; display: block; }
.chart-grid { stroke: var(--border, #e5e7eb); stroke-width: 1; }
.chart-axis { font-size: 11px; fill: var(--muted, #667085); }
.chart-bar-sales { fill: #10b981; }
.chart-bar-purchase { fill: #3b82f6; }
.chart-legend { display: flex; gap: 16px; font-size: 13px; color: var(--muted, #667085); margin-top: 8px; }
.chart-dot { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-inline-end: 6px; }
.chart-dot-sales { background: #10b981; }
.chart-dot-purchase { background: #3b82f6; }
</style>
