/**
 * FoodieExpress Global Menu Catalog Controller
 * Features:
 * - 1,008 World Food Items search across all cuisines and continents
 * - Multi-dimensional filtering: Region, Category, Dietary (Veg/Non-Veg/Vegan), Restaurant, Country
 * - Responsive food cards with authentic photos, origin flags, spice indicators & instant cart sync
 * - Dynamic full-range pagination with ellipsis jumps
 */

const { foodItems, restaurants, categories, worldRegions, worldCountries } = window.foodData;
const search       = document.querySelector("#menuSearch");
const regionFilter = document.querySelector("#menuRegion");
const catFilter    = document.querySelector("#menuCategory");
const dietFilter   = document.querySelector("#menuDiet");
const restFilter   = document.querySelector("#menuRestaurant");
const countryBar   = document.querySelector("#menuCountryFilter");

let page = 1;
const pageSize = 32;
let selectedCountry = "All";

/* ── Populate filters ─────────────────────────────────────── */
if (catFilter) {
  categories.forEach(item =>
    catFilter.insertAdjacentHTML("beforeend", `<option value="${item.name}">${item.emoji} ${item.name}</option>`)
  );
}

if (restFilter) {
  restaurants.forEach(item =>
    restFilter.insertAdjacentHTML("beforeend", `<option value="${item.name}">${item.origin ? item.origin.split(" ")[0] : "🏪"} ${item.name}</option>`)
  );
}

/* ── Country Flag Quick Pills ────────────────────────────── */
if (countryBar) {
  countryBar.querySelectorAll(".country-pill").forEach(btn => {
    btn.onclick = () => {
      countryBar.querySelectorAll(".country-pill").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      selectedCountry = btn.dataset.country;
      page = 1;
      renderMenu(true);
    };
  });
}

/* ── Skeleton loader ──────────────────────────────────────── */
function showMenuSkeletons(n = 8) {
  document.querySelector("#foodGrid").innerHTML = Array.from({length: n}, () => `
    <article class="food-card">
      <div class="food-card-art skeleton-art"></div>
      <div class="food-card-info">
        <div class="skeleton-line w70"></div>
        <div class="skeleton-line w90" style="margin-top:5px"></div>
        <div class="food-card-footer" style="margin-top:14px">
          <div class="skeleton-line w30" style="margin:0"></div>
          <div class="skeleton-circle"></div>
        </div>
      </div>
    </article>`).join("");
}

/* ── Stagger animation ────────────────────────────────────── */
function animateMenuCards() {
  document.querySelectorAll(".food-card:not(.skeleton-card)").forEach((card, i) => {
    card.style.opacity = "0";
    card.style.transform = "translateY(18px)";
    card.style.transition = "none";
    requestAnimationFrame(() => {
      setTimeout(() => {
        card.style.transition = `opacity .34s ease ${i * 30}ms, transform .34s cubic-bezier(.22,.61,.36,1) ${i * 30}ms`;
        card.style.opacity = "1";
        card.style.transform = "translateY(0)";
      }, 10);
    });
  });
}

/* ── Toast (self-contained) ───────────────────────────────── */
function menuToast(msg) {
  let t = document.querySelector("#menuToast");
  if (!t) {
    t = document.createElement("div");
    t.id = "menuToast";
    t.style.cssText = "position:fixed;bottom:28px;left:50%;transform:translate(-50%,20px);background:#1e2335;color:#fff;padding:11px 20px;border-radius:9px;font:500 12.5px 'DM Sans',sans-serif;opacity:0;transition:opacity .28s,transform .28s;z-index:99;white-space:nowrap;box-shadow:0 10px 30px rgba(0,0,0,.22)";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.style.opacity = "1";
  t.style.transform = "translate(-50%,0)";
  clearTimeout(t._t);
  t._t = setTimeout(() => { t.style.opacity = "0"; t.style.transform = "translate(-50%,20px)"; }, 2400);
}

/* ── Render ───────────────────────────────────────────────── */
function renderMenu(instant = false) {
  if (!instant) {
    showMenuSkeletons();
    setTimeout(_doMenuRender, 240);
  } else {
    _doMenuRender();
  }
}

function _doMenuRender() {
  const query = search ? search.value.toLowerCase().trim() : "";
  const selectedRegion = regionFilter ? regionFilter.value : "All";
  const selectedCat = catFilter ? catFilter.value : "All";
  const selectedDiet = dietFilter ? dietFilter.value : "All";
  const selectedRest = restFilter ? restFilter.value : "All";

  const filtered = foodItems.filter(item => {
    const matchQuery = !query || `${item.name} ${item.description || ""} ${item.restaurant} ${item.category} ${item.country || ""} ${item.origin || ""}`.toLowerCase().includes(query);
    const matchRegion = (selectedRegion === "All" || item.region === selectedRegion);
    const matchCat = (selectedCat === "All" || item.category === selectedCat || (selectedCat === "Pizza" && item.category.includes("Pizza")));
    const matchRest = (selectedRest === "All" || item.restaurant === selectedRest);
    const matchCountry = (selectedCountry === "All" || item.country === selectedCountry || (item.origin && item.origin.includes(selectedCountry)));

    let matchDiet = true;
    if (selectedDiet === "veg") matchDiet = item.vegetarian;
    else if (selectedDiet === "nonveg") matchDiet = !item.vegetarian;
    else if (selectedDiet === "vegan") matchDiet = Boolean(item.vegan);

    return matchQuery && matchRegion && matchCat && matchRest && matchCountry && matchDiet;
  });

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  page = Math.min(page, pages);
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);

  const countEl = document.querySelector("#menuCount");
  if (countEl) {
    countEl.textContent = `Showing ${filtered.length
      ? `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, filtered.length)}`
      : "0"} of ${filtered.length.toLocaleString("en-IN")} authentic world items`;
  }

  const grid = document.querySelector("#foodGrid");

  if (!visible.length) {
    grid.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:70px 20px;color:#9a9fa8">
        <div style="font-size:56px;margin-bottom:14px">🌍🔍</div>
        <strong style="font-size:16px;display:block;color:#3e4558;margin-bottom:8px">No culinary matches found</strong>
        <p style="font-size:13px">Try another search term or reset your country, region, or diet filters.</p>
        <button id="resetMenuFilters" style="margin-top:16px;padding:8px 18px;background:linear-gradient(135deg,#ff6845,#ff9f6e);color:white;border-radius:8px;font-weight:600;cursor:pointer">Reset All Filters</button>
      </div>`;
    const resetBtn = document.querySelector("#resetMenuFilters");
    if (resetBtn) {
      resetBtn.onclick = () => {
        if (search) search.value = "";
        if (regionFilter) regionFilter.value = "All";
        if (catFilter) catFilter.value = "All";
        if (dietFilter) dietFilter.value = "All";
        if (restFilter) restFilter.value = "All";
        selectedCountry = "All";
        if (countryBar) {
          countryBar.querySelectorAll(".country-pill").forEach(b => b.classList.remove("active"));
          countryBar.querySelector('[data-country="All"]')?.classList.add("active");
        }
        page = 1;
        renderMenu(true);
      };
    }
    return;
  }

  grid.innerHTML = visible.map(item => `
    <article class="food-card" data-item="${item.id}">
      <div class="food-card-art">
        <img src="${item.imageUrl}" alt="${item.name}" loading="lazy" onerror="this.src='https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=500&h=350&q=80'">
        <span class="card-origin-pill">${item.origin || "🌍 Global"}</span>
      </div>
      <div class="food-card-info">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
          <span style="font-size:11px;color:#ff6845;font-weight:700">${item.emoji} ${item.category}</span>
          <span style="font-size:11px;color:#8c929e">★ ${item.rating}</span>
        </div>
        <h3 title="${item.name}">${item.name}</h3>
        <p title="${item.description}">${item.description}</p>
        <div class="food-card-footer">
          <div>
            <strong>₹${item.price}</strong><br>
            <span class="veg" style="color:${item.vegetarian ? (item.vegan ? "#228b22" : "#309c6c") : "#d04040"}">
              ${item.vegan ? "🌿 Vegan" : item.vegetarian ? "● Veg" : "● Non-veg"} ${item.spiceLevel > 0 ? ("🌶️".repeat(item.spiceLevel)) : ""}
            </span>
          </div>
          <button class="add-btn" data-item="${item.id}" aria-label="Add ${item.name}">+</button>
        </div>
      </div>
    </article>`).join("");

  // Add-to-cart feedback with pulse animation & foodieApi integration
  document.querySelectorAll(".add-btn[data-item]").forEach(btn => {
    btn.onclick = function() {
      const itemId = Number(this.dataset.item);
      const item = foodItems.find(f => f.id === itemId);
      if (item && window.foodieApi) {
        foodieApi.addToCart({
          id: item.id,
          name: item.name,
          price: item.price,
          category: item.category,
          emoji: item.emoji || "🍽️",
          restaurant: item.restaurant,
          restaurantId: item.restaurantId
        });
        updateMenuCartCount();
      }
      this.textContent = "✓";
      this.style.background = "linear-gradient(135deg,#3fa278,#2e8b60)";
      this.style.transform = "scale(1.2)";
      setTimeout(() => {
        this.textContent = "+";
        this.style.background = "";
        this.style.transform = "";
      }, 900);
      menuToast(`🛒 ${item ? item.name : "Item"} added to cart`);
    };
  });

  // Dynamic Full-Range Smart Pagination
  renderPagination(pages);
  animateMenuCards();
}

/* ── Smart Full-Range Pagination ──────────────────────────── */
function renderPagination(totalPages) {
  const pager = document.querySelector("#menuPager");
  if (!pager) return;

  if (totalPages <= 1) {
    pager.innerHTML = "";
    return;
  }

  let html = "";
  if (page > 1) {
    html += `<button data-page="${page - 1}">← Prev</button>`;
  }

  // Calculate pages to show
  const delta = 2;
  const range = [];
  const rangeWithDots = [];
  let l;

  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= page - delta && i <= page + delta)) {
      range.push(i);
    }
  }

  for (let i of range) {
    if (l) {
      if (i - l === 2) {
        rangeWithDots.push(l + 1);
      } else if (i - l !== 1) {
        rangeWithDots.push("...");
      }
    }
    rangeWithDots.push(i);
    l = i;
  }

  rangeWithDots.forEach(p => {
    if (p === "...") {
      html += `<span class="pager-ellipsis">…</span>`;
    } else {
      html += `<button class="${page === p ? "active" : ""}" data-page="${p}">${p}</button>`;
    }
  });

  if (page < totalPages) {
    html += `<button data-page="${page + 1}">Next →</button>`;
  }

  pager.innerHTML = html;

  pager.querySelectorAll("[data-page]").forEach(btn => {
    btn.onclick = () => {
      page = Number(btn.dataset.page);
      renderMenu(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
  });
}

/* ── Events ───────────────────────────────────────────────── */
[search, regionFilter, catFilter, dietFilter, restFilter].forEach(control => {
  if (control) {
    control.addEventListener("input", () => {
      page = 1;
      renderMenu(control === search);
    });
  }
});

/* ── Dark mode sync from localStorage ────────────────────── */
if (localStorage.getItem("darkMode") === "true") document.documentElement.classList.add("dark");

function updateMenuCartCount() {
  if (window.foodieApi) {
    const cart = foodieApi.getCart();
    const count = cart.reduce((s, i) => s + i.qty, 0);
    const countEl = document.querySelector("#menuCartCount");
    if (countEl) countEl.textContent = count;
  }
}
window.addEventListener("foodie-cart-updated", updateMenuCartCount);
updateMenuCartCount();

renderMenu();
