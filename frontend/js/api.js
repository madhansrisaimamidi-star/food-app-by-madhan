/**
 * FoodieExpress Unified API Client & Role-Based Authorization Layer
 * Supports distinct Customer (User) and Administrator (Admin) roles.
 * - Regular Users: private sessions, private carts, and private order histories.
 * - Admin: view all registered users and all system orders in the database with status controls.
 */
(() => {
  const API_BASE = (window.FOODIE_CONFIG && window.FOODIE_CONFIG.API_BASE) || "http://localhost:5000/api";
  let isBackendOnline = false;

  // Demo accounts with isolated identities & initial histories
  const DEMO_ACCOUNTS = [
    {
      id: 1,
      name: "Alex Smith",
      email: "alex@email.com",
      role: "CUSTOMER",
      isAdmin: false,
      token: "demo_jwt_token_user_1_alex_smith_2026",
      phone: "+91 98765 43210",
      address: "Flat 402, Green Glen Layout, Bellandur, Bengaluru",
      initialOrders: [
        {
          id: "FE-2048",
          numericId: 2048,
          userId: 1,
          userName: "Alex Smith",
          userEmail: "alex@email.com",
          name: "Crust & Craft",
          items: "Margherita Supreme × 2, Truffle Mushroom Pizza × 1",
          itemsList: [
            { name: "Margherita Supreme", qty: 2, price: 329 },
            { name: "Truffle Mushroom Pizza", qty: 1, price: 449 }
          ],
          total: "₹1,107",
          totalAmount: 1107,
          status: "Delivered",
          deliveryAddress: "Flat 402, Green Glen Layout, Bellandur, Bengaluru",
          date: "Today, 1:20 PM",
          orderedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
          etaMinutes: 0,
          driver: { name: "Ramesh Kumar", phone: "+91 98765 12345", rating: "4.9", vehicle: "Yamaha Aerox • KA 01 EQ 4920" }
        },
        {
          id: "FE-2041",
          numericId: 2041,
          userId: 1,
          userName: "Alex Smith",
          userEmail: "alex@email.com",
          name: "Wok This Way",
          items: "Signature Hakka Noodles × 1, Schezwan Chilli Paneer × 1",
          itemsList: [
            { name: "Signature Hakka Noodles", qty: 1, price: 249 },
            { name: "Schezwan Chilli Paneer", qty: 1, price: 279 }
          ],
          total: "₹567",
          totalAmount: 567,
          status: "Delivered",
          deliveryAddress: "Flat 402, Green Glen Layout, Bellandur, Bengaluru",
          date: "Yesterday, 7:40 PM",
          orderedAt: new Date(Date.now() - 3600000 * 24).toISOString(),
          etaMinutes: 0,
          driver: { name: "Sunil Verma", phone: "+91 98765 88990", rating: "4.8", vehicle: "TVS NTorq • KA 03 HJ 1184" }
        }
      ]
    },
    {
      id: 2,
      name: "Priya Sharma",
      email: "priya@email.com",
      role: "CUSTOMER",
      isAdmin: false,
      token: "demo_jwt_token_user_2_priya_sharma_2026",
      phone: "+91 91234 56789",
      address: "Villa 12, Palm Meadows, Whitefield, Bengaluru",
      initialOrders: [
        {
          id: "FE-3105",
          numericId: 3105,
          userId: 2,
          userName: "Priya Sharma",
          userEmail: "priya@email.com",
          name: "Green Theory",
          items: "Avocado Quinoa Power Bowl × 2, Greek Salad × 1",
          itemsList: [
            { name: "Avocado Quinoa Power Bowl", qty: 2, price: 320 },
            { name: "Greek Mediterranean Salad", qty: 1, price: 280 }
          ],
          total: "₹959",
          totalAmount: 959,
          status: "Confirmed",
          deliveryAddress: "Villa 12, Palm Meadows, Whitefield, Bengaluru",
          date: "Yesterday, 1:15 PM",
          orderedAt: new Date(Date.now() - 3600000 * 28).toISOString(),
          etaMinutes: 20,
          driver: { name: "Anil Gowda", phone: "+91 98111 22334", rating: "5.0", vehicle: "Ather 450X • KA 04 EV 7712" }
        }
      ]
    },
    {
      id: 3,
      name: "Admin Manager",
      email: "admin@foodieexpress.com",
      role: "ADMIN",
      isAdmin: true,
      token: "demo_admin_jwt_token_2026_super_admin",
      phone: "+91 99000 11223",
      address: "FoodieExpress HQ, Koramangala 4th Block, Bengaluru",
      initialOrders: []
    }
  ];

  // Initialize shared system orders list in localStorage if not set
  function initSharedSystemOrders() {
    try {
      const existing = localStorage.getItem("foodie_all_system_orders");
      if (!existing) {
        const seedOrders = [];
        DEMO_ACCOUNTS.forEach(acc => {
          if (acc.initialOrders && acc.initialOrders.length) {
            seedOrders.push(...acc.initialOrders);
          }
        });
        localStorage.setItem("foodie_all_system_orders", JSON.stringify(seedOrders));
      }
    } catch (e) {
      console.error(e);
    }
  }
  initSharedSystemOrders();

  function saveSystemOrder(order) {
    try {
      const raw = localStorage.getItem("foodie_all_system_orders");
      const list = raw ? JSON.parse(raw) : [];
      const idx = list.findIndex(o => o.id === order.id || (o.numericId && o.numericId === order.numericId));
      if (idx >= 0) {
        list[idx] = { ...list[idx], ...order };
      } else {
        list.unshift(order);
      }
      localStorage.setItem("foodie_all_system_orders", JSON.stringify(list));
      window.dispatchEvent(new CustomEvent("foodie-admin-orders-updated", { detail: list }));
    } catch (e) {
      console.error(e);
    }
  }

  /* ── Supabase Data Mapping Helper ───────────────────────────────── */
  function mapSupabaseOrder(row) {
    if (!row) return null;
    return {
      id: row.id,
      numericId: row.numeric_id || Number(String(row.id).replace("FE-", "")) || Date.now(),
      userId: row.user_id,
      userName: row.user_name || "Customer",
      userEmail: row.user_email || "",
      name: row.restaurant_name || "FoodieExpress Kitchen",
      items: row.items_summary || "Food items",
      itemsList: row.items_list || [],
      total: row.total_formatted || `₹${Number(row.total_amount).toLocaleString("en-IN")}`,
      totalAmount: Number(row.total_amount) || 0,
      status: formatStatus(row.status),
      deliveryAddress: row.delivery_address || "",
      paymentMethod: row.payment_method || "COD",
      driver: row.driver || { name: "Ramesh Kumar", phone: "+91 98765 12345", rating: "4.9", vehicle: "Yamaha Aerox • KA 01 EQ 4920" },
      stageSchedule: row.stage_schedule,
      etaMinutes: row.eta_minutes !== undefined ? row.eta_minutes : 18,
      date: formatOrderDate(row.created_at),
      orderedAt: row.created_at || new Date().toISOString(),
      deliveredAt: row.delivered_at,
      autoDeliveredOnTime: row.auto_delivered_on_time || false
    };
  }

  /* ── Supabase Realtime Cloud Subscriptions ───────────────────────── */
  let activeSupabaseChannel = null;

  function setupRealtimeListeners() {
    if (!window.foodieSupabase || !window.foodieSupabase.isConfigured()) return;
    const client = window.foodieSupabase.client;
    const user = getCurrentUser();
    if (!user || !client) return;

    // Unsubscribe prior channel if any
    if (activeSupabaseChannel) {
      try {
        client.removeChannel(activeSupabaseChannel);
      } catch (e) {}
      activeSupabaseChannel = null;
    }

    const userId = user.id;
    const isUserAdmin = user.role === "ADMIN" || user.isAdmin;

    // ⚡ Real-Time Subscription: Listen to all INSERT, UPDATE, DELETE on orders table
    activeSupabaseChannel = client.channel("foodie-realtime-channel")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, payload => {
        console.log("⚡ Supabase Realtime Order Event:", payload.eventType, payload);
        const orderData = mapSupabaseOrder(payload.new || payload.old);
        if (!orderData) return;

        if (payload.eventType === "INSERT") {
          // 1. Host Admin Feed: immediately add to master system orders
          const rawSystem = localStorage.getItem("foodie_all_system_orders");
          const sysList = rawSystem ? JSON.parse(rawSystem) : [];
          if (!sysList.some(o => o.id === orderData.id)) {
            sysList.unshift(orderData);
            localStorage.setItem("foodie_all_system_orders", JSON.stringify(sysList));
            window.dispatchEvent(new CustomEvent("foodie-admin-orders-updated", { detail: sysList }));
          }

          // 2. Customer: if this belongs to current user
          if (orderData.userId === userId) {
            const userOrders = getLocalUserOrders();
            if (!userOrders.some(o => o.id === orderData.id)) {
              userOrders.unshift(orderData);
              saveLocalUserOrders(userOrders);
            }
          }
        } else if (payload.eventType === "UPDATE") {
          // Update in master system orders
          const rawSystem = localStorage.getItem("foodie_all_system_orders");
          if (rawSystem) {
            const sysList = JSON.parse(rawSystem);
            const idx = sysList.findIndex(o => o.id === orderData.id);
            if (idx !== -1) {
              sysList[idx] = { ...sysList[idx], ...orderData };
              localStorage.setItem("foodie_all_system_orders", JSON.stringify(sysList));
              window.dispatchEvent(new CustomEvent("foodie-admin-orders-updated", { detail: sysList }));
            }
          }

          // Customer tracker: update active live tracking
          if (orderData.userId === userId || isUserAdmin) {
            const userOrders = getLocalUserOrders();
            const uIdx = userOrders.findIndex(o => o.id === orderData.id);
            if (uIdx !== -1) {
              userOrders[uIdx] = { ...userOrders[uIdx], ...orderData };
              saveLocalUserOrders(userOrders);
            }
            localStorage.setItem(`foodie_active_tracking_${userId}`, JSON.stringify(orderData));
            window.dispatchEvent(new CustomEvent("foodie-tracking-updated", { detail: orderData }));
            if (orderData.status === "Delivered") {
              window.dispatchEvent(new CustomEvent("foodie-order-delivered", { detail: orderData }));
            }
          }
        } else if (payload.eventType === "DELETE") {
          const deletedId = payload.old?.id;
          if (deletedId) {
            const rawSystem = localStorage.getItem("foodie_all_system_orders");
            if (rawSystem) {
              const sysList = JSON.parse(rawSystem).filter(o => o.id !== deletedId);
              localStorage.setItem("foodie_all_system_orders", JSON.stringify(sysList));
              window.dispatchEvent(new CustomEvent("foodie-admin-orders-updated", { detail: sysList }));
            }
          }
        }
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, payload => {
        console.log("⚡ Supabase Realtime User Profile Event:", payload.eventType, payload);
        if (isUserAdmin) {
          window.dispatchEvent(new CustomEvent("foodie-admin-users-updated", { detail: payload }));
        }
      })
      .subscribe((status, err) => {
        if (err) console.warn("Supabase Realtime subscription error:", err);
        else console.log("⚡ Supabase Realtime connected. Status:", status);
      });
  }

  // Setup listeners when DOM is loaded or user changed
  if (typeof window !== "undefined") {
    window.addEventListener("foodie-user-changed", () => setupRealtimeListeners());
    setTimeout(setupRealtimeListeners, 600);
  }

  /* ── Probe Backend & Cloud Status ───────────────────────────────── */
  async function probeBackend() {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);
      const res = await fetch(`${API_BASE}/health`, { method: "GET", signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        isBackendOnline = true;
        const msg = data.database ? "⚡ MongoDB Atlas & Socket.IO (Connected)" : "⚡ Cloud Backend Online";
        window.dispatchEvent(new CustomEvent("foodie-backend-status", {
          detail: { online: true, isSupabase: false, isMongo: true, message: msg }
        }));
        return true;
      }
    } catch {
      // Backend probe fallback
    }

    if (window.foodieSupabase && window.foodieSupabase.isConfigured()) {
      isBackendOnline = true;
      window.dispatchEvent(new CustomEvent("foodie-backend-status", {
        detail: { online: true, isSupabase: true, message: "⚡ Supabase Realtime (Connected)" }
      }));
      return true;
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1800);
      const res = await fetch(`${API_BASE}/restaurants`, { method: "GET", signal: controller.signal });
      clearTimeout(timeoutId);
      isBackendOnline = res.ok;
    } catch {
      isBackendOnline = false;
    }

    window.dispatchEvent(new CustomEvent("foodie-backend-status", {
      detail: { online: isBackendOnline, isSupabase: false, message: isBackendOnline ? "REST API Online" : "Local / Offline Mode" }
    }));
    return isBackendOnline;
  }

  /* ── Current User & Token Session ───────────────────────────────── */
  function getCurrentUser() {
    try {
      const raw = localStorage.getItem("foodieExpressUser");
      if (raw) {
        const u = JSON.parse(raw);
        if (u && u.id) {
          u.isAdmin = u.role === "ADMIN";
          return u;
        }
      }
    } catch (e) {
      console.error(e);
    }
    // Default to Alex Smith if no session is set
    const defaultUser = DEMO_ACCOUNTS[0];
    localStorage.setItem("foodieExpressUser", JSON.stringify(defaultUser));
    return defaultUser;
  }

  function isAdmin() {
    const u = getCurrentUser();
    return !!(u && (u.role === "ADMIN" || u.isAdmin));
  }

  function getAuthToken() {
    const user = getCurrentUser();
    return user ? user.token : null;
  }

  function setCurrentUser(user) {
    if (!user) {
      localStorage.removeItem("foodieExpressUser");
    } else {
      user.isAdmin = user.role === "ADMIN";
      localStorage.setItem("foodieExpressUser", JSON.stringify(user));
    }
    window.dispatchEvent(new CustomEvent("foodie-user-changed", { detail: user }));
    window.dispatchEvent(new CustomEvent("foodie-cart-updated", { detail: getCart() }));
    window.dispatchEvent(new CustomEvent("foodie-orders-updated", { detail: [] }));
  }

  async function logout() {
    if (window.foodieSupabase && window.foodieSupabase.isConfigured()) {
      try {
        await window.foodieSupabase.client.auth.signOut();
      } catch (e) {
        console.warn("Supabase signout error:", e);
      }
    }
    localStorage.removeItem("foodieExpressUser");
    window.dispatchEvent(new CustomEvent("foodie-user-changed", { detail: null }));
    window.location.href = "login.html";
  }

  function switchUser(userId) {
    const account = DEMO_ACCOUNTS.find(a => a.id === Number(userId));
    if (account) {
      setCurrentUser(account);
      setupRealtimeListeners();
      return account;
    }
    return null;
  }

  async function login(email, password) {
    // 1. Supabase Cloud Authentication (Encrypted via GoTrue + RLS)
    if (window.foodieSupabase && window.foodieSupabase.isConfigured()) {
      try {
        const { data, error } = await window.foodieSupabase.client.auth.signInWithPassword({
          email: email.trim(),
          password
        });
        if (error) throw error;
        const authUser = data.user;

        // Fetch user profile from public.profiles
        let profile = null;
        try {
          const { data: pData } = await window.foodieSupabase.client
            .from("profiles")
            .select("*")
            .eq("id", authUser.id)
            .single();
          profile = pData;
        } catch (err) {
          console.warn("Could not query profiles table:", err);
        }

        if (!profile) {
          const isAdminUser = email.toLowerCase().includes("admin");
          profile = {
            id: authUser.id,
            name: authUser.user_metadata?.name || email.split("@")[0].replace(/[\._]/g, " "),
            email: authUser.email,
            role: isAdminUser ? "ADMIN" : "CUSTOMER"
          };
          try {
            await window.foodieSupabase.client.from("profiles").upsert([profile]);
          } catch {}
        }

        profile.isAdmin = profile.role === "ADMIN";
        profile.token = data.session?.access_token || `supabase_token_${authUser.id}`;
        setCurrentUser(profile);
        setupRealtimeListeners();
        return { success: true, user: profile };
      } catch (e) {
        console.warn("Supabase login failed:", e);
        return { success: false, message: e.message || "Invalid credentials." };
      }
    }

    if (isBackendOnline) {
      try {
        const res = await fetch(`${API_BASE}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password })
        });
        if (res.ok) {
          const data = await res.json();
          const user = data.user || data;
          if (data.token) user.token = data.token;
          user.id = user.id || user._id;
          user.isAdmin = user.role === "ADMIN";
          setCurrentUser(user);
          if (window.foodieSocket) {
            window.foodieSocket.joinUser(user.id);
            if (user.isAdmin) window.foodieSocket.joinAdmin();
          }
          return { success: true, user };
        } else {
          const err = await res.json().catch(() => ({}));
          return { success: false, message: err.message || "Invalid credentials." };
        }
      } catch (e) {
        console.warn("Backend login failed, fallback to local login", e);
      }
    }

    // Check pre-registered accounts
    const registeredUsers = JSON.parse(localStorage.getItem("foodie_registered_users") || "[]");
    const found = registeredUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (found) {
      if (found.password === password) {
        const user = {
          id: found.id,
          name: found.name,
          email: found.email,
          role: found.role || "CUSTOMER",
          isAdmin: found.role === "ADMIN",
          token: found.token || `jwt_token_${found.id}_${Date.now()}`
        };
        setCurrentUser(user);
        return { success: true, user };
      }
      return { success: false, message: "Invalid email or password." };
    }

    // Demo account match
    const demo = DEMO_ACCOUNTS.find(d => d.email.toLowerCase() === email.toLowerCase());
    if (demo) {
      demo.isAdmin = demo.role === "ADMIN";
      setCurrentUser(demo);
      return { success: true, user: demo };
    }

    // Create session for any valid demo credentials
    const isEmailAdmin = email.toLowerCase().includes("admin");
    const role = isEmailAdmin ? "ADMIN" : "CUSTOMER";
    const name = email.split("@")[0].replace(/[\._]/g, " ").replace(/\b\w/g, c => c.toUpperCase()) || "User";
    const user = {
      id: Math.abs(email.split("").reduce((acc, char) => (acc << 5) - acc + char.charCodeAt(0), 0)) || Date.now(),
      name,
      email,
      role,
      isAdmin: role === "ADMIN",
      token: `jwt_token_${Date.now()}`
    };
    setCurrentUser(user);
    return { success: true, user };
  }

  async function register(name, email, password, role = "CUSTOMER") {
    const normalizedRole = (role && String(role).toUpperCase() === "ADMIN") ? "ADMIN" : "CUSTOMER";

    // 1. Supabase Cloud Registration (PostgreSQL profiles table + Supabase Auth)
    if (window.foodieSupabase && window.foodieSupabase.isConfigured()) {
      try {
        const { data, error } = await window.foodieSupabase.client.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { name: name.trim(), role: normalizedRole }
          }
        });
        if (error) throw error;
        const authUser = data.user;
        if (!authUser) throw new Error("Registration could not be completed.");

        const profile = {
          id: authUser.id,
          name: name.trim(),
          email: email.trim(),
          role: normalizedRole,
          address: "Koramangala, Bengaluru"
        };

        try {
          await window.foodieSupabase.client.from("profiles").upsert([profile]);
        } catch (pe) {
          console.warn("Profile upsert notice:", pe);
        }

        profile.isAdmin = normalizedRole === "ADMIN";
        profile.token = data.session?.access_token || `supabase_token_${authUser.id}`;
        setCurrentUser(profile);
        setupRealtimeListeners();
        return { success: true, user: profile };
      } catch (e) {
        console.warn("Supabase registration failed:", e);
        return { success: false, message: e.message || "Registration failed." };
      }
    }

    if (isBackendOnline) {
      try {
        const res = await fetch(`${API_BASE}/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password, role: normalizedRole })
        });
        if (res.ok) {
          const data = await res.json();
          const user = data.user || data;
          if (data.token) user.token = data.token;
          user.id = user.id || user._id;
          user.isAdmin = user.role === "ADMIN";
          setCurrentUser(user);
          if (window.foodieSocket) {
            window.foodieSocket.joinUser(user.id);
            if (user.isAdmin) window.foodieSocket.joinAdmin();
          }
          return { success: true, user };
        } else {
          const err = await res.json().catch(() => ({}));
          return { success: false, message: err.message || "Registration failed." };
        }
      } catch (e) {
        console.warn("Backend register failed, fallback to local register", e);
      }
    }

    // Local fallback with user isolation
    const users = JSON.parse(localStorage.getItem("foodie_registered_users") || "[]");
    if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
      return { success: false, message: "An account with this email already exists." };
    }

    const newId = 1000 + users.length + 1;
    const token = `jwt_token_${newId}_${Date.now()}`;
    const newUser = { id: newId, name, email, password, role: normalizedRole, token, createdAt: new Date().toISOString() };
    users.push(newUser);
    localStorage.setItem("foodie_registered_users", JSON.stringify(users));

    const userProfile = { id: newId, name, email, role: normalizedRole, isAdmin: normalizedRole === "ADMIN", token };
    setCurrentUser(userProfile);
    return { success: true, user: userProfile };
  }

  /* ── User-Isolated Cart Management ──────────────────────────────── */
  function getCartKey() {
    const user = getCurrentUser();
    return `foodie_cart_${user ? user.id : 'guest'}`;
  }

  function getCart() {
    try {
      const data = localStorage.getItem(getCartKey());
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  function saveCart(items) {
    localStorage.setItem(getCartKey(), JSON.stringify(items));
    window.dispatchEvent(new CustomEvent("foodie-cart-updated", { detail: items }));
  }

  function addToCart(item, qty = 1) {
    const cart = getCart();
    const existing = cart.find(x => x.name === item.name);
    if (existing) {
      existing.qty += qty;
    } else {
      const priceNum = typeof item.price === "number" ? item.price : (item.price === "₹" ? 199 : 299);
      cart.push({
        id: item.id || Date.now(),
        name: item.name,
        price: priceNum,
        emoji: item.emoji || "🍽️",
        category: item.category || "General",
        restaurant: item.restaurant || item.restaurantName || "FoodieExpress Partner",
        restaurantId: item.restaurantId || 1,
        qty: qty
      });
    }
    saveCart(cart);
    return cart;
  }

  function updateCartQty(itemName, delta) {
    let cart = getCart();
    const target = cart.find(x => x.name === itemName);
    if (target) {
      target.qty += delta;
      if (target.qty <= 0) {
        cart = cart.filter(x => x.name !== itemName);
      }
    }
    saveCart(cart);
    return cart;
  }

  function removeFromCart(itemName) {
    let cart = getCart();
    cart = cart.filter(x => x.name !== itemName);
    saveCart(cart);
    return cart;
  }

  function clearCart() {
    saveCart([]);
  }

  function getCartTotals(couponCode = null) {
    const items = getCart();
    const count = items.reduce((sum, i) => sum + i.qty, 0);
    const subtotal = items.reduce((sum, i) => sum + (i.price * i.qty), 0);
    let deliveryFee = subtotal > 0 ? 39 : 0;
    let discount = 0;
    let appliedCoupon = null;

    if (couponCode) {
      const code = couponCode.toUpperCase().trim();
      if (code === "WELCOME30") {
        discount = Math.min(Math.round(subtotal * 0.3), 150);
        appliedCoupon = { code: "WELCOME30", label: "30% Welcome Discount (Max ₹150)" };
      } else if (code === "FOODIE20") {
        discount = Math.min(Math.round(subtotal * 0.2), 100);
        appliedCoupon = { code: "FOODIE20", label: "20% Foodie Savings (Max ₹100)" };
      } else if (code === "FREEDEL") {
        discount = deliveryFee;
        deliveryFee = 0;
        appliedCoupon = { code: "FREEDEL", label: "Free Delivery (Saved ₹39)" };
      }
    }

    const total = Math.max(0, subtotal + deliveryFee - discount);
    return { count, subtotal, deliveryFee, discount, total, appliedCoupon };
  }

  /* ── User-Isolated Orders & Authorization ────────────────────────── */
  function getOrdersKey() {
    const user = getCurrentUser();
    return `foodie_orders_${user ? user.id : 'guest'}`;
  }

  function getLocalUserOrders() {
    const user = getCurrentUser();
    const key = getOrdersKey();
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch {}

    // Check if initial orders exist for known demo account
    const demo = DEMO_ACCOUNTS.find(d => d.id === user.id);
    const initial = demo ? (demo.initialOrders || []) : [];
    localStorage.setItem(key, JSON.stringify(initial));
    return initial;
  }

  function saveLocalUserOrders(orders) {
    localStorage.setItem(getOrdersKey(), JSON.stringify(orders));
    window.dispatchEvent(new CustomEvent("foodie-orders-updated", { detail: orders }));
  }

  async function getOrders() {
    const user = getCurrentUser();
    if (!user) return [];

    // 1. Supabase Cloud Central Database
    if (window.foodieSupabase && window.foodieSupabase.isConfigured()) {
      try {
        const { data, error } = await window.foodieSupabase.client
          .from("orders")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (!error && data && data.length) {
          const list = data.map(mapSupabaseOrder);
          saveLocalUserOrders(list);
          return list;
        }
      } catch (err) {
        console.warn("Supabase getOrders query notice:", err);
      }
    }

    if (isBackendOnline) {
      try {
        const headers = { "X-User-Id": String(user.id) };
        if (user.token) {
          headers["Authorization"] = `Bearer ${user.token}`;
        }

        const res = await fetch(`${API_BASE}/orders/my`, { headers });
        if (res.ok) {
          const rawData = await res.json();
          const serverOrders = rawData.orders || rawData;
          const localOrders = getLocalUserOrders();
          return serverOrders.map(o => {
            const orderIdStr = o.orderId || (o._id ? `FE-${String(o._id).slice(-4)}` : `FE-${o.id}`);
            const matchedLocal = localOrders.find(lo => lo.numericId === o.id || lo.id === orderIdStr);
            return {
              id: orderIdStr,
              _id: o._id,
              numericId: o.id || Number(orderIdStr.replace(/\D/g, "")) || 2050,
              userId: o.user || o.userId || user.id,
              userName: o.customerName || o.userName || user.name,
              userEmail: o.customerEmail || o.userEmail || user.email,
              name: matchedLocal?.name || (o.items && o.items[0]?.name ? o.items[0].name.split(" ")[0] + " Special" : "FoodieExpress"),
              items: o.itemsSummary || (o.items ? o.items.map(it => `${it.name} × ${it.quantity || it.qty}`).join(", ") : "Ordered items"),
              itemsList: o.items ? o.items.map(it => ({ name: it.name, qty: it.quantity || it.qty, price: it.price || it.unitPrice })) : [],
              total: `₹${Number(o.totalAmount).toLocaleString("en-IN")}`,
              totalAmount: Number(o.totalAmount),
              status: formatStatus(o.orderStatus || o.status),
              deliveryAddress: o.deliveryAddress,
              date: formatOrderDate(o.orderedAt),
              orderedAt: o.orderedAt,
              etaMinutes: (o.orderStatus || o.status) === "Delivered" ? 0 : (o.etaMinutes || 20),
              driver: matchedLocal?.driver || { name: "Ramesh Kumar", phone: "+91 98765 12345", rating: "4.9", vehicle: "Yamaha Aerox • KA 01 EQ 4920" }
            };
          });
        }
      } catch (e) {
        console.warn("Backend orders fetch error, falling back to isolated local orders", e);
      }
    }

    return getLocalUserOrders();
  }

  function formatStatus(status) {
    if (!status) return "Placed";
    const s = String(status).toUpperCase();
    if (s === "PLACED") return "Placed";
    if (s === "CONFIRMED") return "Confirmed";
    if (s === "PREPARING") return "Preparing";
    if (s === "OUT_FOR_DELIVERY") return "Out for delivery";
    if (s === "DELIVERED") return "Delivered";
    if (s === "CANCELLED") return "Cancelled";
    return status;
  }

  function formatOrderDate(iso) {
    if (!iso) return "Just now";
    try {
      const d = new Date(iso);
      const diffMs = Date.now() - d.getTime();
      if (diffMs < 60000) return "Just now";
      if (diffMs < 3600000) return `${Math.floor(diffMs / 60000)} mins ago`;
      if (diffMs < 86400000) return `Today, ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      return d.toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch {
      return "Recently";
    }
  }

  /* ── Random 15-20 Minute Delivery Duration Generator ────────────── */
  function generateRandomDeliveryDuration() {
    // Randomly between 15 and 20 minutes, strictly never less than 15 minutes!
    const minMinutes = 15;
    const maxMinutes = 20;
    const randomMinutes = Math.floor(Math.random() * (maxMinutes - minMinutes + 1)) + minMinutes; // 15..20
    const randomSeconds = Math.floor(Math.random() * 60); // 0..59s
    const totalSeconds = Math.min(20 * 60, Math.max(15 * 60, (randomMinutes * 60) + randomSeconds));
    const totalMinutes = Math.round(totalSeconds / 60);
    return {
      minutes: totalMinutes, // 15 to 20 minutes
      totalSeconds: totalSeconds, // 900 to 1200 seconds (never < 900s / 15 mins)
      formatted: `${Math.floor(totalSeconds / 60)} min`
    };
  }

  async function createOrder(deliveryAddress, paymentMethod = "COD", couponCode = null) {
    const user = getCurrentUser();
    if (!user) throw new Error("Please log in to place an order.");

    const cart = getCart();
    if (!cart.length) throw new Error("Your cart is empty.");

    const totals = getCartTotals(couponCode);
    let createdOrder = null;

    if (isBackendOnline) {
      try {
        const payload = {
          deliveryAddress: deliveryAddress.trim(),
          paymentMethod,
          couponCode,
          subtotal: totals.subtotal,
          totalAmount: totals.total,
          items: cart.map(i => ({
            name: i.name,
            price: i.price,
            quantity: i.qty,
            foodItemId: i._id || i.id
          }))
        };
        const headers = {
          "Content-Type": "application/json",
          "X-User-Id": String(user.id)
        };
        if (user.token) {
          headers["Authorization"] = `Bearer ${user.token}`;
        }

        const res = await fetch(`${API_BASE}/orders`, {
          method: "POST",
          headers,
          body: JSON.stringify(payload)
        });

        if (res.ok) {
          const data = await res.json();
          const ord = data.order || data;
          const orderIdStr = ord.orderId || (ord.id ? `FE-${ord.id}` : `FE-${String(ord._id).slice(-4)}`);
          createdOrder = {
            id: orderIdStr,
            _id: ord._id,
            numericId: ord.id || Number(orderIdStr.replace(/\D/g, "")) || 2050,
            userId: user.id || ord.user,
            userName: user.name,
            userEmail: user.email,
            name: cart[0]?.restaurant || "FoodieExpress Kitchen",
            items: ord.itemsSummary || cart.map(i => `${i.name} × ${i.qty}`).join(", "),
            itemsList: cart.map(i => ({ name: i.name, qty: i.qty, price: i.price })),
            total: `₹${(ord.totalAmount || totals.total).toLocaleString("en-IN")}`,
            totalAmount: ord.totalAmount || totals.total,
            status: ord.orderStatus || "Placed",
            deliveryAddress: deliveryAddress.trim(),
            paymentMethod,
            date: "Just now",
            orderedAt: ord.orderedAt || new Date().toISOString(),
            etaMinutes: ord.etaMinutes || 18,
            driver: { name: "Ramesh Kumar", phone: "+91 98765 12345", rating: "4.9", vehicle: "Yamaha Aerox • KA 01 EQ 4920" }
          };
        }
      } catch (e) {
        console.warn("Backend order creation failed, creating isolated order locally", e);
      }
    }

    if (!createdOrder) {
      const generatedId = Math.floor(2050 + Math.random() * 8000);
      createdOrder = {
        id: `FE-${generatedId}`,
        numericId: generatedId,
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        name: cart[0]?.restaurant || "FoodieExpress Kitchen",
        items: cart.map(i => `${i.name} × ${i.qty}`).join(", "),
        itemsList: cart.map(i => ({ name: i.name, qty: i.qty, price: i.price })),
        total: `₹${totals.total.toLocaleString("en-IN")}`,
        totalAmount: totals.total,
        status: "Placed",
        deliveryAddress: deliveryAddress.trim(),
        paymentMethod,
        date: "Just now",
        orderedAt: new Date().toISOString(),
        etaMinutes: 18,
        driver: { name: "Ramesh Kumar", phone: "+91 98765 12345", rating: "4.9", vehicle: "Yamaha Aerox • KA 01 EQ 4920" }
      };
    }

    // Assign estimated delivery duration: randomly between 15 and 20 minutes (never less than 15 mins!)
    const deliveryEst = generateRandomDeliveryDuration();
    const orderCreatedAt = Date.now();
    createdOrder.orderedAt = new Date(orderCreatedAt).toISOString();
    createdOrder.etaMinutes = deliveryEst.minutes; // guaranteed 15 to 20 minutes
    createdOrder.estimatedDeliverySeconds = deliveryEst.totalSeconds; // 900 to 1200 seconds (never < 900s)
    createdOrder.stageSchedule = {
      confirmedAt: orderCreatedAt + Math.round(deliveryEst.totalSeconds * 0.10 * 1000),
      preparingAt: orderCreatedAt + Math.round(deliveryEst.totalSeconds * 0.35 * 1000),
      outForDeliveryAt: orderCreatedAt + Math.round(deliveryEst.totalSeconds * 0.70 * 1000),
      deliveredAt: orderCreatedAt + (deliveryEst.totalSeconds * 1000)
    };

    // Save exclusively to current user's isolated order list
    const userOrders = getLocalUserOrders();
    userOrders.unshift(createdOrder);
    saveLocalUserOrders(userOrders);

    // Also store into the central Admin Database list so Admin can see it immediately
    saveSystemOrder(createdOrder);

    // Write directly to Supabase Central Cloud Database (PostgreSQL)
    if (window.foodieSupabase && window.foodieSupabase.isConfigured()) {
      try {
        const isValidUuid = typeof user.id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id);
        const orderRow = {
          id: createdOrder.id,
          numeric_id: createdOrder.numericId,
          user_id: isValidUuid ? user.id : null,
          user_name: user.name,
          user_email: user.email,
          restaurant_name: createdOrder.name,
          items_summary: createdOrder.items,
          items_list: createdOrder.itemsList,
          total_amount: createdOrder.totalAmount,
          total_formatted: createdOrder.total,
          status: createdOrder.status,
          delivery_address: createdOrder.deliveryAddress,
          payment_method: createdOrder.paymentMethod,
          driver: createdOrder.driver,
          stage_schedule: createdOrder.stageSchedule,
          eta_minutes: createdOrder.etaMinutes,
          created_at: new Date().toISOString()
        };
        const { error: insErr } = await window.foodieSupabase.client.from("orders").insert([orderRow]);
        if (insErr) {
          console.error("Supabase order insert error:", insErr);
        } else {
          console.log("⚡ Order synced to Supabase Central Database in real time:", createdOrder.id);
        }
      } catch (err) {
        console.error("Supabase order insert exception:", err);
      }
    }

    // Save active tracking order for this user
    localStorage.setItem(`foodie_active_tracking_${user.id}`, JSON.stringify(createdOrder));

    // Clear current user's cart
    clearCart();

    // Trigger immediate check in automated delivery engine
    processDeliveryCycle();

    return createdOrder;
  }

  /* ── Automated On-Time Delivery Engine & Database Auto-Update ─────── */
  let deliveryEngineInterval = null;

  async function syncOrderStatusToBackend(numericId, backendStatus) {
    if (!isBackendOnline || !numericId) return;
    try {
      if (backendStatus === "DELIVERED") {
        await fetch(`${API_BASE}/orders/${numericId}/deliver`, {
          method: "PATCH",
          headers: { "X-User-Id": "3" }
        }).catch(() => null);
      }
      await fetch(`${API_BASE}/admin/orders/${numericId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-User-Id": "3",
          "Authorization": "Bearer demo_admin_jwt_token_2026_super_admin"
        },
        body: JSON.stringify({ status: backendStatus })
      }).catch(() => null);
    } catch (e) {
      console.warn("Backend order auto-update sync warning:", e);
    }
  }

  function advanceOrderInStorage(orderId, newStatus, etaMinutes = 0, isAutoDelivered = false) {
    let orderUpdated = null;

    // 1. Update in master Admin database
    try {
      const rawSystem = localStorage.getItem("foodie_all_system_orders");
      if (rawSystem) {
        const sysOrders = JSON.parse(rawSystem);
        const idx = sysOrders.findIndex(o => o.id === orderId || (o.numericId && o.numericId === Number(String(orderId).replace("FE-", ""))));
        if (idx !== -1) {
          const o = sysOrders[idx];
          o.status = formatStatus(newStatus);
          o.etaMinutes = etaMinutes;
          if (newStatus === "Delivered") {
            o.deliveredAt = o.deliveredAt || new Date().toISOString();
            if (isAutoDelivered) o.autoDeliveredOnTime = true;
          }
          sysOrders[idx] = o;
          orderUpdated = o;
          localStorage.setItem("foodie_all_system_orders", JSON.stringify(sysOrders));
        }
      }
    } catch (e) {
      console.error(e);
    }

    if (!orderUpdated) return null;

    // 2. Update in user's isolated orders
    if (orderUpdated.userId) {
      try {
        const userKey = `foodie_orders_${orderUpdated.userId}`;
        const rawUser = localStorage.getItem(userKey);
        if (rawUser) {
          const userOrders = JSON.parse(rawUser);
          const uIdx = userOrders.findIndex(o => o.id === orderId || o.numericId === orderUpdated.numericId);
          if (uIdx !== -1) {
            userOrders[uIdx] = { ...userOrders[uIdx], ...orderUpdated };
            localStorage.setItem(userKey, JSON.stringify(userOrders));
          }
        }
      } catch (e) {
        console.error(e);
      }
    }

    // 3. Update active live tracking if matched
    if (orderUpdated.userId) {
      try {
        const activeKey = `foodie_active_tracking_${orderUpdated.userId}`;
        const activeRaw = localStorage.getItem(activeKey);
        if (activeRaw) {
          const active = JSON.parse(activeRaw);
          if (active.id === orderId || active.numericId === orderUpdated.numericId) {
            localStorage.setItem(activeKey, JSON.stringify({ ...active, ...orderUpdated }));
          }
        }
      } catch (e) {
        console.error(e);
      }
    }

    // 4. Update backend database
    if (orderUpdated.numericId) {
      const backendStatus = String(newStatus).toUpperCase().replace(/ /g, "_");
      syncOrderStatusToBackend(orderUpdated.numericId, backendStatus);
    }

    // 5. Update Supabase Central Cloud Database
    if (window.foodieSupabase && window.foodieSupabase.isConfigured()) {
      try {
        const updates = {
          status: formatStatus(newStatus),
          eta_minutes: etaMinutes,
          ...(newStatus === "Delivered" ? { delivered_at: new Date().toISOString(), auto_delivered_on_time: isAutoDelivered } : {})
        };
        window.foodieSupabase.client.from("orders").update(updates).eq("id", orderUpdated.id).then(() => null).catch(() => null);
      } catch (e) {}
    }

    // 5. Notify all listeners (Admin live feed, Customer tracker, alerts)
    window.dispatchEvent(new CustomEvent("foodie-admin-orders-updated", { detail: [orderUpdated] }));
    window.dispatchEvent(new CustomEvent("foodie-tracking-updated", { detail: orderUpdated }));
    if (orderUpdated.status === "Delivered") {
      window.dispatchEvent(new CustomEvent("foodie-order-delivered", { detail: orderUpdated }));
    }

    return orderUpdated;
  }

  function processDeliveryCycle() {
    try {
      const raw = localStorage.getItem("foodie_all_system_orders");
      if (!raw) return;
      const allOrders = JSON.parse(raw);
      const now = Date.now();

      allOrders.forEach(o => {
        if (o.status === "Delivered" || o.status === "Cancelled") return;
        if (!o.orderedAt) return;

        const orderTime = new Date(o.orderedAt).getTime();
        const totalDurationMs = (o.stageSchedule && o.stageSchedule.deliveredAt)
          ? (o.stageSchedule.deliveredAt - orderTime)
          : ((o.estimatedDeliverySeconds || 1080) * 1000);

        const deliveredAt = (o.stageSchedule && o.stageSchedule.deliveredAt)
          ? o.stageSchedule.deliveredAt
          : (orderTime + totalDurationMs);
        const outForDeliveryAt = (o.stageSchedule && o.stageSchedule.outForDeliveryAt)
          ? o.stageSchedule.outForDeliveryAt
          : (orderTime + Math.round(totalDurationMs * 0.70));
        const preparingAt = (o.stageSchedule && o.stageSchedule.preparingAt)
          ? o.stageSchedule.preparingAt
          : (orderTime + Math.round(totalDurationMs * 0.35));
        const confirmedAt = (o.stageSchedule && o.stageSchedule.confirmedAt)
          ? o.stageSchedule.confirmedAt
          : (orderTime + Math.round(totalDurationMs * 0.10));

        let targetStatus = o.status;
        let targetEta = o.etaMinutes || 18;

        if (now >= deliveredAt) {
          targetStatus = "Delivered";
          targetEta = 0;
        } else if (now >= outForDeliveryAt) {
          targetStatus = "Out for delivery";
          targetEta = Math.max(1, Math.ceil((deliveredAt - now) / 60000));
        } else if (now >= preparingAt && (o.status === "Placed" || o.status === "Confirmed")) {
          targetStatus = "Preparing";
          targetEta = Math.max(1, Math.ceil((deliveredAt - now) / 60000));
        } else if (now >= confirmedAt && o.status === "Placed") {
          targetStatus = "Confirmed";
          targetEta = Math.max(1, Math.ceil((deliveredAt - now) / 60000));
        } else {
          // Still placed, never less than 15 minutes!
          targetEta = Math.max(15, Math.ceil((deliveredAt - now) / 60000));
        }

        if (targetStatus !== o.status) {
          advanceOrderInStorage(o.id, targetStatus, targetEta, targetStatus === "Delivered");
        }
      });
    } catch (e) {
      console.error("Delivery cycle processing error:", e);
    }
  }

  function startAutoDeliveryEngine() {
    if (deliveryEngineInterval) return;
    deliveryEngineInterval = setInterval(processDeliveryCycle, 1000);
  }

  function fastForwardDelivery(orderId) {
    const raw = localStorage.getItem("foodie_all_system_orders");
    if (!raw) return null;
    const all = JSON.parse(raw);
    const target = all.find(o => o.id === orderId || (o.numericId && o.numericId === Number(String(orderId).replace("FE-", ""))));
    if (target) {
      return advanceOrderInStorage(target.id, "Delivered", 0, true);
    }
    return null;
  }

  function fastTrackDelivery(orderId, demoSeconds = 25) {
    const raw = localStorage.getItem("foodie_all_system_orders");
    if (!raw) return null;
    const all = JSON.parse(raw);
    const target = all.find(o => o.id === orderId || (o.numericId && o.numericId === Number(String(orderId).replace("FE-", ""))));
    if (!target) return null;

    const now = Date.now();
    target.stageSchedule = {
      confirmedAt: now + Math.round(demoSeconds * 0.15 * 1000),
      preparingAt: now + Math.round(demoSeconds * 0.40 * 1000),
      outForDeliveryAt: now + Math.round(demoSeconds * 0.70 * 1000),
      deliveredAt: now + (demoSeconds * 1000)
    };
    target.estimatedDeliverySeconds = demoSeconds;
    target.fastTrackDemo = true;
    localStorage.setItem("foodie_all_system_orders", JSON.stringify(all));
    advanceOrderInStorage(target.id, target.status, target.etaMinutes, false);
    return target;
  }

  startAutoDeliveryEngine();


  function getActiveTrackingOrder() {
    const user = getCurrentUser();
    if (!user) return null;
    try {
      const raw = localStorage.getItem(`foodie_active_tracking_${user.id}`);
      if (raw) return JSON.parse(raw);
    } catch {}
    const orders = getLocalUserOrders();
    return orders.find(o => o.status !== "Delivered" && o.status !== "Cancelled") || orders[0] || null;
  }

  async function cancelOrder(orderId) {
    const user = getCurrentUser();
    if (!user) throw new Error("Not authorized");
    const numeric = Number(String(orderId).replace("FE-", ""));

    if (isBackendOnline && numeric) {
      try {
        const headers = { "X-User-Id": String(user.id) };
        if (user.token) headers["Authorization"] = `Bearer ${user.token}`;
        await fetch(`${API_BASE}/orders/${numeric}/cancel`, { method: "PATCH", headers });
      } catch (e) {
        console.warn("Backend cancel error", e);
      }
    }

    const orders = getLocalUserOrders();
    const target = orders.find(o => o.id === orderId || o.numericId === numeric);
    if (target) {
      target.status = "Cancelled";
      target.etaMinutes = 0;
      saveLocalUserOrders(orders);
      saveSystemOrder(target);

      const activeKey = `foodie_active_tracking_${user.id}`;
      const active = getActiveTrackingOrder();
      if (active && (active.id === orderId || active.numericId === numeric)) {
        active.status = "Cancelled";
        localStorage.setItem(activeKey, JSON.stringify(active));
      }
      window.dispatchEvent(new CustomEvent("foodie-tracking-updated", { detail: target }));
      return { success: true };
    }
    return { success: false, message: "Order not found" };
  }

  /* ── Administrator API & Database Controls ────────────────────────── */
  async function adminGetUsers() {
    const user = getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      throw new Error("Access Denied: Only administrators have permission to view all registered users.");
    }

    // 1. Supabase Central Cloud Database: Read all profiles & compute real-time order statistics
    if (window.foodieSupabase && window.foodieSupabase.isConfigured()) {
      try {
        const { data: profiles, error: pErr } = await window.foodieSupabase.client
          .from("profiles")
          .select("*")
          .order("created_at", { ascending: false });

        const { data: allOrders } = await window.foodieSupabase.client
          .from("orders")
          .select("user_id, user_email, total_amount, status");

        if (!pErr && profiles && profiles.length) {
          const ordersList = allOrders || [];
          return profiles.map(p => {
            const uOrders = ordersList.filter(o => o.user_id === p.id || (o.user_email && o.user_email.toLowerCase() === p.email.toLowerCase()));
            const totalSpent = uOrders
              .filter(o => o.status !== "Cancelled")
              .reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);
            return {
              id: p.id,
              name: p.name,
              email: p.email,
              role: p.role || "CUSTOMER",
              createdAt: p.created_at,
              orderCount: uOrders.length,
              totalSpent: totalSpent
            };
          });
        }
      } catch (err) {
        console.warn("Supabase adminGetUsers fallback to local:", err);
      }
    }

    if (isBackendOnline) {
      try {
        const headers = { "X-User-Id": String(user.id) };
        if (user.token) headers["Authorization"] = `Bearer ${user.token}`;
        const res = await fetch(`${API_BASE}/admin/users`, { headers });
        if (res.ok) {
          return await res.json();
        }
      } catch (e) {
        console.warn("Backend admin users fetch error, fallback to system registry", e);
      }
    }

    // Offline Demo Fallback: compile users + order analytics
    const registered = JSON.parse(localStorage.getItem("foodie_registered_users") || "[]");
    const systemOrders = JSON.parse(localStorage.getItem("foodie_all_system_orders") || "[]");

    const allUsers = [...DEMO_ACCOUNTS];
    registered.forEach(r => {
      if (!allUsers.some(u => u.email.toLowerCase() === r.email.toLowerCase())) {
        allUsers.push({
          id: r.id,
          name: r.name,
          email: r.email,
          role: r.role || "CUSTOMER",
          createdAt: r.createdAt || new Date().toISOString()
        });
      }
    });

    return allUsers.map(u => {
      const uOrders = systemOrders.filter(o => o.userId === u.id || (o.userEmail && o.userEmail.toLowerCase() === u.email.toLowerCase()));
      const totalSpent = uOrders
        .filter(o => o.status !== "Cancelled")
        .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role || "CUSTOMER",
        createdAt: u.createdAt || "2026-09-01T10:00:00",
        orderCount: uOrders.length,
        totalSpent: totalSpent
      };
    });
  }

  async function adminGetOrders() {
    const user = getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      throw new Error("Access Denied: Only administrators have permission to view all system orders.");
    }

    // 1. Supabase Central Cloud Database: Query all orders in descending order
    if (window.foodieSupabase && window.foodieSupabase.isConfigured()) {
      try {
        const { data, error } = await window.foodieSupabase.client
          .from("orders")
          .select("*")
          .order("created_at", { ascending: false });

        if (!error && data) {
          const list = data.map(mapSupabaseOrder);
          localStorage.setItem("foodie_all_system_orders", JSON.stringify(list));
          return list;
        }
      } catch (err) {
        console.warn("Supabase adminGetOrders fallback to local:", err);
      }
    }

    if (isBackendOnline) {
      try {
        const headers = { "X-User-Id": String(user.id) };
        if (user.token) headers["Authorization"] = `Bearer ${user.token}`;
        const res = await fetch(`${API_BASE}/admin/orders`, { headers });
        if (res.ok) {
          const rawData = await res.json();
          const serverOrders = rawData.orders || rawData;
          const list = serverOrders.map(o => ({
            id: o.orderId || (o._id ? `FE-${String(o._id).slice(-4)}` : `FE-${o.id}`),
            _id: o._id,
            numericId: o.id || (o.orderId ? Number(o.orderId.replace(/\D/g, "")) : 2050),
            userId: o.user || o.userId,
            userName: o.customerName || o.userName || "Customer",
            userEmail: o.customerEmail || o.userEmail || "",
            name: o.items && o.items[0]?.name ? o.items[0].name.split(" ")[0] + " Kitchen" : "FoodieExpress Kitchen",
            items: o.itemsSummary || (o.items ? o.items.map(it => `${it.name} × ${it.quantity || it.qty}`).join(", ") : "Items"),
            itemsList: o.items ? o.items.map(it => ({ name: it.name, qty: it.quantity || it.qty, price: it.price || it.unitPrice })) : [],
            total: `₹${Number(o.totalAmount).toLocaleString("en-IN")}`,
            totalAmount: Number(o.totalAmount),
            status: formatStatus(o.orderStatus || o.status),
            deliveryAddress: o.deliveryAddress,
            date: formatOrderDate(o.orderedAt),
            orderedAt: o.orderedAt
          }));
          localStorage.setItem("foodie_all_system_orders", JSON.stringify(list));
          return list;
        }
      } catch (e) {
        console.warn("Backend admin orders fetch error, fallback to shared orders", e);
      }
    }

    return JSON.parse(localStorage.getItem("foodie_all_system_orders") || "[]");
  }

  async function adminUpdateOrderStatus(orderId, newStatus) {
    const user = getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      throw new Error("Access Denied: Administrator role required.");
    }
    const numeric = Number(String(orderId).replace("FE-", ""));
    const backendStatus = formatStatus(newStatus);

    if (isBackendOnline) {
      try {
        const headers = {
          "Content-Type": "application/json",
          "X-User-Id": String(user.id)
        };
        if (user.token) headers["Authorization"] = `Bearer ${user.token}`;
        await fetch(`${API_BASE}/admin/orders/${orderId}/status`, {
          method: "PATCH",
          headers,
          body: JSON.stringify({ status: backendStatus })
        });
      } catch (e) {
        console.warn("Backend admin status update failed, updating locally", e);
      }
    }

    // Update in shared system orders
    const raw = localStorage.getItem("foodie_all_system_orders");
    const list = raw ? JSON.parse(raw) : [];
    const target = list.find(o => o.id === orderId || o.numericId === numeric);
    if (target) {
      target.status = formatStatus(newStatus);
      if (target.status === "Delivered" || target.status === "Cancelled") {
        target.etaMinutes = 0;
      }
      localStorage.setItem("foodie_all_system_orders", JSON.stringify(list));

      // Update directly in Supabase Central Cloud Database
      if (window.foodieSupabase && window.foodieSupabase.isConfigured()) {
        try {
          const updates = {
            status: target.status,
            eta_minutes: target.etaMinutes,
            ...(target.status === "Delivered" ? { delivered_at: new Date().toISOString() } : {})
          };
          await window.foodieSupabase.client.from("orders").update(updates).eq("id", target.id);
          console.log(`⚡ Supabase: Updated order ${target.id} status to ${target.status}`);
        } catch (err) {
          console.error("Supabase order status update error:", err);
        }
      }

      // Also update in user's isolated orders and active live tracker if userId exists
      if (target.userId) {
        const userKey = `foodie_orders_${target.userId}`;
        const userRaw = localStorage.getItem(userKey);
        if (userRaw) {
          const uOrders = JSON.parse(userRaw);
          const uTarget = uOrders.find(o => o.id === orderId || o.numericId === numeric);
          if (uTarget) {
            uTarget.status = target.status;
            uTarget.etaMinutes = target.etaMinutes;
            localStorage.setItem(userKey, JSON.stringify(uOrders));
          }
        }
        localStorage.setItem(`foodie_active_tracking_${target.userId}`, JSON.stringify(target));
      }

      window.dispatchEvent(new CustomEvent("foodie-admin-orders-updated", { detail: list }));
      window.dispatchEvent(new CustomEvent("foodie-tracking-updated", { detail: target }));
      return { success: true, order: target };
    }
    return { success: false, message: "Order not found" };
  }

  async function adminGetStats() {
    const user = getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      throw new Error("Access Denied: Administrator role required.");
    }

    if (isBackendOnline) {
      try {
        const headers = { "X-User-Id": String(user.id) };
        if (user.token) headers["Authorization"] = `Bearer ${user.token}`;
        const res = await fetch(`${API_BASE}/admin/stats`, { headers });
        if (res.ok) {
          return await res.json();
        }
      } catch (e) {
        console.warn("Backend admin stats error, computing locally", e);
      }
    }

    const users = await adminGetUsers();
    const orders = await adminGetOrders();
    const totalUsers = users.length;
    const totalOrders = orders.length;
    const totalRevenue = orders
      .filter(o => o.status !== "Cancelled")
      .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
    const activeOrders = orders.filter(o => o.status !== "Delivered" && o.status !== "Cancelled").length;

    return { totalUsers, totalOrders, totalRevenue, activeOrders };
  }

  async function adminDeleteOrder(orderId) {
    const user = getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      throw new Error("Access Denied: Administrator role required.");
    }
    if (isBackendOnline) {
      try {
        const headers = { "X-User-Id": String(user.id) };
        if (user.token) headers["Authorization"] = `Bearer ${user.token}`;
        await fetch(`${API_BASE}/admin/orders/${orderId}`, { method: "DELETE", headers });
      } catch (e) {
        console.warn("Backend admin delete order failed", e);
      }
    }
    if (window.foodieSupabase && window.foodieSupabase.isConfigured()) {
      try {
        await window.foodieSupabase.client.from("orders").delete().eq("id", orderId);
        console.log(`⚡ Supabase: Deleted order ${orderId}`);
      } catch (err) {
        console.error("Supabase delete order error:", err);
      }
    }
    const raw = localStorage.getItem("foodie_all_system_orders");
    if (raw) {
      const filtered = JSON.parse(raw).filter(o => o.id !== orderId);
      localStorage.setItem("foodie_all_system_orders", JSON.stringify(filtered));
      window.dispatchEvent(new CustomEvent("foodie-admin-orders-updated", { detail: filtered }));
    }
    return { success: true };
  }

  async function adminUpdateUser(userId, updates) {
    const user = getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      throw new Error("Access Denied: Administrator role required.");
    }
    if (isBackendOnline) {
      try {
        const headers = { "Content-Type": "application/json", "X-User-Id": String(user.id) };
        if (user.token) headers["Authorization"] = `Bearer ${user.token}`;
        const newRole = updates.role || (updates.isAdmin ? "ADMIN" : "CUSTOMER");
        await fetch(`${API_BASE}/admin/users/${userId}/role`, {
          method: "PATCH",
          headers,
          body: JSON.stringify({ role: newRole })
        });
      } catch (e) {
        console.warn("Backend update user error", e);
      }
    }
    if (window.foodieSupabase && window.foodieSupabase.isConfigured()) {
      try {
        await window.foodieSupabase.client.from("profiles").update(updates).eq("id", userId);
        console.log(`⚡ Supabase: Updated user ${userId}`);
      } catch (err) {
        console.error("Supabase update user error:", err);
      }
    }
    window.dispatchEvent(new CustomEvent("foodie-admin-users-updated", { detail: { userId, updates } }));
    return { success: true };
  }

  /* ── Admin Food Catalog Operations (MongoDB Atlas) ───────────────── */
  async function adminGetFoods() {
    try {
      const res = await fetch(`${API_BASE}/foods`);
      if (res.ok) {
        const data = await res.json();
        return data.foods || [];
      }
    } catch (e) {
      console.warn("Failed to fetch foods from backend", e);
    }
    return [];
  }

  async function adminAddFood(foodData) {
    const user = getCurrentUser();
    if (!user || user.role !== "ADMIN") throw new Error("Administrator privileges required.");
    const headers = { "Content-Type": "application/json", "X-User-Id": String(user.id) };
    if (user.token) headers["Authorization"] = `Bearer ${user.token}`;
    const res = await fetch(`${API_BASE}/admin/foods`, {
      method: "POST",
      headers,
      body: JSON.stringify(foodData)
    });
    return await res.json();
  }

  async function adminUpdateFood(foodId, foodData) {
    const user = getCurrentUser();
    if (!user || user.role !== "ADMIN") throw new Error("Administrator privileges required.");
    const headers = { "Content-Type": "application/json", "X-User-Id": String(user.id) };
    if (user.token) headers["Authorization"] = `Bearer ${user.token}`;
    const res = await fetch(`${API_BASE}/admin/foods/${foodId}`, {
      method: "PUT",
      headers,
      body: JSON.stringify(foodData)
    });
    return await res.json();
  }

  async function adminDeleteFood(foodId) {
    const user = getCurrentUser();
    if (!user || user.role !== "ADMIN") throw new Error("Administrator privileges required.");
    const headers = { "X-User-Id": String(user.id) };
    if (user.token) headers["Authorization"] = `Bearer ${user.token}`;
    const res = await fetch(`${API_BASE}/admin/foods/${foodId}`, {
      method: "DELETE",
      headers
    });
    return await res.json();
  }

  /* ── Socket.IO Dynamic Synchronizers ─────────────────────────────── */
  function handleIncomingOrder(order) {
    const raw = localStorage.getItem("foodie_all_system_orders");
    const list = raw ? JSON.parse(raw) : [];
    const formatted = {
      id: order.orderId || (order._id ? `FE-${String(order._id).slice(-4)}` : `FE-${order.id}`),
      _id: order._id,
      userId: order.user || order.userId,
      userName: order.customerName || "Customer",
      userEmail: order.customerEmail || "",
      name: order.items && order.items[0]?.name ? order.items[0].name.split(" ")[0] + " Kitchen" : "FoodieExpress Kitchen",
      items: order.itemsSummary || (order.items ? order.items.map(it => `${it.name} × ${it.quantity || it.qty}`).join(", ") : "Items"),
      itemsList: order.items ? order.items.map(it => ({ name: it.name, qty: it.quantity || it.qty, price: it.price || it.unitPrice })) : [],
      total: `₹${Number(order.totalAmount).toLocaleString("en-IN")}`,
      totalAmount: Number(order.totalAmount),
      status: formatStatus(order.orderStatus || order.status),
      deliveryAddress: order.deliveryAddress,
      date: formatOrderDate(order.orderedAt),
      orderedAt: order.orderedAt
    };
    if (!list.some(o => o.id === formatted.id)) {
      list.unshift(formatted);
      localStorage.setItem("foodie_all_system_orders", JSON.stringify(list));
    }
  }

  function handleOrderUpdate(order) {
    const raw = localStorage.getItem("foodie_all_system_orders");
    if (raw) {
      const list = JSON.parse(raw);
      const ordId = order.orderId || (order._id ? `FE-${String(order._id).slice(-4)}` : `FE-${order.id}`);
      const idx = list.findIndex(o => o.id === ordId || o._id === order._id);
      if (idx !== -1) {
        list[idx].status = formatStatus(order.orderStatus || order.status);
        list[idx].etaMinutes = order.etaMinutes;
        localStorage.setItem("foodie_all_system_orders", JSON.stringify(list));
      }
    }
    const curUser = getCurrentUser();
    if (curUser && (curUser.id === order.user || curUser.id === order.userId)) {
      localStorage.setItem(`foodie_active_tracking_${curUser.id}`, JSON.stringify(order));
    }
  }

  // Periodic heartbeat
  probeBackend();
  setInterval(probeBackend, 15000);

  // Expose API
  window.foodieApi = {
    API_BASE,
    DEMO_ACCOUNTS,
    isOnline: () => isBackendOnline,
    probeBackend,
    getCurrentUser,
    setCurrentUser,
    isAdmin,
    getAuthToken,
    logout,
    switchUser,
    login,
    register,
    getCart,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    getCartTotals,
    getOrders,
    createOrder,
    cancelOrder,
    getActiveTrackingOrder,
    fastForwardDelivery,
    fastTrackDelivery,
    generateRandomDeliveryDuration,
    startAutoDeliveryEngine,
    // Admin functions
    adminGetUsers,
    adminGetOrders,
    adminUpdateOrderStatus,
    adminDeleteOrder,
    adminUpdateUser,
    adminGetStats,
    // Food Catalog operations
    adminGetFoods,
    adminAddFood,
    adminUpdateFood,
    adminDeleteFood,
    // Real-time synchronization hooks
    handleIncomingOrder,
    handleOrderUpdate
  };
})();
