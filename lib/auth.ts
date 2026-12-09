const PASSWORD_KEY = "yui:password";
const UNLOCK_KEY = "yui:unlocked";

/** รหัสผ่านถูกเก็บใน sessionStorage เท่านั้น (ปิดแท็บ = ลืม) */
export function getPassword(): string | null {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(PASSWORD_KEY);
}

export function isUnlocked(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.sessionStorage.getItem(UNLOCK_KEY) === "1" && Boolean(getPassword())
  );
}

export function saveAuth(password: string): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(PASSWORD_KEY, password);
  window.sessionStorage.setItem(UNLOCK_KEY, "1");
}

export function clearAuth(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(PASSWORD_KEY);
  window.sessionStorage.removeItem(UNLOCK_KEY);
}
