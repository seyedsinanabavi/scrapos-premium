<script setup>
import { ref, watch } from "vue";
import { api, unwrap } from "../lib/api.js";
import { toast } from "../lib/toast.js";
import { ui, refresh } from "../stores/ui.js";

// Cancelling writes reversing stock movements on the server, so the reason is required.
const batches = ref([]);
const batchId = ref("");
const reason = ref("");
const busy = ref(false);

async function load() {
  try {
    batches.value = await api("/processing-batches?status=confirmed&per_page=200").then(unwrap);
  } catch (err) {
    toast(err.message);
  }
}

watch(() => ui.version, load, { immediate: true });

async function cancel() {
  busy.value = true;
  try {
    await api(`/processing-batches/${batchId.value}/cancel`, {
      method: "POST",
      body: { reason: reason.value.trim() },
      idempotent: true,
    });
    toast("دسته ابطال شد.");
    batchId.value = "";
    reason.value = "";
    refresh();
  } catch (err) {
    toast(err.message);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <article class="panel report-shortcuts">
    <div class="panel-heading">
      <div>
        <h2>ابطال دسته‌ی فرآوری</h2>
        <p>ابطال یک دسته‌ی تأییدشده، حرکت برگشتی در موجودی ثبت می‌کند. دلیل ابطال الزامی است.</p>
      </div>
    </div>
    <form v-if="batches.length" class="form-grid" @submit.prevent="cancel">
      <label class="field"><span>دسته *</span>
        <select v-model="batchId" required>
          <option value="">انتخاب کنید</option>
          <option v-for="b in batches" :key="b.id" :value="b.id">{{ b.number }}</option>
        </select>
      </label>
      <label class="field"><span>دلیل ابطال *</span><input v-model="reason" required minlength="3" maxlength="255"></label>
      <div class="modal-actions"><button type="submit" class="btn btn-primary" :disabled="busy">ابطال دسته</button></div>
    </form>
    <p v-else class="muted">دسته‌ی تأییدشده‌ای برای ابطال وجود ندارد.</p>
  </article>
</template>
