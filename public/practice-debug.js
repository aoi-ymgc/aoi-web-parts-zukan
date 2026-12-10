(() => {
  "use strict";
  const trace = document.getElementById("trace-add");
  const traceCount = document.getElementById("trace-count");
  const duplicate = document.getElementById("duplicate-add");
  const duplicateCount = document.getElementById("duplicate-count");
  const stable = document.getElementById("stable-add");
  const stableCount = document.getElementById("stable-count");
  const attributeToggle = document.getElementById("attribute-toggle");
  const attributePanel = document.getElementById("attribute-panel");
  if (!attributeToggle || !attributePanel) return;
  if (!trace || !traceCount || !duplicate || !duplicateCount || !stable || !stableCount) return;
  if (trace.dataset.bound === "true") return;
  trace.dataset.bound = "true";

  function showQuantity(next) {
    traceCount.textContent = String(next);
  }
  function onQuantityClick() {
    const next = Number(traceCount.textContent) + 1;
    showQuantity(next);
  }
  function increaseDuplicate() {
    duplicateCount.textContent = String(Number(duplicateCount.textContent) + 1);
  }
  function increaseStable() {
    stableCount.textContent = String(Number(stableCount.textContent) + 1);
  }
  function mountDuplicate() {
    duplicate.addEventListener("click", () => increaseDuplicate());
  }
  function mountStable() {
    stable.addEventListener("click", increaseStable);
  }

  function applyPanelVisibility(shouldShow) {
    attributePanel.hidden = !shouldShow;
  }
  function toggleAttributePanel() {
    const shouldShow = attributePanel.hidden;
    applyPanelVisibility(shouldShow);
    attributeToggle.setAttribute("aria-expanded", String(shouldShow));
  }

  attributeToggle.addEventListener("click", toggleAttributePanel);
  trace.addEventListener("click", onQuantityClick);
  mountDuplicate();
  mountDuplicate();
  mountStable();
  mountStable();
  for (const button of [trace, duplicate, stable, attributeToggle]) button.disabled = false;
})();
