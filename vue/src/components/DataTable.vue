<script setup>
import { computed, ref } from "vue";
import { exportCsv } from "../lib/csv.js";
import { toast } from "../lib/toast.js";

const props = defineProps({
  columns: { type: Array, required: true },
  rows: { type: Array, required: true },
});

const SUCCESS = ["تکمیل شده", "تسویه شده", "موجود", "فعال", "تأیید شده", "تحویل شده", "ثبت شده"];
const WARNING = ["در انتظار", "در حال انجام", "در مسیر", "برنامه‌ریزی شده", "پیش‌نویس"];
const statusClass = (text) => (SUCCESS.includes(text) ? "status-success" : WARNING.includes(text) ? "status-warning" : "status-danger");

const query = ref("");
const visible = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return props.rows;
  return props.rows.filter((row) => row.join(" ").toLowerCase().includes(q));
});

function download() {
  if (!visible.value.length) {
    toast("جدولی برای خروجی وجود ندارد.");
    return;
  }
  exportCsv(props.columns, visible.value);
  toast("فایل CSV آماده شد.");
}
</script>

<template>
  <article class="panel table-panel">
    <div class="table-toolbar">
      <label class="table-search">⌕ <input v-model="query" placeholder="جستجو در اطلاعات..."></label>
      <div class="toolbar-actions">
        <button class="filter-btn" type="button" @click="download">⇩ خروجی CSV</button>
        <button class="filter-btn" type="button" @click="toast('فیلتر پیشرفته آماده استفاده است.')">☷ فیلتر</button>
      </div>
    </div>
    <div class="table-scroll">
      <table class="data-table">
        <thead>
          <tr><th v-for="column in columns" :key="column">{{ column }}</th></tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in visible" :key="i">
            <td v-for="(cell, j) in row" :key="j">
              <strong v-if="j === 0" class="mono">{{ cell }}</strong>
              <span v-else-if="j === row.length - 1" class="status" :class="statusClass(cell)">{{ cell }}</span>
              <template v-else>{{ cell }}</template>
            </td>
          </tr>
          <tr v-if="!visible.length"><td :colspan="columns.length">موردی ثبت نشده است.</td></tr>
        </tbody>
      </table>
    </div>
    <div class="table-pagination">
      <span>نمایش {{ visible.length }} مورد از {{ rows.length }} مورد</span>
      <div><button disabled>قبلی</button><button class="current">۱</button><button disabled>بعدی</button></div>
    </div>
  </article>
</template>
