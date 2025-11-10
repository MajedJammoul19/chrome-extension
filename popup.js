// ===========================================
// popup.js - Shopping List Chrome Extension
// ===========================================
//
// 🛍️ Purpose:
// This script runs inside your popup.html and controls
// how the Shopping List behaves. It:
//   - Shows the current tab's title as a preview.
//   - Lets you pick a category and save the link.
//   - Displays saved links grouped by category.
//   - Keeps everything saved permanently using chrome.storage.local.
//
// ===========================================

// ---- 1. Grab all important HTML elements ----
const saveBtn = document.getElementById("save-btn");
const categorySelect = document.getElementById("category-select");
const listContainer = document.getElementById("list");
const msgEl = document.getElementById("msg");
const clearBtn = document.getElementById("clear-btn");
const preview = document.getElementById("preview");

// The name of our storage "box" in Chrome's memory
const STORAGE_KEY = "shopping_items";

// ===========================================
// 2. Helper: show a quick message to the user
// ===========================================
function showMessage(text, time = 2000) {
  msgEl.textContent = text;
  setTimeout(() => (msgEl.textContent = ""), time);
}

// ===========================================
// 3. Helper: get the current tab info (title + URL)
// ===========================================
function getActiveTabInfo(callback) {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs || !tabs[0]) {
      callback(null);
      return;
    }
    const tab = tabs[0];
    callback({
      url: tab.url || "",
      title: tab.title || tab.url || "Untitled Page",
    });
  });
}

// ===========================================
// 4. Helper: shorten long titles for display
// ===========================================
function truncateText(text, maxLength = 50) {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + "...";
}

// ===========================================
// 5. Save an item into Chrome storage
// ===========================================
function saveItem(item, cb) {
  chrome.storage.local.get([STORAGE_KEY], (data) => {
    const list = data[STORAGE_KEY] || [];
    list.unshift(item); // Add newest to top
    chrome.storage.local.set({ [STORAGE_KEY]: list }, () => {
      if (cb) cb();
    });
  });
}

// ===========================================
// 6. Delete a single item by index
// ===========================================
function deleteItem(index) {
  chrome.storage.local.get([STORAGE_KEY], (data) => {
    const list = data[STORAGE_KEY] || [];
    list.splice(index, 1);
    chrome.storage.local.set({ [STORAGE_KEY]: list }, renderList);
  });
}

// ===========================================
// 7. Clear ALL items
// ===========================================
function clearAll() {
  chrome.storage.local.remove([STORAGE_KEY], renderList);
}

// ===========================================
// 8. Render the shopping list grouped by category
// ===========================================
function renderList() {
  chrome.storage.local.get([STORAGE_KEY], (data) => {
    const list = data[STORAGE_KEY] || [];
    listContainer.innerHTML = "";

    if (list.length === 0) {
      listContainer.innerHTML = "<div class='msg'>No items saved yet.</div>";
      return;
    }

    // Group items by their category
    const grouped = {};
    list.forEach((item, index) => {
      if (!grouped[item.category]) grouped[item.category] = [];
      grouped[item.category].push({ ...item, index });
    });

    // For each category, make a separate section
    for (const category in grouped) {
      const groupEl = document.createElement("div");
      groupEl.className = "category-group";

      const titleEl = document.createElement("div");
      titleEl.className = "category-title";
      titleEl.textContent = category;

      groupEl.appendChild(titleEl);

      grouped[category].forEach((itemData) => {
        const itemEl = document.createElement("div");
        itemEl.className = "item";

        const link = document.createElement("a");
        link.href = itemData.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = truncateText(itemData.title, 50);

        const delBtn = document.createElement("button");
        delBtn.className = "del-btn";
        delBtn.textContent = "✕";
        delBtn.title = "Remove item";
        delBtn.addEventListener("click", () => deleteItem(itemData.index));

        itemEl.appendChild(link);
        itemEl.appendChild(delBtn);
        groupEl.appendChild(itemEl);
      });

      listContainer.appendChild(groupEl);
    }
  });
}

// ===========================================
// 9. Show preview of current tab
// ===========================================
function showPreview() {
  getActiveTabInfo((tabInfo) => {
    if (!tabInfo || !tabInfo.title) {
      preview.textContent = "Could not load current tab info.";
      return;
    }
    const shortTitle = truncateText(tabInfo.title, 50);
    preview.textContent = `Preview: ${shortTitle}`;
  });
}

// ===========================================
// 10. Save button: add the current page to list
// ===========================================
saveBtn.addEventListener("click", () => {
  const category = categorySelect.value;

  getActiveTabInfo((tabInfo) => {
    if (!tabInfo || !tabInfo.url) {
      showMessage("Unable to get current tab URL.");
      return;
    }

    const item = {
      title: truncateText(tabInfo.title, 50),
      url: tabInfo.url,
      category,
      addedAt: Date.now(),
    };

    saveItem(item, () => {
      showMessage("Item saved!");
      renderList();
    });
  });
});

// ===========================================
// 11. Clear all button
// ===========================================
clearBtn.addEventListener("click", () => {
  if (!confirm("Clear all saved items?")) return;
  clearAll();
});

// ===========================================
// 12. Startup: show preview + existing items
// ===========================================
document.addEventListener("DOMContentLoaded", () => {
  showPreview();
  renderList();
});
