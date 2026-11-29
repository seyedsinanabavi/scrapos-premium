<script setup>
import { onBeforeUnmount, onMounted } from "vue";
import AppShell from "./components/AppShell.vue";
import AppLogin from "./components/AppLogin.vue";
import { auth, restoreSession, handleUnauthorized } from "./stores/auth.js";

onMounted(() => {
  window.addEventListener("scrapos:unauthorized", handleUnauthorized);
  restoreSession();
});
onBeforeUnmount(() => window.removeEventListener("scrapos:unauthorized", handleUnauthorized));
</script>

<template>
  <div v-if="auth.checking" class="boot">در حال بارگذاری…</div>
  <AppLogin v-else-if="!auth.session?.business" />
  <AppShell v-else />
</template>
