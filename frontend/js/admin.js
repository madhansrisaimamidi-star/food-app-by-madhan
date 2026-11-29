/**
 * FoodieExpress Administrator Dashboard Controller
 * Connects directly to backend /api/admin endpoints (with offline fallback).
 * Provides:
 * 1. Role-based security validation (only ADMIN can access).
 * 2. All Users Database view (Admin can only see all users).
 * 3. Master Orders Live Feed (orders placed by any user are stored and monitored).
 * 4. Real-time Order Status lifecycle controls.
 */
(() => {
  let cachedOrders = [];
  let cachedUsers = [];
  let activeTab = "orders";
  let activeCustomerFilter = null;

  const $ = s => document.querySelector(s);

  /* ── Dark Mode ────────────────────────────────────────────── */
  let darkMode = localStorage.getItem("darkMode") === "true";
  function applyDarkMode(on) {
    document.documentElement.classList.toggle("dark", on);
    localStorage.setItem("darkMode", on);
    darkMode = on;
    const btn = $("#themeToggleBtn");
    if (btn) btn.textContent = on ? "☀️" : "🌙";
  }
  applyDarkMode(darkMode);

  const themeToggle = $("#themeToggleBtn");
  if (themeToggle) {
    themeToggle.onclick = () => applyDarkMode(!darkMode);
  }

  /* ── Toast Notifications ─────────────────────────────────── */
  function showToast(msg, duration = 3000) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("visible");
    setTimeout(() => t.classList.remove("visible"), duration);
  }

  /* ── Backend Status Monitor ───────────────────────────────── */
  function updateBackendStatus(detail) {
    const pill = $("#apiStatusPill");
    const txt = $("#apiStatusText");
    if (!pill || !txt) return;

    if (detail && (detail.isSupabase || detail.isFirebase)) {
      pill.classList.remove("offline");
      pill.classList.add("online");
      txt.textContent = "⚡ Supabase Realtime (Connected)";
    } else if (detail && (detail.online || detail === true)) {
      pill.classList.remove("offline");
      pill.classList.add("online");
      txt.textContent = "REST API Online (8080)";
    } else {
      pill.classList.remove("online");
      pill.classList.add("offline");
      txt.textContent = "Offline Demo Mode";
    }
  }

  window.addEventListener("foodie-backend-status", e => updateBackendStatus(e.detail));
  window.addEventListener("foodie-admin-users-updated", () => {
    loadUsers();
    loadStats();
  });

  /* ── Security & Role Guard ───────────────────────────────── */
  function checkAdminAccess() {
    const currentUser = foodieApi.getCurrentUser();
    const isAdmin = currentUser && (currentUser.role === "ADMIN" || currentUser.isAdmin);

    const denied = $("#accessDeniedPanel");
    const content = $("#adminContentArea");
    const adminName = $("#adminName");
    const adminAvatar = $("#adminAvatar");
    const adminRoleBadge = $("#adminRoleBadge");

    if (currentUser) {
      if (adminName) adminName.textContent = currentUser.name;
      if (adminAvatar) {
        adminAvatar.textContent = currentUser.name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase() || "AD";
      }
      if (adminRoleBadge) {
        adminRoleBadge.className = `role-badge ${isAdmin ? "role-admin" : "role-customer"}`;
        adminRoleBadge.innerHTML = isAdmin ? "🛡️ ADMIN" : "👤 CUSTOMER";
      }
    }

    if (!isAdmin) {
      if (denied) denied.style.display = "block";
      if (content) content.style.display = "none";
      const deniedName = $("#deniedUserName");
      if (deniedName && currentUser) deniedName.textContent = currentUser.name;
      return false;
    } else {
      if (denied) denied.style.display = "none";
      if (content) content.style.display = "block";
      return true;
    }
  }

  /* ── Tab Switching ────────────────────────────────────────── */
  document.querySelectorAll("[data-tab]").forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll("[data-tab]").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      activeTab = btn.dataset.tab;

      $("#tabOrdersPanel").style.display = activeTab === "orders" ? "block" : "none";
      $("#tabUsersPanel").style.display = activeTab === "users" ? "block" : "none";
      if ($("#tabFoodsPanel")) {
        $("#tabFoodsPanel").style.display = activeTab === "foods" ? "block" : "none";
      }
      if (activeTab === "foods") {
        loadFoods();
      }
    };
  });

  /* ── Load KPI Stats ───────────────────────────────────────── */
  async function loadStats() {
    try {
      const stats = await foodieApi.adminGetStats();
      $("#statTotalUsers").textContent = stats.totalUsers || 0;
      $("#statTotalOrders").textContent = stats.totalOrders || 0;
      $("#statTotalRevenue").textContent = `₹${Number(stats.totalRevenue || 0).toLocaleString("en-IN")}`;
      $("#statActiveOrders").textContent = stats.activeOrders || 0;
    } catch (e) {
      console.warn("Could not load admin stats", e);
    }
  }

  /* ── Load & Render Orders ─────────────────────────────────── */
  async function loadOrders() {
    try {
      const orders = await foodieApi.adminGetOrders();
      cachedOrders = orders;
      $("#badgeOrdersCount").textContent = orders.length;
      renderOrdersTable();
    } catch (e) {
      console.error(e);
      $("#ordersTableBody").innerHTML = `
        <tr><td colspan="7" style="text-align:center;padding:30px;color:#ef4444">
          Error loading database orders: ${e.message}
        </td></tr>`;
    }
  }

  function renderOrdersTable() {
    const tbody = $("#ordersTableBody");
    if (!tbody) return;

    const searchTerm = ($("#orderSearchInput")?.value || "").toLowerCase().trim();
    const statusFilter = $("#orderStatusFilter")?.value || "ALL";

    let filtered = cachedOrders.filter(o => {
      const matchSearch =
        !searchTerm ||
        (o.id && o.id.toLowerCase().includes(searchTerm)) ||
        (o.userName && o.userName.toLowerCase().includes(searchTerm)) ||
        (o.userEmail && o.userEmail.toLowerCase().includes(searchTerm)) ||
        (o.items && o.items.toLowerCase().includes(searchTerm)) ||
        (o.deliveryAddress && o.deliveryAddress.toLowerCase().includes(searchTerm));

      const matchStatus = statusFilter === "ALL" || o.status === statusFilter;
      const matchCustomer = !activeCustomerFilter || o.userId === activeCustomerFilter || (o.userEmail && o.userEmail.toLowerCase() === activeCustomerFilter.toLowerCase());

      return matchSearch && matchStatus && matchCustomer;
    });

    if (!filtered.length) {
      tbody.innerHTML = `
        <tr><td colspan="7" style="text-align:center;padding:40px;color:var(--muted)">
          <div style="font-size:32px;margin-bottom:8px">📦</div>
          <strong>No orders match your filter criteria.</strong>
          ${activeCustomerFilter ? `<br><button id="clearCustomerFilterBtn" class="link-button" style="color:var(--orange);font-size:12px;margin-top:6px;font-weight:700">Clear customer filter</button>` : ''}
        </td></tr>`;
      
      const clearBtn = $("#clearCustomerFilterBtn");
      if (clearBtn) {
        clearBtn.onclick = () => {
          activeCustomerFilter = null;
          renderOrdersTable();
        };
      }
      return;
    }

    tbody.innerHTML = filtered.map(order => {
      const isDelivered = order.status === "Delivered";
      const isCancelled = order.status === "Cancelled";
      const statusClass =
        isDelivered ? "status-delivered" :
        isCancelled ? "status-cancelled" :
        "status-placed";

      return `
        <tr data-order-row-id="${order.id}">
          <td>
            <strong style="color:var(--ink);font-size:14px">${order.id}</strong>
            <small style="display:block;color:var(--muted);font-size:11.5px;margin-top:2px">${order.date || 'Recently'}</small>
          </td>
          <td>
            <div style="display:flex;align-items:center;gap:8px">
              <div class="avatar" style="width:28px;height:28px;font-size:11px">${(order.userName || "U").slice(0, 2).toUpperCase()}</div>
              <div>
                <strong style="font-size:13px">${order.userName || 'Customer'}</strong>
                <small style="display:block;color:var(--muted);font-size:11.5px">${order.userEmail || 'User ID: ' + (order.userId || 'N/A')}</small>
              </div>
            </div>
          </td>
          <td style="max-width:240px">
            <span style="font-weight:600;font-size:13px">${order.items || 'Food items'}</span>
          </td>
          <td style="max-width:200px">
            <small style="color:var(--ink);font-size:12px;line-height:1.3;display:block">${order.deliveryAddress || 'Koramangala, Bengaluru'}</small>
          </td>
          <td>
            <strong style="font-size:14.5px;color:var(--ink)">${order.total || '₹' + order.totalAmount}</strong>
          </td>
          <td>
            <span class="status-pill ${statusClass}">
              ${order.status}
            </span>
            ${isDelivered ? `
              <small style="display:block;color:#10b981;font-size:10.5px;font-weight:700;margin-top:3px">
                ⚡ Delivered On Time
              </small>
            ` : ''}
          </td>
          <td>
            <div style="display:flex;align-items:center;gap:6px">
              <select class="status-select" data-update-order-id="${order.id}">
                <option value="Placed" ${order.status === "Placed" ? "selected" : ""}>Placed</option>
                <option value="Confirmed" ${order.status === "Confirmed" ? "selected" : ""}>Confirmed</option>
                <option value="Preparing" ${order.status === "Preparing" ? "selected" : ""}>Preparing</option>
                <option value="Out for delivery" ${order.status === "Out for delivery" ? "selected" : ""}>Out for delivery</option>
                <option value="Delivered" ${order.status === "Delivered" ? "selected" : ""}>Delivered</option>
                <option value="Cancelled" ${order.status === "Cancelled" ? "selected" : ""}>Cancelled</option>
              </select>
              ${(!isDelivered && !isCancelled) ? `
                <button class="primary-button" data-admin-deliver-id="${order.id}" style="padding:4px 8px;font-size:11px;height:28px;background:linear-gradient(135deg,#10b981,#059669);white-space:nowrap" title="Auto-deliver food now and update database">
                  ⚡ Deliver Now
                </button>
              ` : ''}
              <button class="icon-button" data-delete-order-id="${order.id}" style="padding:2px 6px;height:28px;color:#ef4444;font-size:12px;border:1px solid #fee2e2;border-radius:6px;background:#fef2f2;cursor:pointer" title="Delete order from database">
                🗑️
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");

    // Attach status update event handlers
    document.querySelectorAll("[data-update-order-id]").forEach(select => {
      select.onchange = async () => {
        const orderId = select.dataset.updateOrderId;
        const newStatus = select.value;
        select.disabled = true;

        try {
          await foodieApi.adminUpdateOrderStatus(orderId, newStatus);
          showToast(`✅ Order ${orderId} updated to "${newStatus}" in database`);
          loadStats();
          loadOrders();
        } catch (err) {
          showToast(`Update failed: ${err.message}`);
          select.disabled = false;
        }
      };
    });

    // Attach Instant Deliver Now button handlers
    document.querySelectorAll("[data-admin-deliver-id]").forEach(btn => {
      btn.onclick = async () => {
        const orderId = btn.dataset.adminDeliverId;
        btn.disabled = true;
        btn.textContent = "⚡…";
        try {
          const res = foodieApi.fastForwardDelivery(orderId);
          showToast(`🎉 Order ${orderId} marked as DELIVERED in database!`);
          loadStats();
          loadOrders();
        } catch (err) {
          showToast(`Error: ${err.message}`);
          btn.disabled = false;
        }
      };
    });

    // Attach Delete Order button handlers
    document.querySelectorAll("[data-delete-order-id]").forEach(btn => {
      btn.onclick = async () => {
        const orderId = btn.dataset.deleteOrderId;
        if (!confirm(`Are you sure you want to permanently delete order ${orderId}?`)) return;
        btn.disabled = true;
        try {
          await foodieApi.adminDeleteOrder(orderId);
          showToast(`🗑️ Order ${orderId} deleted from database`);
          loadOrders();
          loadStats();
        } catch (err) {
          showToast(`Delete failed: ${err.message}`);
          btn.disabled = false;
        }
      };
    });
  }

  /* ── Load & Render Users (Admin Can Only See All Users) ────── */
  async function loadUsers() {
    try {
      const users = await foodieApi.adminGetUsers();
      cachedUsers = users;
      $("#badgeUsersCount").textContent = users.length;
      renderUsersTable();
    } catch (e) {
      console.error(e);
      $("#usersTableBody").innerHTML = `
        <tr><td colspan="8" style="text-align:center;padding:30px;color:#ef4444">
          Error loading user records: ${e.message}
        </td></tr>`;
    }
  }

  function renderUsersTable() {
    const tbody = $("#usersTableBody");
    if (!tbody) return;

    const searchTerm = ($("#userSearchInput")?.value || "").toLowerCase().trim();
    const roleFilter = $("#userRoleFilter")?.value || "ALL";

    let filtered = cachedUsers.filter(u => {
      const matchSearch =
        !searchTerm ||
        (u.name && u.name.toLowerCase().includes(searchTerm)) ||
        (u.email && u.email.toLowerCase().includes(searchTerm)) ||
        (String(u.id).includes(searchTerm));

      const matchRole = roleFilter === "ALL" || u.role === roleFilter;
      return matchSearch && matchRole;
    });

    if (!filtered.length) {
      tbody.innerHTML = `
        <tr><td colspan="8" style="text-align:center;padding:40px;color:var(--muted)">
          <div style="font-size:32px;margin-bottom:8px">👥</div>
          <strong>No users found matching your search.</strong>
        </td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(user => {
      const isAdmin = user.role === "ADMIN";
      const initials = (user.name || "U").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();

      return `
        <tr>
          <td><span style="font-family:monospace;font-size:12px;background:var(--line);padding:3px 6px;border-radius:4px">#${user.id}</span></td>
          <td>
            <div style="display:flex;align-items:center;gap:10px">
              <div class="avatar" style="width:32px;height:32px;font-size:12px;${isAdmin ? 'background:linear-gradient(135deg,#7c3aed,#a855f7);color:#fff' : ''}">
                ${initials}
              </div>
              <strong style="font-size:13.5px">${user.name}</strong>
            </div>
          </td>
          <td><span style="color:var(--muted)">${user.email}</span></td>
          <td>
            <span class="role-badge ${isAdmin ? 'role-admin' : 'role-customer'}">
              ${isAdmin ? '🛡️ ADMIN' : '👤 CUSTOMER'}
            </span>
          </td>
          <td><strong>${user.orderCount || 0}</strong></td>
          <td><strong>₹${Number(user.totalSpent || 0).toLocaleString("en-IN")}</strong></td>
          <td><small style="color:var(--muted)">${formatDate(user.createdAt)}</small></td>
          <td>
            <div style="display:flex;align-items:center;gap:8px">
              <button class="link-button" data-filter-user="${user.id}" data-user-name="${user.name}" style="font-size:12px;color:var(--orange);font-weight:700">
                Orders →
              </button>
              <button class="link-button" data-toggle-role="${user.id}" data-current-role="${user.role}" style="font-size:11px;color:var(--muted);border:1px solid var(--line);padding:2px 6px;border-radius:4px" title="Toggle user role">
                ${isAdmin ? 'Demote' : 'Promote'}
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");

    // Attach "View Orders" button handlers
    document.querySelectorAll("[data-filter-user]").forEach(btn => {
      btn.onclick = () => {
        const uid = Number(btn.dataset.filterUser) || btn.dataset.filterUser;
        activeCustomerFilter = uid;
        document.querySelector("[data-tab='orders']").click();
        renderOrdersTable();
        showToast(`Filtered orders for ${btn.dataset.userName}`);
      };
    });

    // Attach "Toggle Role" button handlers
    document.querySelectorAll("[data-toggle-role]").forEach(btn => {
      btn.onclick = async () => {
        const uid = btn.dataset.toggleRole;
        const currentRole = btn.dataset.currentRole;
        const newRole = currentRole === "ADMIN" ? "CUSTOMER" : "ADMIN";
        if (!confirm(`Change permission role for user to ${newRole}?`)) return;
        btn.disabled = true;
        try {
          await foodieApi.adminUpdateUser(uid, { role: newRole });
          showToast(`Updated user role to ${newRole}`);
          loadUsers();
        } catch (err) {
          showToast(`Role update failed: ${err.message}`);
          btn.disabled = false;
        }
      };
    });
  }

  function formatDate(iso) {
    if (!iso) return "N/A";
    try {
      const d = new Date(iso);
      return d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
    } catch {
      return "Registered";
    }
  }

  /* ── Account Switcher Modal ───────────────────────────────── */
  function openAccountSwitcher() {
    const currentUser = foodieApi.getCurrentUser();
    const demoAccounts = foodieApi.DEMO_ACCOUNTS;

    const modalBody = $("#modalBody");
    if (!modalBody) return;

    modalBody.innerHTML = `
      <p class="eyebrow">Session Security &amp; Authorization</p>
      <h2>Authorized Accounts Switcher</h2>
      <p style="color:var(--muted);font-size:12.5px;margin:2px 0 20px">
        Switch between <strong>Customer (User)</strong> accounts and the <strong>System Admin</strong> account to test that:
        <br>
        1. When a user requests to order, it is stored in the database.
        <br>
        2. Only the Admin can view all registered users and all system orders.
      </p>
      
      <div class="account-switch-list" style="display:flex;flex-direction:column;gap:10px">
        ${demoAccounts.map(acc => {
          const isAccAdmin = acc.role === "ADMIN";
          const isActive = acc.id === currentUser.id;
          return `
            <div class="account-switch-card ${isActive ? 'active-account' : ''}" data-switch-id="${acc.id}" style="display:flex;align-items:center;gap:12px;padding:12px 14px;border:1px solid ${isActive ? 'var(--orange)' : 'var(--line)'};border-radius:10px;cursor:pointer;background:var(--white)">
              <div class="avatar" style="width:36px;height:36px;font-size:13px;${isAccAdmin ? 'background:linear-gradient(135deg,#7c3aed,#a855f7);color:#fff' : ''}">
                ${acc.name.split(" ").map(w=>w[0]).join("").slice(0,2)}
              </div>
              <div style="flex:1">
                <div style="display:flex;align-items:center;gap:6px">
                  <strong style="font-size:14px">${acc.name}</strong>
                  <span class="role-badge ${isAccAdmin ? 'role-admin' : 'role-customer'}" style="font-size:10px;padding:2px 6px">
                    ${isAccAdmin ? '🛡️ ADMIN' : '👤 CUSTOMER'}
                  </span>
                  ${isActive ? '<span class="status-pill status-placed" style="font-size:9.5px;padding:2px 5px">Current</span>' : ''}
                </div>
                <small style="color:var(--muted);display:block">${acc.email}</small>
              </div>
              ${!isActive ? `<button class="primary-button" style="padding:6px 14px;font-size:12px;height:auto">Switch</button>` : ''}
            </div>
          `;
        }).join("")}
      </div>

      <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--line);display:flex;gap:10px">
        <a href="register.html" class="primary-button" style="flex:1;text-align:center;height:40px;display:grid;place-items:center;font-size:13px">
          + Register New Account
        </a>
        <button id="modalLogoutBtn" class="link-button" style="color:var(--muted);font-size:13px;padding:0 12px">
          Log out
        </button>
      </div>
    `;

    $("#modalBackdrop").classList.add("visible");

    document.querySelectorAll("[data-switch-id]").forEach(card => {
      card.onclick = () => {
        const id = Number(card.dataset.switchId);
        if (id !== currentUser.id) {
          foodieApi.switchUser(id);
          $("#modalBackdrop").classList.remove("visible");
          init();
          showToast(`Switched account to ${card.querySelector("strong").textContent.trim()}!`);
        }
      };
    });

    const logoutBtn = $("#modalLogoutBtn");
    if (logoutBtn) logoutBtn.onclick = () => foodieApi.logout();
  }

  function closeModal() {
    $("#modalBackdrop")?.classList.remove("visible");
  }

  $("#modalClose").onclick = closeModal;
  $("#modalBackdrop").onclick = e => { if (e.target === $("#modalBackdrop")) closeModal(); };

  $("#quickSwitchBtn").onclick = openAccountSwitcher;
  const switchAdminNowBtn = $("#switchAdminNowBtn");
  if (switchAdminNowBtn) {
    switchAdminNowBtn.onclick = () => {
      foodieApi.switchUser(3); // Switch to Admin Manager
      init();
      showToast("Switched to System Admin Account! 🛡️");
    };
  }

  /* ── Filter / Search Listeners ────────────────────────────── */
  $("#orderSearchInput")?.addEventListener("input", renderOrdersTable);
  $("#orderStatusFilter")?.addEventListener("change", renderOrdersTable);
  $("#refreshOrdersBtn")?.addEventListener("click", () => {
    loadOrders();
    loadStats();
    showToast("↻ Database orders refreshed");
  });

  $("#userSearchInput")?.addEventListener("input", renderUsersTable);
  $("#userRoleFilter")?.addEventListener("change", renderUsersTable);
  $("#refreshUsersBtn")?.addEventListener("click", () => {
    loadUsers();
    loadStats();
    showToast("↻ User directory refreshed");
  });

  /* ── Load & Manage Foods (MongoDB Atlas) ─────────────────── */
  let currentFoods = [];

  async function loadFoods() {
    try {
      const foods = await foodieApi.adminGetFoods();
      currentFoods = foods;
      if ($("#badgeFoodsCount")) $("#badgeFoodsCount").textContent = foods.length;
      renderFoodsTable(foods);
    } catch (e) {
      console.warn("Could not load foods", e);
    }
  }

  function renderFoodsTable(foods) {
    const tbody = $("#foodsTableBody");
    if (!tbody) return;

    if (!foods || !foods.length) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--muted)">No dishes found in MongoDB Atlas. Click "➕ Add New Dish" to add one!</td></tr>`;
      return;
    }

    tbody.innerHTML = foods.map(f => `
      <tr>
        <td>
          <div style="display:flex;align-items:center;gap:10px">
            <img src="${f.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=60&q=80'}" style="width:38px;height:38px;border-radius:8px;object-fit:cover" alt="${f.name}">
            <div>
              <strong style="font-size:13.5px;display:block">${f.name}</strong>
              <small style="color:var(--muted)">${f.restaurantName || 'FoodieExpress'}</small>
            </div>
          </div>
        </td>
        <td><span class="auth-badge" style="background:#f3f4f6;color:#374151;font-size:11px;font-weight:600">${f.category}</span></td>
        <td>${f.countryFlag || '🌍'} ${f.country || f.region || 'Global'}</td>
        <td>
          <span style="font-size:11px;padding:2px 8px;border-radius:6px;font-weight:700;${f.diet === 'veg' ? 'background:#eaf7f0;color:#10b981' : f.diet === 'vegan' ? 'background:#ecfdf5;color:#059669' : 'background:#fef2f2;color:#ef4444'}">
            ${f.diet === 'veg' ? '🌱 Veg' : f.diet === 'vegan' ? '🌿 Vegan' : '🥩 Non-Veg'}
          </span>
        </td>
        <td><strong>₹${Number(f.price).toLocaleString('en-IN')}</strong></td>
        <td>⭐ ${f.rating || 4.8}</td>
        <td>
          <div style="display:flex;gap:6px">
            <button class="link-button" data-delete-food-id="${f._id || f.id}" style="color:#ef4444;font-size:12px;font-weight:600" title="Delete from MongoDB Atlas">
              🗑️ Delete
            </button>
          </div>
        </td>
      </tr>
    `).join("");

    // Attach delete food handlers
    tbody.querySelectorAll("[data-delete-food-id]").forEach(btn => {
      btn.onclick = async () => {
        const id = btn.dataset.deleteFoodId;
        if (!confirm("Are you sure you want to delete this food item from MongoDB Atlas?")) return;
        try {
          await foodieApi.adminDeleteFood(id);
          showToast("✅ Food item removed from MongoDB Atlas");
          loadFoods();
        } catch (err) {
          showToast(`Error: ${err.message}`);
        }
      };
    });
  }

  // Add Food Item Modal
  $("#addFoodBtn")?.addEventListener("click", () => {
    openAddFoodModal();
  });

  function openAddFoodModal() {
    openModal(`
      <div style="padding:10px 0">
        <h2 style="margin:0 0 4px;font-size:20px">➕ Add New Food Item</h2>
        <p style="color:var(--muted);font-size:12.5px;margin:0 0 16px">This dish will be saved directly into your cloud MongoDB Atlas database and broadcasted in real time.</p>
        
        <form id="addFoodForm" style="display:flex;flex-direction:column;gap:12px">
          <div>
            <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px">Dish Name *</label>
            <input type="text" id="foodNameInput" required placeholder="e.g. Butter Chicken Bowl" style="width:100%;padding:10px;border:1.5px solid var(--line);border-radius:8px">
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px">Price (₹) *</label>
              <input type="number" id="foodPriceInput" required min="1" placeholder="249" style="width:100%;padding:10px;border:1.5px solid var(--line);border-radius:8px">
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px">Category *</label>
              <input type="text" id="foodCategoryInput" required placeholder="e.g. Indian, Pizza, Burgers" style="width:100%;padding:10px;border:1.5px solid var(--line);border-radius:8px">
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px">Diet</label>
              <select id="foodDietInput" style="width:100%;padding:10px;border:1.5px solid var(--line);border-radius:8px">
                <option value="veg">🌱 Pure Veg</option>
                <option value="nonveg">🥩 Non-Veg</option>
                <option value="vegan">🌿 Vegan</option>
              </select>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px">Country / Region</label>
              <input type="text" id="foodCountryInput" placeholder="e.g. India" style="width:100%;padding:10px;border:1.5px solid var(--line);border-radius:8px">
            </div>
          </div>
          <div>
            <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px">Description</label>
            <textarea id="foodDescInput" rows="2" placeholder="Brief description of flavors and ingredients…" style="width:100%;padding:10px;border:1.5px solid var(--line);border-radius:8px"></textarea>
          </div>
          <button type="submit" class="primary-button" style="height:42px;margin-top:6px;width:100%">
            Save Dish to MongoDB Atlas 🍃
          </button>
        </form>
      </div>
    `);

    $("#addFoodForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = $("#foodNameInput").value.trim();
      const price = Number($("#foodPriceInput").value);
      const category = $("#foodCategoryInput").value.trim();
      const diet = $("#foodDietInput").value;
      const country = $("#foodCountryInput").value.trim() || "Global";
      const description = $("#foodDescInput").value.trim();

      try {
        await foodieApi.adminAddFood({ name, price, category, diet, country, description });
        closeModal();
        showToast(`🎉 "${name}" added to MongoDB Atlas!`);
        loadFoods();
      } catch (err) {
        showToast(`Error: ${err.message}`);
      }
    });
  }

  // Real-time Socket.IO Listeners for Admin
  window.addEventListener("foodie-order-created", (e) => {
    loadOrders();
    loadStats();
    showToast(`🔔 New Order Received: ${e.detail.orderId || e.detail.id}!`, 4000);
  });

  window.addEventListener("foodie-tracking-updated", () => {
    loadOrders();
    loadStats();
  });

  window.addEventListener("foodie-food-updated", () => {
    loadFoods();
  });

  // Listen to new orders or status updates from other tabs
  window.addEventListener("foodie-admin-orders-updated", () => {
    loadOrders();
    loadStats();
  });

  /* ── Initialize ───────────────────────────────────────────── */
  function init() {
    const isAuthorized = checkAdminAccess();
    if (isAuthorized) {
      loadStats();
      loadOrders();
      loadUsers();
    }
  }

  init();

  // Periodic live background sync for Admin orders table (every 3 seconds)
  setInterval(() => {
    const user = foodieApi.getCurrentUser();
    if (user && (user.role === "ADMIN" || user.isAdmin)) {
      loadOrders();
      loadStats();
    }
  }, 3000);
})();
