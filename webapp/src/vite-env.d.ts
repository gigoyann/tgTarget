/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp: {
        initData: string;
        initDataUnsafe?: { user?: import('./types').TelegramWebAppUser };
        initDataUnsafe?: { user?: TelegramWebAppUser };
        ready: () => void;
        expand: () => void;
        close: () => void;
        showAlert: (msg: string) => void;
      };
    };
  }
}

export {};
