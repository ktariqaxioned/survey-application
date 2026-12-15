import Link from 'next/link'
import config from '@payload-config'
import { getPayload } from 'payload'

import { requireAdmin } from '@/lib/auth/requireAdmin'

export const metadata = { title: 'Admin management' }

export default async function AdminsPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string }>
}) {
  const admin = await requireAdmin()
  const { created } = await searchParams
  const payload = await getPayload({ config })

  const { docs: admins } = await payload.find({
    collection: 'users',
    where: { role: { equals: 'admin' } },
    sort: 'createdAt',
    limit: 100,
    depth: 0,
    user: admin,
    overrideAccess: false,
    select: {
      name: true,
      email: true,
      createdAt: true,
      role: true,
    },
  })

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight">Administrators</h1>
          <p className="mt-3 text-slate-600">Accounts with administrator access.</p>
        </div>
        <Link
          href="/manage/admins/create"
          className="rounded-lg bg-teal-800 px-4 py-2.5 font-medium text-white hover:bg-teal-950"
        >
          Create admin
        </Link>
      </div>

      {created === '1' && (
        <p role="status" className="mt-6 rounded-lg bg-teal-50 p-4 text-teal-900">
          Administrator created successfully.
        </p>
      )}

      <div className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[28rem] text-left text-sm">
          <thead className="border-b border-slate-200 text-slate-600">
            <tr>
              <th className="py-3 pr-4 font-medium">Name</th>
              <th className="py-3 pr-4 font-medium">Email</th>
              <th className="py-3 font-medium">Created</th>
            </tr>
          </thead>
          <tbody>
            {admins.map((account) => (
              <tr key={account.id} className="border-b border-slate-100">
                <td className="py-3 pr-4">{account.name}</td>
                <td className="py-3 pr-4 break-all">{account.email}</td>
                <td className="py-3 whitespace-nowrap text-slate-600">
                  {new Date(account.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
