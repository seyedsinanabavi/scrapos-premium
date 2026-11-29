<script setup>
import { computed, reactive, ref, onMounted } from "vue";
import { api, unwrap } from "../lib/api.js";
import { toast } from "../lib/toast.js";
import PageHeading from "../components/PageHeading.vue";

const form = reactive({ name: "", currency: "IRT", default_weight_unit: "kg", language: "fa" });
const role = ref("");
const categories = ref([]);
const categoryForm = reactive({ code: "", name: "" });
const showCategoryForm = ref(false);
const saving = ref(false);
const savingCategory = ref(false);

// Only owners and admins can change settings or add material groups.
const canEdit = computed(() => ["owner", "admin"].includes(role.value));

async function loadBusiness() {
  try {
    const business = await api("/business").then(unwrap);
    Object.assign(form, {
      name: business.name,
      currency: business.currency,
      default_weight_unit: business.default_weight_unit,
      language: business.language,
    });
    role.value = business.role;
  } catch (err) {
    toast(err.message);
  }
}

async function loadCategories() {
  try {
    categories.value = await api("/material-categories").then(unwrap);
  } catch (err) {
    toast(err.message);
  }
}

async function save() {
  saving.value = true;
  try {
    await api("/business", {
      method: "PATCH",
      body: { name: form.name.trim(), currency: form.currency, default_weight_unit: form.default_weight_unit, language: form.language },
      idempotent: true,
    });
    toast("تنظیمات ذخیره شد.");
  } catch (err) {
    toast(err.message);
  } finally {
    saving.value = false;
  }
}

async function addCategory() {
  savingCategory.value = true;
  try {
    await api("/material-categories", {
      method: "POST",
      body: { code: categoryForm.code.trim(), name: categoryForm.name.trim() },
      idempotent: true,
    });
    categoryForm.code = "";
    categoryForm.name = "";
    showCategoryForm.value = false;
    toast("گروه ثبت شد.");
    await loadCategories();
  } catch (err) {
    toast(err.message);
  } finally {
    savingCategory.value = false;
  }
}

onMounted(() => {
  loadBusiness();
  loadCategories();
});
</script>

<template>
  <PageHeading page="settings" :show-add="false" title="تنظیمات سیستم" sub="شخصی‌سازی محیط کار، واحدها و تنظیمات مجموعه." />

  <div class="settings-grid">
    <article class="panel settings-panel">
      <div class="panel-heading"><div><h2>تنظیمات عمومی</h2><p>مشخصات پایه فضای کاری خود را مدیریت کنید.</p></div></div>
      <form class="settings-form" @submit.prevent="save">
        <label class="field"><span>نام مجموعه</span><input v-model="form.name" :disabled="!canEdit"></label>
        <label class="field"><span>واحد پول</span>
          <select v-model="form.currency" :disabled="!canEdit">
            <option value="IRT">تومان (IRT)</option><option value="IRR">ریال (IRR)</option><option value="USD">دلار (USD)</option>
          </select>
        </label>
        <label class="field"><span>واحد وزن پیش‌فرض</span>
          <select v-model="form.default_weight_unit" :disabled="!canEdit">
            <option value="kg">کیلوگرم</option><option value="ton">تن</option>
          </select>
        </label>
        <label class="field"><span>زبان سیستم</span>
          <select v-model="form.language" :disabled="!canEdit">
            <option value="fa">فارسی</option><option value="en">English</option>
          </select>
        </label>
        <button class="btn btn-primary" type="submit" :disabled="!canEdit || saving" :title="canEdit ? '' : 'فقط مالک و مدیر می‌توانند تنظیمات را تغییر دهند.'">ذخیره تغییرات</button>
      </form>
    </article>

    <article class="panel settings-panel">
      <div class="panel-heading">
        <div><h2>دسته‌بندی مواد</h2><p>گروه‌های اصلی قابل استفاده در مجموعه.</p></div>
        <button class="btn btn-outline btn-sm" type="button" :disabled="!canEdit" @click="showCategoryForm = !showCategoryForm">＋ افزودن گروه</button>
      </div>
      <form v-if="showCategoryForm" class="settings-form" @submit.prevent="addCategory">
        <label class="field"><span>کد گروه</span><input v-model="categoryForm.code" required maxlength="50" dir="ltr"></label>
        <label class="field"><span>نام گروه</span><input v-model="categoryForm.name" required maxlength="150"></label>
        <button class="btn btn-primary" type="submit" :disabled="savingCategory">ثبت گروه</button>
      </form>
      <div class="category-chips">
        <span v-for="c in categories" :key="c.id">{{ c.name }} <b>{{ c.code }}</b></span>
        <span v-if="!categories.length">هنوز گروهی ثبت نشده است.</span>
      </div>
    </article>
  </div>
</template>
