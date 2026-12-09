export type Theme = "dark" | "light";

const STORAGE_KEY = "yui-studyclub:theme";

export function isTheme(value: unknown): value is Theme {
  return value === "dark" || value === "light";
}

export function getStoredTheme(): Theme {
  if (typeof window === "undefined") return "dark";
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return isTheme(value) ? value : "dark";
  } catch {
    return "dark";
  }
}

/** ใช้ธีมเลยทั้งเอกสารและจำค่าไว้ในเครื่อง */
export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", theme === "light" ? "#ffffff" : "#000000");
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* localStorage ไม่พร้อมใช้งาน */
  }
}

/** สคริปต์ฝังหัวเว็บ: ตั้งธีมจากค่าที่จำไว้ก่อนหน้าจอแรกจะวาด กันภาพกระพริบ */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('${STORAGE_KEY}');if(t!=='light'&&t!=='dark')t='dark';document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',t==='light'?'#ffffff':'#000000');}catch(e){document.documentElement.dataset.theme='dark';}})();`;
