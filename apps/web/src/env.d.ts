/// <reference types="vite/client" />

// Public build settings. .env.example explains each one.
interface ImportMetaEnv {
  readonly VITE_UMAMI_WEBSITE_ID?: string
}

// vite-imagetools transforms images at build time. This describes the import query we use.
declare module '*&as=picture' {
  const picture: import('#/shared/ui/picture.tsx').PictureSource
  export default picture
}
