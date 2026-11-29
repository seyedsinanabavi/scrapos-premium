<script setup>
import { reactive, ref } from "vue";
import { api, unwrap } from "../lib/api.js";
import { fmt, monthPeriod } from "../lib/format.js";
import { toast } from "../lib/toast.js";
import PageHeading from "../components/PageHeading.vue";

const REPORTS = [
  { key: "trade-summary", title: "خلاصه خرید و فروش", sub: "مجموع اسناد تأییدشده‌ی این ماه", periodic: true },
  { key: "weighbridge", title: "گزارش باسکول", sub: "تعداد و وزن خالص توزین‌های این ماه", periodic: true },
  { key: "party-balances", title: "مانده‌ی طرف حساب‌ها", sub: "طلب و بدهی باز هر طرف حساب", periodic: false },
  { key: "stock", title: "موجودی انبار", sub: "موجودی فعلی هر ماده", periodic: false },
];

const metrics = reactive({ sales: "…", purchases: "…", weighbridge: "…", receivable: "…" });
const busy = ref("");

async function loadMetrics() {
  const { from, to } = monthPeriod();
  try {
    const [trade, weighbridge, balances] = await Promise.all([
      api(`/reports/trade-summary?from=${from}&to=${to}`),
      api(`/reports/weighbridge?from=${from}&to=${to}`),
      api("/reports/party-balances").then(unwrap),
    ]);
    metrics.sales = fmt(trade.sales.total_minor);
    metrics.purchases = fmt(trade.purchases.total_minor);
    metrics.weighbridge = fmt(weighbridge.inbound.tickets + weighbridge.outbound.tickets);
    metrics.receivable = fmt(balances.reduce((sum, b) => sum + Number(b.receivable_minor || 0), 0));
  } catch (err) {
    toast(err.message);
  }
}

// CSV comes from the server; it needs the auth headers, so it is fetched with api() and saved as a blob.
async function download(report) {
  busy.value = report.key;
  try {
    const { from, to } = monthPeriod();
    const query = report.periodic ? `from=${from}&to=${to}&format=csv` : "format=csv";
    const blob = await api(`/reports/${report.key}?${query}`, { raw: true });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${report.key}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    toast(err.message);
  } finally {
    busy.value = "";
  }
}

loadMetrics();
</script>

<template>
  <PageHeading page="reports" :show-add="false" title="گزارش‌ها و تحلیل‌ها" sub="تصمیم‌گیری دقیق‌تر با گزارش‌های عملیاتی و مالی." />

  <div class="metric-grid">
    <article class="metric-card"><div class="metric-top">فروش این ماه <span class="metric-icon icon-emerald">↗</span></div><div class="metric-value">{{ metrics.sales }}</div><div class="metric-foot">اسناد تأییدشده</div></article>
    <article class="metric-card"><div class="metric-top">خرید این ماه <span class="metric-icon icon-blue">↙</span></div><div class="metric-value">{{ metrics.purchases }}</div><div class="metric-foot">اسناد تأییدشده</div></article>
    <article class="metric-card"><div class="metric-top">توزین‌های این ماه <span class="metric-icon icon-violet">▤</span></div><div class="metric-value">{{ metrics.weighbridge }}</div><div class="metric-foot">ورودی و خروجی</div></article>
    <article class="metric-card"><div class="metric-top">مطالبات باز <span class="metric-icon icon-amber">◫</span></div><div class="metric-value">{{ metrics.receivable }}</div><div class="metric-foot">از همه‌ی طرف حساب‌ها</div></article>
  </div>

  <article class="panel report-shortcuts">
    <div class="panel-heading">
      <div>
        <h2>گزارش‌های آماده</h2>
        <p>هر گزارش را به‌صورت فایل CSV دانلود کنید. گزارش‌های دوره‌ای برای این ماه هستند.</p>
      </div>
    </div>
    <div class="shortcut-grid">
      <button v-for="r in REPORTS" :key="r.key" class="shortcut" type="button" :disabled="busy === r.key" @click="download(r)">
        <span>⇩</span><strong>{{ r.title }}</strong><small>{{ r.sub }}</small>
      </button>
    </div>
  </article>
</template>
