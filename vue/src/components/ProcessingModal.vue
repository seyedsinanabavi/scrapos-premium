<script setup>
import { reactive, ref, watch } from "vue";
import { api } from "../lib/api.js";
import { loadLists } from "../lib/apiPages.js";
import { toast } from "../lib/toast.js";
import { ui, refresh } from "../stores/ui.js";
import AppModal from "./AppModal.vue";

const lists = reactive({ parties: [], materials: [], warehouses: [] });
const form = reactive({ warehouse_id: "", notes: "", inputs: [], outputs: [] });
const busy = ref(false);

const newRow = () => ({ material_id: "", quantity: "" });

watch(
  () => ui.processing,
  async (open) => {
    if (!open) return;
    Object.assign(form, { warehouse_id: "", notes: "", inputs: [newRow()], outputs: [newRow()] });
    try {
      Object.assign(lists, await loadLists());
    } catch (err) {
      toast(err.message);
    }
  },
);

function cleanRows(rows) {
  return rows
    .filter((r) => r.material_id || r.quantity !== "")
    .map((r) => ({ material_id: r.material_id, quantity: Number(r.quantity) }));
}

// Records the batch, then confirms it so stock moves: inputs leave the warehouse and outputs arrive.
async function submit() {
  const body = {
    warehouse_id: form.warehouse_id,
    notes: String(form.notes).trim() || null,
    inputs: cleanRows(form.inputs),
    outputs: cleanRows(form.outputs),
  };

  busy.value = true;
  let batch;
  try {
    batch = (await api("/processing-batches", { method: "POST", body, idempotent: true })).data;
  } catch (err) {
    busy.value = false;
    toast(err.message);
    return;
  }

  try {
    await api(`/processing-batches/${batch.id}/confirm`, { method: "POST", idempotent: true });
  } catch (err) {
    busy.value = false;
    toast(`دسته ${batch.number} ذخیره شد، اما تأیید نشد: ${err.message}`);
    return;
  }

  busy.value = false;
  ui.processing = false;
  refresh();
  toast(`دسته ${batch.number} ثبت و تأیید شد.`);
}
</script>

<template>
  <AppModal :open="ui.processing" title="ثبت عملیات فرآوری" @close="ui.processing = false">
    <form @submit.prevent="submit">
      <div class="form-grid">
        <label class="field"><span>انبار / خط فرآوری</span>
          <select v-model="form.warehouse_id" required>
            <option value="">انتخاب کنید</option>
            <option v-for="w in lists.warehouses" :key="w.id" :value="w.id">{{ w.name }}</option>
          </select>
        </label>
        <label class="field"><span>یادداشت</span><input v-model="form.notes"></label>
      </div>

      <h3>ورودی‌ها</h3>
      <div v-for="(row, i) in form.inputs" :key="'in' + i" class="proc-row">
        <select v-model="row.material_id" required>
          <option value="">ماده</option>
          <option v-for="m in lists.materials" :key="m.id" :value="m.id">{{ m.name_fa }}</option>
        </select>
        <input v-model="row.quantity" type="number" min="0.001" step="0.001" placeholder="وزن (کیلوگرم)" required>
        <button type="button" class="icon-btn" title="حذف" @click="form.inputs.splice(i, 1)">×</button>
      </div>
      <button type="button" class="btn btn-outline btn-sm" @click="form.inputs.push(newRow())">＋ افزودن ورودی</button>

      <h3>خروجی‌ها</h3>
      <div v-for="(row, i) in form.outputs" :key="'out' + i" class="proc-row">
        <select v-model="row.material_id" required>
          <option value="">ماده</option>
          <option v-for="m in lists.materials" :key="m.id" :value="m.id">{{ m.name_fa }}</option>
        </select>
        <input v-model="row.quantity" type="number" min="0.001" step="0.001" placeholder="وزن (کیلوگرم)" required>
        <button type="button" class="icon-btn" title="حذف" @click="form.outputs.splice(i, 1)">×</button>
      </div>
      <button type="button" class="btn btn-outline btn-sm" @click="form.outputs.push(newRow())">＋ افزودن خروجی</button>

      <div class="modal-actions">
        <button type="button" class="btn btn-quiet" @click="ui.processing = false">انصراف</button>
        <button type="submit" class="btn btn-primary" :disabled="busy">ثبت و تأیید</button>
      </div>
    </form>
  </AppModal>
</template>
