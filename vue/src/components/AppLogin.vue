<script setup>
import { ref } from "vue";
import { auth, businesses, signIn, chooseBusiness, signOut } from "../stores/auth.js";

const email = ref("");
const password = ref("");
const busy = ref(false);
const error = ref("");
const selected = ref("");

async function submit() {
  busy.value = true;
  error.value = "";
  try {
    await signIn(email.value, password.value);
  } catch (err) {
    error.value = err.message;
  } finally {
    busy.value = false;
  }
}

function pick() {
  const item = businesses.value.find((b) => b.id === selected.value);
  if (item) chooseBusiness(item);
}
</script>

<template>
  <div class="auth-screen">
    <section class="auth-card">
      <div class="auth-top">
        <span class="auth-logo">SCRAPOS</span>
        <span class="eyebrow">فضای کاری</span>
      </div>

      <!-- Signed in, but several businesses: choose one before entering. -->
      <template v-if="auth.session && !auth.session.business">
        <h1>به کدام مجموعه وارد می‌شوید؟</h1>
        <p>دسترسی‌ها و اطلاعات بر اساس مجموعه انتخاب‌شده محدود می‌شوند.</p>
        <label class="field">مجموعه
          <select v-model="selected">
            <option value="">انتخاب کنید</option>
            <option v-for="b in businesses" :key="b.id" :value="b.id">{{ b.name }} — {{ b.role }}</option>
          </select>
        </label>
        <button class="btn btn-primary" type="button" :disabled="!selected" @click="pick">ادامه</button>
        <button class="btn btn-quiet" type="button" @click="signOut">خروج از حساب</button>
      </template>

      <template v-else>
        <h1>ورود به حساب کاربری</h1>
        <p>برای مشاهده اطلاعات واقعی مجموعه، وارد حساب خود شوید.</p>
        <form @submit.prevent="submit">
          <label class="field">ایمیل<input v-model="email" type="email" autocomplete="username" required></label>
          <label class="field">رمز عبور<input v-model="password" type="password" autocomplete="current-password" required></label>
          <div class="auth-error">{{ error || auth.error }}</div>
          <button class="btn btn-primary" type="submit" :disabled="busy">{{ busy ? 'در حال ورود…' : 'ورود امن' }}</button>
        </form>
      </template>
    </section>
  </div>
</template>

<style scoped>
.auth-screen { position: fixed; inset: 0; z-index: 10000; background: var(--bg, #f5f6f8); display: grid; place-items: center; padding: 20px; }
.auth-card { width: min(440px, 100%); background: var(--panel, #fff); border: 1px solid var(--border, #e5e7eb); border-radius: 20px; padding: 28px; box-shadow: 0 24px 80px #0002; }
.auth-card h1 { margin: 0 0 8px; font-size: 24px; }
.auth-card p { color: var(--muted, #667085); line-height: 1.8; }
.auth-card .field { display: grid; gap: 7px; margin: 14px 0; }
.auth-card input, .auth-card select { width: 100%; padding: 12px; border: 1px solid var(--border, #ddd); border-radius: 10px; background: transparent; color: inherit; }
.auth-card button { width: 100%; margin-top: 12px; }
.auth-error { color: #dc2626; min-height: 24px; font-size: 13px; }
.auth-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 22px; }
.auth-logo { font-weight: 800; letter-spacing: 2px; color: var(--accent, #16a34a); }
</style>
