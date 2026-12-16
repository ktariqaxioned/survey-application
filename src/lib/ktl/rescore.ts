import type { PayloadRequest } from 'payload'
import { relationID } from '../../access/ktl'
import { scoreKTL } from './score'

export async function rescoreKTL(req: PayloadRequest, ktlID: number) {
  const ktl = await req.payload.findByID({
    collection: 'ktls',
    id: ktlID,
    depth: 0,
    overrideAccess: true,
    req,
  })
  const submissionID = relationID(ktl.currentSubmission)
  if (!submissionID) return
  const submission = await req.payload.findByID({
    collection: 'ktl-submissions',
    id: submissionID,
    depth: 0,
    overrideAccess: true,
    req,
  })
  const result = await scoreKTL(req, ktl, submission.answers, true)
  await req.payload.update({
    collection: 'ktls',
    id: ktlID,
    data: {
      currentResult: result,
      profileStatus: result.needsUpdate ? 'needs-update' : 'submitted',
    },
    context: { ktlInternal: true },
    req,
    overrideAccess: true,
  })
}

export async function rescoreAllKTLs(req: PayloadRequest) {
  const ktls = await req.payload.find({
    collection: 'ktls',
    where: { and: [{ currentSubmission: { exists: true } }, { archived: { equals: false } }] },
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req,
  })
  for (const ktl of ktls.docs) await rescoreKTL(req, ktl.id)
}
