import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Surveys } from './collections/Surveys'
import { Submissions } from './collections/Submissions'
import { Regions, Markets, ReferenceLists, KTLActivities, KTLArchetypes, KTLActions } from './collections/KTLCatalog'
import { KTLs } from './collections/KTLs'
import { KTLProfileDrafts, KTLSubmissions } from './collections/KTLProfiles'
import { KTLQuestions } from './collections/KTLQuestions'
import { KTLScoringRules } from './collections/KTLScoringRules'
import { KTLAuditEvents } from './collections/KTLAuditEvents'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    components: {
      beforeLogin: ['@/components/MicrosoftAdminLogin#MicrosoftAdminLogin'],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [
    Users,
    Media,
    Surveys,
    Submissions,
    Regions,
    Markets,
    ReferenceLists,
    KTLActivities,
    KTLArchetypes,
    KTLActions,
    KTLQuestions,
    KTLScoringRules,
    KTLs,
    KTLProfileDrafts,
    KTLSubmissions,
    KTLAuditEvents,
  ],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
  }),
  sharp,
  plugins: [],
})
