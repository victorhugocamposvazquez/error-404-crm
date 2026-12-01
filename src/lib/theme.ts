// Tema de la interfaz. El valor vive en <html data-theme> y se recuerda en el navegador.

export type Theme = "dark" | "light";

export const THEME_STORAGE_KEY = "error404_theme";

export function currentTheme(): Theme {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // sin almacenamiento: el tema dura lo que la sesión
  }
}

/** Se ejecuta antes de pintar para no mostrar un destello del tema contrario. */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}})()`;
