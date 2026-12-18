import Link from 'next/link'
import { redirect } from 'next/navigation'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { homeForRole } from '@/lib/auth/homeForRole'

export default async function HomePage() {
  const user = await getCurrentUser()
  if (user) redirect(homeForRole(user.role))

  return (
    <div className="hub">
      <a className="hub-skip" href="#home-content">
        Skip to content
      </a>
      <header className="hub-masthead hub-masthead-solo">
        <Link href="/" className="hub-brand">
          <span>KTL Excellence Hub</span>
          <span className="hub-brand-credit">
            Powered by <strong>Galderma</strong>
          </span>
        </Link>
      </header>
      <main className="hub-auth-main" id="home-content">
        <section className="hub-auth-panel">
          <p className="hub-kicker">Welcome</p>
          <h1>Get started</h1>
          <p className="hub-muted">
            Log in or create an account to access KTL profiles and market overview.
          </p>
          <div className="hub-auth-form">
            <Link className="hub-button hub-auth-full" href="/register">
              Create account
            </Link>
            <Link className="hub-button hub-button-outline hub-auth-full" href="/login">
              Log in
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}
