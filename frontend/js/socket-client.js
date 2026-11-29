/**
 * FoodieExpress Socket.IO Client
 * Bidirectional Real-Time Synchronization between Customer and Admin across devices.
 * Ensures orders, statuses, and food catalog changes reflect instantly without page refresh.
 */
(() => {
  let socket = null;
  let isConnected = false;

  function initSocket() {
    if (typeof io === "undefined") {
      console.warn("⚠️ Socket.IO library not loaded. Real-time updates via Socket.IO will be unavailable.");
      return;
    }

    const socketUrl = (window.FOODIE_CONFIG && window.FOODIE_CONFIG.SOCKET_URL) || "http://localhost:5000";

    try {
      socket = io(socketUrl, {
        transports: ["websocket", "polling"],
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 2000,
      });

      socket.on("connect", () => {
        isConnected = true;
        console.log(`⚡ [Socket.IO] Connected to backend real-time server: ${socketUrl} (ID: ${socket.id})`);

        // Check current user and join respective rooms
        const currentUser = window.foodieApi ? window.foodieApi.getCurrentUser() : null;
        if (currentUser && currentUser.id) {
          socket.emit("join_user", currentUser.id);
          if (currentUser.role === "ADMIN") {
            socket.emit("join_admin");
          }
        }

        window.dispatchEvent(new CustomEvent("foodie-socket-status", { detail: { connected: true, id: socket.id } }));
      });

      socket.on("disconnect", (reason) => {
        isConnected = false;
        console.log(`🔌 [Socket.IO] Disconnected from real-time server: ${reason}`);
        window.dispatchEvent(new CustomEvent("foodie-socket-status", { detail: { connected: false, reason } }));
      });

      socket.on("connect_error", (err) => {
        isConnected = false;
        console.warn(`⚠️ [Socket.IO] Connection error:`, err.message);
      });

      // ── Real-Time Order Events ─────────────────────────────
      socket.on("order:created", (order) => {
        console.log("⚡ [Socket.IO] New Order Created in MongoDB:", order.orderId || order.id);

        // Update local system orders cache
        if (window.foodieApi && window.foodieApi.handleIncomingOrder) {
          window.foodieApi.handleIncomingOrder(order);
        }

        window.dispatchEvent(new CustomEvent("foodie-order-created", { detail: order }));
        window.dispatchEvent(new CustomEvent("foodie-admin-orders-updated", { detail: [order] }));
      });

      socket.on("order:updated", (order) => {
        console.log("⚡ [Socket.IO] Order Status Updated:", order.orderId || order.id, "->", order.orderStatus || order.status);

        if (window.foodieApi && window.foodieApi.handleOrderUpdate) {
          window.foodieApi.handleOrderUpdate(order);
        }

        window.dispatchEvent(new CustomEvent("foodie-tracking-updated", { detail: order }));
        window.dispatchEvent(new CustomEvent("foodie-admin-orders-updated", { detail: [order] }));
      });

      socket.on("order:delivered", (order) => {
        console.log("⚡ [Socket.IO] Ding Dong! Order Delivered:", order.orderId || order.id);
        window.dispatchEvent(new CustomEvent("foodie-order-delivered", { detail: order }));
      });

      socket.on("order:deleted", (data) => {
        console.log("⚡ [Socket.IO] Order Deleted:", data);
        window.dispatchEvent(new CustomEvent("foodie-order-deleted", { detail: data }));
        window.dispatchEvent(new CustomEvent("foodie-admin-orders-updated", { detail: [] }));
      });

      // ── Real-Time Food Catalog Events ──────────────────────
      socket.on("food:created", (food) => {
        console.log("⚡ [Socket.IO] Food Item Added:", food.name);
        window.dispatchEvent(new CustomEvent("foodie-food-updated", { detail: food }));
      });

      socket.on("food:updated", (food) => {
        console.log("⚡ [Socket.IO] Food Item Updated:", food.name);
        window.dispatchEvent(new CustomEvent("foodie-food-updated", { detail: food }));
      });

      socket.on("food:deleted", (data) => {
        console.log("⚡ [Socket.IO] Food Item Deleted:", data);
        window.dispatchEvent(new CustomEvent("foodie-food-deleted", { detail: data }));
      });

    } catch (e) {
      console.warn("Socket.IO initialization error:", e);
    }
  }

  // Expose Socket client helper
  window.foodieSocket = {
    init: initSocket,
    getSocket: () => socket,
    isConnected: () => isConnected,
    joinUser: (userId) => {
      if (socket && isConnected && userId) socket.emit("join_user", userId);
    },
    joinAdmin: () => {
      if (socket && isConnected) socket.emit("join_admin");
    },
    trackOrder: (orderId) => {
      if (socket && isConnected && orderId) socket.emit("track_order", orderId);
    },
  };

  // Auto-init on page load
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSocket);
  } else {
    initSocket();
  }
})();
