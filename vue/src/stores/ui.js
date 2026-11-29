import { reactive } from "vue";

// Which modal is open, and a version counter: saving anything bumps it so visible pages reload their data.
export const ui = reactive({
  transaction: false,
  weigh: false,
  processing: false,
  entity: null, // "party" | "material" | "warehouse" | "vehicle" | "finance" | null
  version: 0,
});

export const refresh = () => {
  ui.version++;
};

// Actions named in the page headings and on the dashboard.
const ACTIONS = {
  "new-transaction": () => (ui.transaction = true),
  add: () => (ui.transaction = true),
  weigh: () => (ui.weigh = true),
  "add-processing": () => (ui.processing = true),
  "add-party": () => (ui.entity = "party"),
  "add-material": () => (ui.entity = "material"),
  "add-warehouse": () => (ui.entity = "warehouse"),
  "add-vehicle": () => (ui.entity = "vehicle"),
  "add-transaction": () => (ui.entity = "finance"),
};

export function runAction(name) {
  ACTIONS[name]?.();
}

export function closeAll() {
  ui.transaction = false;
  ui.weigh = false;
  ui.processing = false;
  ui.entity = null;
}
