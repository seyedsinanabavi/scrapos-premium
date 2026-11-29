<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { RouterLink, RouterView, useRoute, useRouter } from "vue-router";
import { pages } from "../data/pages.js";
import { toast } from "../lib/toast.js";

// The gateway sends the customer back with ?gateway=<status>; show the result once, then clean the URL.
const GATEWAY_NOTICES = {
  paid: "پرداخت با موفقیت ثبت شد.",
  failed: "پرداخت ناموفق بود یا لغو شد.",
  needs_review: "پرداخت دریافت شد اما ثبت آن نیاز به بررسی دارد.",
  unknown: "درخواست پرداخت پیدا نشد.",
};
function showGatewayNotice() {
  const status = new URLSearchParams(location.search).get("gateway");
  if (!status) return;
  toast(GATEWAY_NOTICES[status] || "وضعیت پرداخت نامشخص است.");
  history.replaceState(null, "", location.pathname + location.hash);
}
import { business, userName, signOut } from "../stores/auth.js";
import { ui, closeAll } from "../stores/ui.js";
import ToastStack from "./ToastStack.vue";
import TransactionModal from "./TransactionModal.vue";
import WeighModal from "./WeighModal.vue";
import EntityModal from "./EntityModal.vue";
import ProcessingModal from "./ProcessingModal.vue";

const route = useRoute();
const router = useRouter();
const menuOpen = ref(false);
const searchInput = ref(null);
const query = ref("");
const dark = ref(false);

const crumb = computed(() => pages[route.name]?.title || "");
const initial = computed(() => (userName.value || "ـ").charAt(0));

// Groups in the sidebar, in the same order as the original layout.
const GROUPS = [
  { label: "نمای کلی", pages: ["dashboard"] },
  { label: "عملیات", pages: ["weighbridge", "inventory", "materials", "purchases", "sales", "processing"] },
  { label: "ارتباطات و مالی", pages: ["contacts", "finance", "fleet"] },
  { label: "تحلیل و مدیریت", pages: ["reports", "team", "settings"] },
];
const ICONS = {
  dashboard: "▦", weighbridge: "▤", inventory: "▧", materials: "◈", purchases: "↙", sales: "↗",
  processing: "⚙", contacts: "♙", finance: "◫", fleet: "▰", reports: "⌁", team: "♧", settings: "⚙",
};

// Theme: the choice is per browser, so localStorage is fine for it.
function applyTheme() {
  document.body.classList.toggle("dark-mode", dark.value);
}
function toggleTheme() {
  dark.value = !dark.value;
  applyTheme();
  try {
    localStorage.setItem("scrapos-theme", dark.value ? "dark" : "light");
  } catch {
    /* storage can be blocked */
  }
}

function openMenu(open) {
  menuOpen.value = open;
}

// Global search: Enter jumps to the first page whose title or key matches.
function search(e) {
  const text = query.value.trim();
  if (!text) return;
  const lower = text.toLowerCase();
  const match = Object.entries(pages).find(([key, page]) => page.title.includes(text) || key.includes(lower));
  if (match) router.push(`/${match[0]}`);
  else toast("نتیجه‌ای برای جستجوی شما پیدا نشد.");
  e.target.blur();
}

function onKey(e) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    searchInput.value?.focus();
  }
  if (e.key === "Escape") closeAll();
}

watch(
  () => route.fullPath,
  () => openMenu(false),
);

onMounted(() => {
  try {
    dark.value = localStorage.getItem("scrapos-theme") === "dark";
  } catch {
    dark.value = false;
  }
  applyTheme();
  showGatewayNotice();
  window.addEventListener("keydown", onKey);
});
onBeforeUnmount(() => window.removeEventListener("keydown", onKey));
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar" :class="{ open: menuOpen }">
      <div class="brand">
        <div class="brand-mark"><span class="brand-symbol">↻</span></div>
        <div class="brand-copy">
          <strong>SCRAP<span>OS</span></strong><small>RECYCLING INTELLIGENCE</small>
        </div>
        <button class="icon-btn sidebar-close" type="button" aria-label="بستن منو" @click="openMenu(false)">×</button>
      </div>
      <div class="workspace-switch">
        <div class="workspace-avatar">{{ business?.name?.charAt(0) || 'S' }}</div>
        <div class="workspace-copy">
          <strong>{{ business?.name }}</strong><small>فضای کاری اصلی</small>
        </div>
        <span class="chevron">⌄</span>
      </div>

      <nav class="nav-menu">
        <template v-for="group in GROUPS" :key="group.label">
          <div class="nav-label">{{ group.label }}</div>
          <RouterLink v-for="key in group.pages" :key="key" class="nav-link" active-class="active" :to="`/${key}`">
            <span class="nav-icon">{{ ICONS[key] }}</span><span>{{ pages[key].title }}</span>
          </RouterLink>
        </template>
      </nav>

      <div class="sidebar-bottom">
        <div class="sidebar-user">
          <div class="avatar avatar-green">{{ initial }}</div>
          <div class="user-copy">
            <strong>{{ userName }}</strong><small>{{ business?.role }}</small>
          </div>
          <button class="more-btn" type="button" title="خروج" @click="signOut">⎋</button>
        </div>
      </div>
    </aside>

    <main class="main-area">
      <header class="topbar">
        <div class="topbar-start">
          <button class="icon-btn mobile-menu" type="button" aria-label="منو" @click="openMenu(true)">☰</button>
          <div class="breadcrumb">
            <span>{{ business?.name }}</span><span class="crumb-sep">/</span><strong>{{ crumb }}</strong>
          </div>
        </div>
        <div class="topbar-actions">
          <label class="global-search">
            <span>⌕</span>
            <input ref="searchInput" v-model="query" type="search" placeholder="جستجو در ScrapOS..." @keydown.enter="search"><kbd>⌘ K</kbd>
          </label>
          <button class="icon-btn top-icon" type="button" title="تغییر پوسته" @click="toggleTheme">◐</button>
          <div class="top-divider"></div>
          <div class="top-user">
            <div class="avatar avatar-green">{{ initial }}</div>
            <div><strong>{{ userName }}</strong><small>{{ business?.role }}</small></div>
          </div>
        </div>
      </header>

      <section class="page-content" aria-live="polite">
        <RouterView />
      </section>
      <footer class="site-credit">طراحی شده توسط شرکت درجه</footer>
    </main>
  </div>

  <div class="sidebar-backdrop" :class="{ show: menuOpen }" @click="openMenu(false)"></div>
  <ToastStack />
  <TransactionModal />
  <WeighModal />
  <EntityModal />
  <ProcessingModal />
</template>
