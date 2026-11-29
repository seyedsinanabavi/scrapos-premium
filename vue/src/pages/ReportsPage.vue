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

  <section class="report-section">
    <div class="section-title">
      <h2>گزارش‌های آماده</h2>
      <p>هر گزارش را به‌صورت فایل CSV دانلود کنید. گزارش‌های «این ماه» از اول ماه تا امروز را در بر می‌گیرند.</p>
    </div>
    <div class="report-grid">
      <article v-for="r in REPORTS" :key="r.key" class="report-card">
        <div class="report-top">
          <span class="report-icon">⇩</span>
          <span class="report-tag" :class="r.periodic ? 'tag-period' : 'tag-live'">{{ r.periodic ? 'این ماه' : 'وضعیت فعلی' }}</span>
        </div>
        <h3>{{ r.title }}</h3>
        <p>{{ r.sub }}</p>
        <button class="report-download" type="button" :disabled="busy === r.key" @click="download(r)">
          <span v-if="busy === r.key" class="spinner" aria-hidden="true"></span>
          {{ busy === r.key ? 'در حال آماده‌سازی…' : 'دانلود CSV' }}
        </button>
      </article>
    </div>
  </section>
</template>

<style scoped>
.report-section { margin-top: 22px; }
.section-title h2 { margin: 0 0 4px; font-size: 18px; }
.section-title p { margin: 0 0 16px; color: var(--muted, #667085); font-size: 14px; line-height: 1.8; }
.report-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; }
.report-card {
  display: flex; flex-direction: column; gap: 10px;
  padding: 20px; border-radius: 16px;
  background: var(--panel, #fff); border: 1px solid var(--border, #e5e7eb);
  box-shadow: 0 1px 2px #0000000a;
  transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
}
.report-card:hover { transform: translateY(-2px); box-shadow: 0 10px 30px #0000001a; border-color: #10b98166; }
.report-card h3 { margin: 4px 0 0; font-size: 16px; }
.report-card p { margin: 0; color: var(--muted, #667085); font-size: 13px; line-height: 1.8; flex: 1; }
.report-top { display: flex; justify-content: space-between; align-items: center; }
.report-icon {
  width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center;
  background: #10b9811a; color: #059669; font-size: 18px; font-weight: 700;
}
.report-tag { font-size: 12px; padding: 4px 10px; border-radius: 999px; }
.tag-period { background: #3b82f61a; color: #2563eb; }
.tag-live { background: #f59e0b1a; color: #b45309; }
.report-download {
  margin-top: 6px; width: 100%; padding: 11px 14px; border: 0; border-radius: 12px; cursor: pointer;
  background: #10b981; color: #fff; font-weight: 600; font-size: 14px;
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
}
.report-download:hover:not(:disabled) { background: #059669; }
.report-download:disabled { opacity: 0.7; cursor: progress; }
.spinner {
  width: 14px; height: 14px; border-radius: 50%;
  border: 2px solid #ffffff66; border-top-color: #fff;
  animation: spin 0.8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
</style>
