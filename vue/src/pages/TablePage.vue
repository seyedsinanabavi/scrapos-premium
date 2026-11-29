<script setup>
import { ref, computed, watch } from "vue";
import { pages } from "../data/pages.js";
import { apiPages } from "../lib/apiPages.js";
import { toast } from "../lib/toast.js";
import { ui } from "../stores/ui.js";
import PageHeading from "../components/PageHeading.vue";
import DataTable from "../components/DataTable.vue";
import ProcessingCancel from "../components/ProcessingCancel.vue";

const props = defineProps({ page: { type: String, required: true } });

const config = computed(() => pages[props.page]);
const rows = ref([]);
const loading = ref(true);
const error = ref("");

// Pages backed by the API load their rows; the rest (such as team) use the static rows in data/pages.js.
async function load() {
  loading.value = true;
  error.value = "";
  try {
    rows.value = apiPages[props.page] ? await apiPages[props.page]() : config.value.rows || [];
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

watch([() => props.page, () => ui.version], load, { immediate: true });
</script>

<template>
  <PageHeading :page="page" :title="config.title" :sub="config.sub" />
  <p v-if="loading" class="panel muted">در حال بارگذاری اطلاعات…</p>
  <article v-else-if="error" class="panel"><p class="status status-danger">{{ error }}</p></article>
  <DataTable v-else :columns="config.columns" :rows="rows" />
  <ProcessingCancel v-if="page === 'processing'" />
</template>
