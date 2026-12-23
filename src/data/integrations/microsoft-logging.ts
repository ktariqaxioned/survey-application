import { getPayloadClient } from '@/data/payload'

export async function logMicrosoftOAuthStateMismatch(details: {
  hasState: boolean
  hasVerifier: boolean
  hasNonce: boolean
  stateMatched: boolean
  host: string
}) {
  const payload = await getPayloadClient()
  payload.logger.error({
    msg: 'Microsoft OAuth state cookies missing or mismatched',
    ...details,
  })
}
