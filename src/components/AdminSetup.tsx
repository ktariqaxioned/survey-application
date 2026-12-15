export function AdminSetup() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
      <h1 className="text-3xl font-semibold tracking-tight">Set up the admin account</h1>
      <p className="mt-4 text-slate-600">
        The first administrator must be created with the local bootstrap command. Public
        registration always creates normal user accounts.
      </p>
      <ol className="mt-6 list-decimal space-y-2 pl-5 text-slate-700">
        <li>
          Set <code className="rounded bg-slate-100 px-1.5 py-0.5 text-sm">BOOTSTRAP_SECRET</code>,{' '}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-sm">BOOTSTRAP_ADMIN_EMAIL</code>,{' '}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-sm">BOOTSTRAP_ADMIN_NAME</code>, and{' '}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-sm">BOOTSTRAP_ADMIN_PASSWORD</code>{' '}
          in your environment.
        </li>
        <li>
          Run <code className="rounded bg-slate-100 px-1.5 py-0.5 text-sm">pnpm bootstrap:admin</code>
          .
        </li>
        <li>Return here and sign in with the new administrator credentials.</li>
      </ol>
    </div>
  )
}
