// Configuration of architecture B.
//
// The frontend knows one thing only: the address of our own API. It holds no
// key at all. The database address and password are environment variables of
// the Java backend and never reach the browser.
//
// The same files run in two places. Opened from localhost, the page calls the
// backend on the developer's machine. Opened from the static host, it calls
// the hosted backend. Both addresses are public values.
const LOCAL_API = "http://localhost:8080";
const HOSTED_API = "https://task-manager-backend-1jw4.onrender.com";

export const API_BASE_URL = location.hostname === "localhost" ? LOCAL_API : HOSTED_API;
