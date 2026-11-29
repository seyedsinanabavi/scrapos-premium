<script setup>
import { computed, reactive, ref, watch } from "vue";
import { RouterLink } from "vue-router";
import { api, unwrap } from "../lib/api.js";
import { loadLists } from "../lib/apiPages.js";
import { fmt, isoDay } from "../lib/format.js";
import { toast } from "../lib/toast.js";
import { ui, runAction } from "../stores/ui.js";
import TrendChart from "../components/TrendChart.vue";

const STATUS = { draft: "پیش‌نویس", confirmed: "تأیید شده", cancelled: "ابطال شده" };
const STATUS_CLASS = { draft: "status-warning", confirmed: "status-success", cancelled: "status-danger" };

const metrics = reactive({ sales: "…", salesFoot: "اسناد تأییدشده", purchases: "…", purchasesFoot: "اسناد تأییدشده", receivable: "…", payable: "…" });
const daily = ref([]);
const recent = ref([]);
const loadingRecent = ref(true);
const recentError = ref("");
const query = ref("");

const visibleRecent = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return recent.value;
  return recent.value.filter((r) => [r.number, r.kind, r.party, r.status].join(" ").toLowerCase().includes(q));
});

function periodDays(count) {
  const to = new Date();
  const from = new Date(to);
  from.setDate(from.getDate() - (count - 1));
  return { from: isoDay(from), to: isoDay(to) };
}

async function loadMetrics() {
  const { from, to } = periodDays(30);
  try {
    const trade = await api(`/reports/trade-summary?from=${from}&to=${to}`);
    metrics.sales = fmt(trade.sales.total_minor);
    metrics.salesFoot = `${fmt(trade.sales.documents)} سند تأییدشده`;
    metrics.purchases = fmt(trade.purchases.total_minor);
    metrics.purchasesFoot = `${fmt(trade.purchases.documents)} سند تأییدشده`;
  } catch (err) {
    toast(err.message);
  }
  // Receivables and payables are open balances, not limited to the period.
  try {
    const balances = await api("/reports/party-balances").then(unwrap);
    metrics.receivable = fmt(balances.reduce((sum, b) => sum + Number(b.receivable_minor || 0), 0));
    metrics.payable = fmt(balances.reduce((sum, b) => sum + Number(b.payable_minor || 0), 0));
  } catch {
    metrics.receivable = "—";
    metrics.payable = "—";
  }
}

async function loadDaily() {
  const { from, to } = periodDays(30);
  try {
    daily.value = await api(`/reports/daily-trade?from=${from}&to=${to}`).then(unwrap);
  } catch (err) {
    daily.value = [];
    toast(err.message);
  }
}

async function loadRecent() {
  loadingRecent.value = true;
  recentError.value = "";
  try {
    const [{ parties }, sales, purchases] = await Promise.all([
      loadLists(),
      api("/sales?per_page=20").then(unwrap),
      api("/purchases?per_page=20").then(unwrap),
    ]);
    const partyName = new Map(parties.map((p) => [p.id, p.name]));

    recent.value = [
      ...sales.map((d) => ({ doc: d, kind: "فروش", base: "/sales" })),
      ...purchases.map((d) => ({ doc: d, kind: "خرید", base: "/purchases" })),
    ]
      .sort((a, b) => String(b.doc.created_at).localeCompare(String(a.doc.created_at)))
      .slice(0, 10)
      .map(({ doc, kind, base }) => {
        const items = doc.items || [];
        const kg = items.reduce((sum, it) => sum + Number(it.quantity || 0), 0);
        const outstanding = Number(doc.total_minor || 0) - Number(doc.paid_minor || 0);
        return {
          id: doc.id,
          base,
          number: doc.number,
          kind,
          party: partyName.get(doc.party_id) || "—",
          date: doc.created_at ? new Date(doc.created_at).toLocaleDateString("fa-IR") : "—",
          weight: items.length ? fmt(kg) : "—",
          total: fmt(doc.total_minor),
          status: doc.status,
          canPayOnline: kind === "فروش" && doc.status === "confirmed" && outstanding > 0,
        };
      });
  } catch (err) {
    recentError.value = err.message;
  } finally {
    loadingRecent.value = false;
  }
}

// The invoice needs the Bearer token and business header, so it is fetched with api() and opened as a blob.
// The tab opens first, so browsers do not block it after the await.
async function openInvoice(row) {
  const win = window.open("", "_blank");
  try {
    const blob = await api(`${row.base}/${row.id}/invoice/pdf`, { raw: true });
    const url = URL.createObjectURL(blob);
    if (win) win.location.href = url;
    else window.open(url, "_blank");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (err) {
    if (win) win.close();
    toast(err.message);
  }
}

// Starts a ZarinPal payment for the outstanding amount and sends the customer to the gateway page.
async function payOnline(row) {
  try {
    const res = await api(`/sales/${row.id}/gateway-payments`, { method: "POST", body: {}, idempotent: true });
    window.location.href = res.data.url;
  } catch (err) {
    toast(err.message);
  }
}

function load() {
  loadMetrics();
  loadDaily();
  loadRecent();
}

watch(() => ui.version, load, { immediate: true });
</script>

<template>
  <div class="page-heading">
    <div>
      <div class="eyebrow"><span class="live-dot"></span> نمای کلی کسب‌وکار</div>
      <h1>داشبورد</h1>
      <p>خلاصه‌ی ۳۰ روز اخیر و آخرین اسناد مجموعه.</p>
    </div>
    <div class="heading-actions">
      <button class="btn btn-primary" type="button" @click="runAction('new-transaction')"><span>＋</span>ثبت معامله جدید</button>
    </div>
  </div>

  <div class="metric-grid">
    <article class="metric-card"><div class="metric-top">فروش ۳۰ روز اخیر <span class="metric-icon icon-emerald">↗</span></div><div class="metric-value">{{ metrics.sales }}</div><div class="metric-foot">{{ metrics.salesFoot }}</div></article>
    <article class="metric-card"><div class="metric-top">خرید ۳۰ روز اخیر <span class="metric-icon icon-blue">↙</span></div><div class="metric-value">{{ metrics.purchases }}</div><div class="metric-foot">{{ metrics.purchasesFoot }}</div></article>
    <article class="metric-card"><div class="metric-top">مطالبات از مشتری‌ها <span class="metric-icon icon-amber">◫</span></div><div class="metric-value">{{ metrics.receivable }}</div><div class="metric-foot">مانده‌ی اسناد فروش</div></article>
    <article class="metric-card"><div class="metric-top">بدهی به تأمین‌کننده‌ها <span class="metric-icon icon-violet">◫</span></div><div class="metric-value">{{ metrics.payable }}</div><div class="metric-foot">مانده‌ی اسناد خرید</div></article>
  </div>

  <div class="dash-stack">
  <article class="panel chart-panel">
    <div class="panel-heading">
      <div><h2>روند ۳۰ روز اخیر</h2><p>مجموع اسناد تأییدشده‌ی هر روز (تومان)</p></div>
    </div>
    <TrendChart :days="daily" />
  </article>

    <article class="panel table-panel">
      <div class="panel-heading">
        <div><h2>آخرین اسناد</h2><p>آخرین خریدها و فروش‌های ثبت‌شده</p></div>
        <RouterLink class="btn btn-outline btn-sm" to="/purchases">مشاهده همه</RouterLink>
      </div>
      <div class="table-toolbar">
        <label class="table-search">⌕ <input v-model="query" placeholder="جستجو در اسناد..."></label>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr><th>شماره سند</th><th>نوع</th><th>طرف حساب</th><th>تاریخ</th><th>وزن (کیلوگرم)</th><th>مبلغ (تومان)</th><th>وضعیت</th><th>فاکتور</th></tr>
          </thead>
          <tbody>
            <tr v-if="loadingRecent"><td colspan="8">در حال بارگذاری…</td></tr>
            <tr v-else-if="recentError"><td colspan="8">{{ recentError }}</td></tr>
            <tr v-else-if="!visibleRecent.length"><td colspan="8">سندی ثبت نشده است.</td></tr>
            <template v-else>
              <tr v-for="r in visibleRecent" :key="r.base + r.id">
                <td><strong class="mono">{{ r.number }}</strong></td>
                <td>{{ r.kind }}</td>
                <td>{{ r.party }}</td>
                <td>{{ r.date }}</td>
                <td>{{ r.weight }}</td>
                <td class="amount-cell">{{ r.total }}</td>
                <td><span class="status" :class="STATUS_CLASS[r.status] || ''">{{ STATUS[r.status] || r.status }}</span></td>
                <td class="row-actions">
                  <button class="btn btn-outline btn-sm" type="button" @click="openInvoice(r)">PDF</button>
                  <button v-if="r.canPayOnline" class="btn btn-primary btn-sm" type="button" @click="payOnline(r)">پرداخت آنلاین</button>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </article>
  </div>
  </div>
</template>

<style scoped>
.dash-stack { display: grid; gap: 16px; }
.chart-panel { margin: 0; padding: 16px 18px 12px; }
.chart-panel .panel-heading { margin-bottom: 6px; }
</style>
