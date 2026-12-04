/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_APP_NAME?: string
  readonly VITE_DEMO_STARTING_CREDITS?: string
  readonly VITE_DEMO_HOURLY_RATE?: string
  readonly VITE_DEMO_TIME_MULTIPLIER?: string
}
interface ImportMeta {
  readonly env: ImportMetaEnv
}
