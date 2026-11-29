<script setup>
import { computed, reactive, ref, watch } from "vue";
import { api, unwrap } from "../lib/api.js";
import { toast } from "../lib/toast.js";
import { ui, refresh } from "../stores/ui.js";
import AppModal from "./AppModal.vue";

// Fields for each kind of record. A select with a `source` loads its options from the API.
const KINDS = {
  party: {
    title: "شخص جدید",
    endpoint: "/parties",
    fields: [
      { key: "name", label: "نام", required: true },
      { key: "phone", label: "تلفن" },
      { key: "address", label: "آدرس" },
      {
        key: "roles", type: "checks",
        options: [["is_customer", "مشتری"], ["is_supplier", "تأمین‌کننده"], ["is_driver", "راننده"], ["is_contractor", "پیمانکار"]],
      },
      { key: "notes", label: "یادداشت" },
    ],
  },
  material: {
    title: "ماده‌ی جدید",
    endpoint: "/materials",
    fields: [
      { key: "category_id", label: "گروه", type: "select", source: "categories", required: true },
      { key: "code", label: "کد", required: true, ltr: true },
      { key: "name_fa", label: "نام فارسی", required: true },
      { key: "name_en", label: "نام انگلیسی", ltr: true },
      { key: "unit", label: "واحد", required: true, value: "kg" },
      { key: "suggested_buy_price_minor", label: "قیمت پیشنهادی خرید (تومان)", type: "number" },
      { key: "suggested_sell_price_minor", label: "قیمت پیشنهادی فروش (تومان)", type: "number" },
      { key: "reorder_level", label: "حد سفارش مجدد", type: "number" },
    ],
  },
  warehouse: {
    title: "انبار جدید",
    endpoint: "/warehouses",
    fields: [
      { key: "code", label: "کد انبار", required: true, ltr: true },
      { key: "name", label: "نام انبار", required: true },
      { key: "address", label: "آدرس" },
    ],
  },
  vehicle: {
    title: "خودروی جدید",
    endpoint: "/vehicles",
    fields: [
      { key: "plate", label: "پلاک", required: true, ltr: true },
      { key: "type", label: "نوع خودرو" },
      { key: "capacity_kg", label: "ظرفیت (کیلوگرم)", type: "number" },
      { key: "driver_id", label: "راننده", type: "select", source: "drivers" },
      { key: "notes", label: "یادداشت" },
    ],
  },
  finance: {
    title: "تراکنش مالی جدید",
    endpoint: "/finance/transactions",
    fields: [
      { key: "account_id", label: "حساب", type: "select", source: "accounts", required: true },
      { key: "direction", label: "نوع", type: "select", required: true, options: [["in", "دریافت (ورودی)"], ["out", "پرداخت (خروجی)"]] },
      { key: "amount_minor", label: "مبلغ (تومان)", type: "number", required: true },
      { key: "reason", label: "شرح", required: true },
    ],
  },
};

const config = computed(() => (ui.entity ? KINDS[ui.entity] : null));
const form = reactive({});
const options = reactive({});
const busy = ref(false);

async function loadOptions(field) {
  if (field.options) return field.options;
  if (field.source === "categories") return (await api("/material-categories").then(unwrap)).map((c) => [c.id, c.name]);
  if (field.source === "accounts") return (await api("/finance/accounts?per_page=200").then(unwrap)).map((a) => [a.id, a.name]);
  if (field.source === "drivers") {
    return (await api("/parties?per_page=200").then(unwrap)).filter((p) => p.is_driver).map((p) => [p.id, p.name]);
  }
  return [];
}

// Reset the form and load select options each time a kind is opened.
watch(
  () => ui.entity,
  async (kind) => {
    if (!kind) return;
    for (const key of Object.keys(form)) delete form[key];
    for (const key of Object.keys(options)) delete options[key];
    for (const field of KINDS[kind].fields) {
      if (field.type === "checks") field.options.forEach(([k]) => (form[k] = false));
      else form[field.key] = field.value ?? "";
      if (field.type === "select") {
        try {
          options[field.key] = await loadOptions(field);
        } catch (err) {
          toast(err.message);
          options[field.key] = [];
        }
      }
    }
  },
);

// Empty text becomes null, numbers become numbers, role checkboxes stay booleans.
function collect() {
  const body = {};
  for (const field of config.value.fields) {
    if (field.type === "checks") {
      field.options.forEach(([key]) => (body[key] = form[key] === true));
      continue;
    }
    const raw = String(form[field.key] ?? "").trim();
    if (field.type === "number") body[field.key] = raw === "" ? null : Number(raw);
    else body[field.key] = raw === "" ? null : raw;
  }
  return body;
}

async function submit() {
  busy.value = true;
  try {
    await api(config.value.endpoint, { method: "POST", body: collect(), idempotent: true });
    toast(`${config.value.title} ثبت شد.`);
    ui.entity = null;
    refresh();
  } catch (err) {
    toast(err.message);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <AppModal :open="!!ui.entity" :title="config?.title || 'افزودن'" @close="ui.entity = null">
    <form v-if="config" @submit.prevent="submit">
      <div class="form-grid">
        <template v-for="field in config.fields" :key="field.key">
          <div v-if="field.type === 'checks'" class="field wide">
            <span>نقش‌ها</span>
            <div class="check-row">
              <label v-for="[key, label] in field.options" :key="key"><input v-model="form[key]" type="checkbox"> {{ label }}</label>
            </div>
          </div>
          <label v-else-if="field.type === 'select'" class="field">
            <span>{{ field.label }}{{ field.required ? ' *' : '' }}</span>
            <select v-model="form[field.key]" :required="field.required">
              <option value="">انتخاب کنید</option>
              <option v-for="[value, label] in options[field.key] || []" :key="value" :value="value">{{ label }}</option>
            </select>
          </label>
          <label v-else class="field">
            <span>{{ field.label }}{{ field.required ? ' *' : '' }}</span>
            <input v-model="form[field.key]" :type="field.type === 'number' ? 'number' : 'text'" :required="field.required" :dir="field.ltr ? 'ltr' : null">
          </label>
        </template>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-quiet" @click="ui.entity = null">انصراف</button>
        <button type="submit" class="btn btn-primary" :disabled="busy">ثبت</button>
      </div>
    </form>
  </AppModal>
</template>
