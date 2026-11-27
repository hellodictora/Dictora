export function readReturnDestination() {
  try {
    return sessionStorage.getItem("encore-return");
  } catch {
    return null;
  }
}
export function clearReturnDestination() {
  try {
    sessionStorage.removeItem("encore-return");
  } catch {
    /* Privacy settings may disable storage. */
  }
}
export function saveReturnDestination(value: string) {
  try {
    sessionStorage.setItem("encore-return", value);
  } catch {
    /* Callback URL remains the fallback. */
  }
}
