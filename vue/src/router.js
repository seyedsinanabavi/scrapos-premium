import { createRouter, createWebHashHistory } from "vue-router";
import { pages } from "./data/pages.js";
import DashboardPage from "./pages/DashboardPage.vue";
import TablePage from "./pages/TablePage.vue";
import ReportsPage from "./pages/ReportsPage.vue";
import SettingsPage from "./pages/SettingsPage.vue";

// One route per page key in data/pages.js. Dashboard, reports and settings have their own screens.
const KIND_PAGE = { dashboard: DashboardPage, reports: ReportsPage, settings: SettingsPage };

const routes = Object.keys(pages).map((key) => ({
  path: `/${key}`,
  name: key,
  component: KIND_PAGE[pages[key].kind] || TablePage,
  props: { page: key },
}));

routes.push({ path: "/", redirect: "/dashboard" }, { path: "/:pathMatch(.*)*", redirect: "/dashboard" });

export const router = createRouter({ history: createWebHashHistory(), routes });
