<script setup>
import { reactive, ref, watch } from "vue";
import { api } from "../lib/api.js";
import { loadLists } from "../lib/apiPages.js";
import { toast } from "../lib/toast.js";
import { ui, refresh } from "../stores/ui.js";
import AppModal from "./AppModal.vue";

const EMPTY = () => ({ type: "inbound", party_id: "", material_id: "", warehouse_id: "", plate: "", driver: "", gross: "", tare: "", notes: "" });
const form = reactive(EMPTY());
const lists = reactive({ parties: [], materials: [], warehouses: [] });
const busy = ref(false);

watch(
  () => ui.weigh,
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

const optional = (value) => (String(value ?? "").trim() || null);

async function submit() {
  const gross = Number(form.gross);
  const tare = Number(form.tare);
  if (tare >= gross) {
    toast("وزن ناخالص باید بیشتر از وزن تاره باشد.");
    return;
  }

  const body = {
    type: form.type,
    party_id: optional(form.party_id),
    material_id: form.material_id,
    warehouse_id: optional(form.warehouse_id),
    vehicle_plate: optional(form.plate),
    driver_name: optional(form.driver),
    gross_weight: gross,
    tare_weight: tare,
    notes: optional(form.notes),
  };

  busy.value = true;
  let ticket;
  try {
    ticket = (await api("/weighbridge-tickets", { method: "POST", body, idempotent: true })).data;
  } catch (err) {
    busy.value = false;
    toast(err.message);
    return;
  }

  try {
    await api(`/weighbridge-tickets/${ticket.id}/confirm`, { method: "POST", idempotent: true });
  } catch (err) {
    busy.value = false;
    toast(`توزین ${ticket.number} ذخیره شد، اما تأیید نشد: ${err.message}`);
    return;
  }

  busy.value = false;
  ui.weigh = false;
  refresh();
  toast(`توزین ${ticket.number} ثبت و تأیید شد.`);
}
</script>

<template>
  <AppModal :open="ui.weigh" title="ثبت توزین جدید" @close="ui.weigh = false">
    <form @submit.prevent="submit">
      <div class="form-grid">
        <label class="field"><span>جهت</span>
          <select v-model="form.type"><option value="inbound">ورودی</option><option value="outbound">خروجی</option></select>
        </label>
        <label class="field"><span>طرف حساب</span>
          <select v-model="form.party_id">
            <option value="">بدون طرف حساب</option>
            <option v-for="p in lists.parties" :key="p.id" :value="p.id">{{ p.name }}</option>
          </select>
        </label>
        <label class="field"><span>نوع ضایعات</span>
          <select v-model="form.material_id" required>
            <option value="">انتخاب کنید</option>
            <option v-for="m in lists.materials" :key="m.id" :value="m.id">{{ m.name_fa }}</option>
          </select>
        </label>
        <label class="field"><span>انبار</span>
          <select v-model="form.warehouse_id">
            <option value="">بدون انبار</option>
            <option v-for="w in lists.warehouses" :key="w.id" :value="w.id">{{ w.name }}</option>
          </select>
        </label>
        <label class="field"><span>پلاک خودرو</span><input v-model="form.plate" placeholder="مثلاً 12ب345 ایران 67"></label>
        <label class="field"><span>نام راننده</span><input v-model="form.driver"></label>
        <label class="field"><span>وزن ناخالص (کیلوگرم)</span><input v-model="form.gross" type="number" min="1" required></label>
        <label class="field"><span>وزن تاره (کیلوگرم)</span><input v-model="form.tare" type="number" min="0" required></label>
        <label class="field wide"><span>یادداشت</span><input v-model="form.notes"></label>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-quiet" @click="ui.weigh = false">انصراف</button>
        <button type="submit" class="btn btn-primary" :disabled="busy">ثبت و تأیید توزین</button>
      </div>
    </form>
  </AppModal>
</template>
