import 'dotenv/config'
import { getPayload } from 'payload'
import config from './src/payload.config'
const payload = await getPayload({ config })
const ktl = await payload.findByID({ collection: 'ktls', id: 7, depth: 0, overrideAccess: true })
const result = ktl.currentResult as Record<string, unknown>
console.log(
  JSON.stringify(
    {
      keys: Object.keys(result ?? {}),
      thresholds: result?.thresholds,
      version: result?.ruleVersion,
      currentRule: (
        await payload.find({
          collection: 'ktl-scoring-rules',
          sort: '-version',
          limit: 1,
          depth: 0,
          overrideAccess: true,
        })
      ).docs[0],
    },
    null,
    2,
  ),
)
await payload.destroy()
