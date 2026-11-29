/**
 * FoodieExpress Global Cloud & Backend Configuration
 * Seamlessly connects the frontend to the Node.js Express & MongoDB Atlas backend
 * and establishes Socket.IO real-time WebSocket communication.
 */
window.FOODIE_CONFIG = {
  // Production or local backend API URL
  API_BASE:
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
      ? "http://localhost:5000/api"
      : (localStorage.getItem("foodie_api_base") || "http://localhost:5000/api"),

  // Socket.IO Real-time server URL
  SOCKET_URL:
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
      ? "http://localhost:5000"
      : (localStorage.getItem("foodie_socket_url") || "http://localhost:5000"),
};
