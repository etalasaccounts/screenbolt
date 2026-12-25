import { createFileRoute, Outlet, useMatchRoute } from '@tanstack/react-router'

import hill from '#/shared/ui/images/hill.jpg?w=960;1800&format=avif;webp&as=picture'
import woman from '#/shared/ui/images/woman.webp?w=960;1800&format=avif;webp&as=picture'
import { PhotoPage } from '#/shared/ui/photo-page.tsx'

export const Route = createFileRoute('/_auth')({ component: AuthLayout })

function AuthLayout() {
  const isLogin = Boolean(useMatchRoute()({ to: '/login' }))

  return (
    <PhotoPage
      photo={isLogin ? woman : hill}
      photoClassName={isLogin ? 'object-[36%_50%]' : 'object-[50%_60%]'}
      shade={
        isLogin ? (
          <>
            <div className="absolute inset-0 bg-linear-to-b from-[rgb(4_24_42/.4)] to-[rgb(4_24_42/.05)] to-45%" />
            <div className="absolute inset-x-0 bottom-0 h-[46%] bg-linear-to-b from-transparent via-white/50 via-45% to-white to-92%" />
          </>
        ) : (
          <div className="absolute inset-0 bg-linear-to-b from-[rgb(4_24_42/.28)] to-transparent to-30%" />
        )
      }
      footer={
        <footer
          className={`relative flex justify-center gap-5 pb-6 text-sm underline-offset-2 [&_a:hover]:underline ${isLogin ? 'text-ash' : 'text-white'}`}
        >
          <a href="/terms">Terms</a>
          <a href="/privacy">Privacy</a>
        </footer>
      }
    >
      <Outlet />
    </PhotoPage>
  )
}
