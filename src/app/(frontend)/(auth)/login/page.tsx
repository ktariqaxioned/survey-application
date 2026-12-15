import { AuthForm } from '@/components/AuthForm'

export const metadata = { title: 'Log in' }

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string }>
}) {
  const { registered } = await searchParams
  return (
    <AuthForm
      mode="login"
      notice={registered === '1' ? 'Account created. Sign in to continue.' : undefined}
    />
  )
}
