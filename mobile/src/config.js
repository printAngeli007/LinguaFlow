// Change this value when switching between AWS and local development.
// Android Emulator: http://10.0.2.2:8000/api
// Physical phone + local backend: http://YOUR_PC_LAN_IP:8000/api
// AWS demo: http://13.51.70.173/api
export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || "http://13.51.70.173/api").replace(/\/$/, "");
export const WEB_APP_URL = "http://13.51.70.173";
