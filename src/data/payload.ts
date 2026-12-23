import 'server-only'
import config from '@payload-config'
import { getPayload } from 'payload'

/** Payload initializes and caches the Local API instance. Never import in client components. */
export function getPayloadClient() {
  return getPayload({ config })
}
