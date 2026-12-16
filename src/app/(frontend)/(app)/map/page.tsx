import config from '@payload-config'
import { getPayload } from 'payload'
import { requireUser } from '@/lib/auth/requireUser'
import { ktlUser, permittedMarketIDs } from '@/access/ktl'
import { MapExplorer } from './MapExplorer'

export const metadata = { title: 'Map | KTL Excellence Hub' }
export default async function MapPage() {
  const user=await requireUser()
  if(!ktlUser({user} as never)) return <section className="ktl-panel"><h1>Access unavailable</h1></section>
  const payload=await getPayload({config}), marketIDs=await permittedMarketIDs({user,payload} as never)
  if(marketIDs!==true&&!marketIDs.length) return <section className="ktl-empty"><h1>No markets assigned</h1><p>Ask your administrator to assign a market or region.</p></section>
  const where:any={and:[{archived:{equals:false}},{currentSubmission:{exists:true}}]}
  if(marketIDs!==true) where.and.push({market:{in:marketIDs}})
  const [records, rules]=await Promise.all([payload.find({collection:'ktls',where,user,overrideAccess:false,depth:1,pagination:false,limit:2000,sort:'name'}),payload.find({collection:'ktl-scoring-rules',sort:'-version',limit:1,depth:0,overrideAccess:true})])
  const entries=records.docs.filter(record=>record.profileStatus==='submitted'||record.profileStatus==='needs-update').map(record=>({ ...record, result: record.currentResult && typeof record.currentResult==='object'&&!Array.isArray(record.currentResult)?record.currentResult as Record<string,any>:{}, marketLabel:typeof record.market==='object'?record.market.name:'Market' }))
  const markets=[...new Set(entries.map(entry=>entry.marketLabel))].sort()
  const rule=rules.docs[0]
  return <MapExplorer entries={entries} markets={markets} thresholds={{influence:rule?.influenceThreshold??7,advocacy:rule?.advocacyThreshold??8}}/>
}
