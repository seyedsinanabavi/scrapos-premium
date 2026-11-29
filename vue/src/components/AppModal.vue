<script setup>
defineProps({
  open: Boolean,
  title: String,
});
const emit = defineEmits(["close"]);
</script>

<template>
  <div class="modal-backdrop" :class="{ open }" @click.self="emit('close')">
    <section class="modal" role="dialog" aria-modal="true">
      <div class="modal-head">
        <div>
          <span class="eyebrow">SCRAPOS WORKSPACE</span>
          <h2>{{ title }}</h2>
        </div>
        <button class="icon-btn" type="button" aria-label="بستن" @click="emit('close')">×</button>
      </div>
      <slot />
    </section>
  </div>
</template>
