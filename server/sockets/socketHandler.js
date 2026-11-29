/**
 * Socket.IO Real-Time Synchronization Engine
 * Handles bidirectional live WebSocket communication between:
 * - Customers placing orders and tracking deliveries
 * - Admin/Host receiving instant order alerts and dispatching status updates
 */

const setupSocket = (io) => {
  io.on("connection", (socket) => {
    console.log(`⚡ [Socket.IO] New client connected: ${socket.id}`);

    // Join user-specific room for targeted order updates
    socket.on("join_user", (userId) => {
      if (userId) {
        socket.join(`user_${userId}`);
        console.log(`👤 [Socket.IO] User ${userId} joined room user_${userId}`);
      }
    });

    // Join admin room
    socket.on("join_admin", () => {
      socket.join("admin_room");
      console.log(`🛡️ [Socket.IO] Admin joined admin_room: ${socket.id}`);
    });

    // Live order tracking listener
    socket.on("track_order", (orderId) => {
      socket.join(`order_${orderId}`);
      console.log(`🛵 [Socket.IO] Client tracking order room order_${orderId}`);
    });

    socket.on("disconnect", (reason) => {
      console.log(`🔌 [Socket.IO] Client disconnected: ${socket.id} (${reason})`);
    });
  });
};

module.exports = setupSocket;
