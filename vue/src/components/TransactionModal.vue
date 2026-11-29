<script setup>
import { computed, reactive, ref, watch } from "vue";
import { api } from "../lib/api.js";
import { loadLists } from "../lib/apiPages.js";
import { toast } from "../lib/toast.js";
import { ui, refresh } from "../stores/ui.js";
import AppModal from "./AppModal.vue";

const EMPTY = () => ({ type: "خرید", party_id: "", material_id: "", warehouse_id: "", weight: "", price: "", status: "تسویه شده" });
const form = reactive(EMPTY());
const lists = reactive({ parties: [], materials: [], warehouses: [] });
const busy = ref(false);

// Purchases need suppliers and sales need customers; a party can be both.
const parties = computed(() => lists.parties.filter((p) => (form.type === "خرید" ? p.is_supplier : p.is_customer)));

watch(
  () => ui.transaction,
  async (open) => {
    if (!open) return;
    Object.assign(form, EMPTY());
    try {
      Object.assign(lists, await loadLists());
    } catch (err) {
      toast(err.message);
    }
  },
);

watch(
  () => form.type,
  () => (form.party_id = ""),
);

async function submit() {
  const kg = Number(form.weight);
  const price = Number(form.price);
  const path = form.type === "خرید" ? "/purchases" : "/sales";
  // The client sends only inputs; the server computes line totals.
  const body = {
    party_id: form.party_id || null,
    warehouse_id: form.warehouse_id,
    items: [{ material_id: form.material_id, quantity: kg, unit_price_minor: price }],
    paid_minor: form.status === "تسویه شده" ? kg * price : 0,
  };

  busy.value = true;
  let doc;
  try {
    doc = (await api(path, { method: "POST", body, idempotent: true })).data;
  } catch (err) {
    busy.value = false;
    toast(err.message);
    return;
  }

  try {
    await api(`${path}/${doc.id}/confirm`, { method: "POST", idempotent: true });
  } catch (err) {
    busy.value = false;
    toast(`سند ${doc.number} به‌صورت پیش‌نویس ذخیره شد، اما تأیید نشد: ${err.message}`);
    return;
  }

  busy.value = false;
  ui.transaction = false;
  refresh();
  toast(`سند ${doc.number} ثبت و تأیید شد.`);
}
</script>

<template>
  <AppModal :open="ui.transaction" title="ثبت معامله جدید" @close="ui.transaction = false">
    <form @submit.prevent="submit">
      <div class="form-grid">
        <label class="field"><span>نوع عملیات</span>
          <select v-model="form.type"><option value="خرید">خرید</option><option value="فروش">فروش</option></select>
        </label>
        <label class="field"><span>نوع ضایعات</span>
          <select v-model="form.material_id" required>
            <option value="">انتخاب کنید</option>
            <option v-for="m in lists.materials" :key="m.id" :value="m.id">{{ m.name_fa }}</option>
          </select>
        </label>
        <label class="field"><span>طرف حساب</span>
          <select v-model="form.party_id" required>
            <option value="">انتخاب کنید</option>
            <option v-for="p in parties" :key="p.id" :value="p.id">{{ p.name }}</option>
          </select>
        </label>
        <label class="field"><span>انبار</span>
          <select v-model="form.warehouse_id" required>
            <option value="">انتخاب کنید</option>
            <option v-for="w in lists.warehouses" :key="w.id" :value="w.id">{{ w.name }}</option>
          </select>
        </label>
        <label class="field"><span>وزن (کیلوگرم)</span><input v-model="form.weight" type="number" min="1" required placeholder="مثلاً 2500"></label>
        <label class="field"><span>قیمت هر کیلوگرم (تومان)</span><input v-model="form.price" type="number" min="1" required placeholder="مثلاً 45000"></label>
        <label class="field"><span>وضعیت</span>
          <select v-model="form.status">
            <option>تسویه شده</option><option>در انتظار</option><option>سررسید گذشته</option>
          </select>
        </label>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-quiet" @click="ui.transaction = false">انصراف</button>
        <button type="submit" class="btn btn-primary" :disabled="busy">ثبت معامله <span>↗</span></button>
      </div>
    </form>
  </AppModal>
</template>
