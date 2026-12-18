import { AuthForm } from '@/components/AuthForm'
import { isMicrosoftLoginOffered, microsoftLoginErrorMessage } from '@/lib/auth/microsoft'

export const metadata = { title: 'Log in | KTL Excellence Hub' }

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string; error?: string }>
}) {
  const { registered, error } = await searchParams
  return (
    <AuthForm
      mode="login"
      notice={registered === '1' ? 'Account created. Sign in to continue.' : undefined}
      alert={microsoftLoginErrorMessage(error)}
      microsoftEnabled={isMicrosoftLoginOffered()}
    />
  )
}
