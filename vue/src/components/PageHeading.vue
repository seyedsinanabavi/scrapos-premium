<script setup>
import { computed } from "vue";
import { runAction } from "../stores/ui.js";
import { toast } from "../lib/toast.js";

const props = defineProps({
  page: String,
  title: String,
  sub: String,
  showAdd: { type: Boolean, default: true },
});

// The main button of each page: which action it runs and its label.
const ADD = {
  weighbridge: ["weigh", "ثبت توزین جدید"],
  contacts: ["add-party", "افزودن شخص جدید"],
  materials: ["add-material", "افزودن ماده جدید"],
  inventory: ["add-warehouse", "افزودن انبار جدید"],
  processing: ["add-processing", "ثبت عملیات فرآوری"],
  fleet: ["add-vehicle", "ثبت خودرو جدید"],
  finance: ["add-transaction", "ثبت تراکنش مالی"],
};

const add = computed(() => ADD[props.page] || ["add", "افزودن مورد جدید"]);
</script>

<template>
  <div class="page-heading">
    <div>
      <div class="eyebrow"><span class="live-dot"></span> SCRAPOS WORKSPACE</div>
      <h1>{{ title }}</h1>
      <p>{{ sub }}</p>
    </div>
    <div class="heading-actions">
      <button class="btn btn-quiet" type="button" @click="toast('بازه زمانی انتخاب شد.')">▦ ۳۰ روز گذشته ⌄</button>
      <button v-if="showAdd" class="btn btn-primary" type="button" @click="runAction(add[0])"><span>＋</span>{{ add[1] }}</button>
    </div>
  </div>
</template>
