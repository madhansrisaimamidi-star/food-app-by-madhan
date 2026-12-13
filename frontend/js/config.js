/**
 * FoodieExpress Global Cloud & Backend Configuration
 * Seamlessly connects the frontend to the Node.js Express & MongoDB Atlas backend
 * and establishes Socket.IO real-time WebSocket communication.
 */
(() => {
  const host = window.location.hostname;
  const isLocal = host === "localhost" || host === "127.0.0.1";
  const isRenderHost = host.endsWith(".onrender.com");

  const defaultOrigin = isLocal
    ? "http://localhost:5000"
    : isRenderHost
      ? window.location.origin
      : (localStorage.getItem("foodie_socket_url") || "https://foodie-express-backend.onrender.com");

  window.FOODIE_CONFIG = {
    // Production or local backend API URL
    API_BASE: isLocal
      ? "http://localhost:5000/api"
      : isRenderHost
        ? `${window.location.origin}/api`
        : (localStorage.getItem("foodie_api_base") || `${defaultOrigin}/api`),

    // Socket.IO Real-time server URL
    SOCKET_URL: defaultOrigin,
  };
})();
