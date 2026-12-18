import Link from 'next/link'
import config from '@payload-config'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import { requireUser } from '@/lib/auth/requireUser'
import { ktlUser, relationID } from '@/access/ktl'

export const metadata = { title: 'KTL dashboard | KTL Excellence Hub' }
const pretty = (value: string) => value.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
const archetypes = ['trainer','research','digital','strategy','marketing','business']
const archetypeLabel: Record<string,string> = { trainer:'Trainer', research:'Research Partner', digital:'Digital Contributor', strategy:'Strategy Adviser', marketing:'Marketing Partner', business:'Business Adviser' }
const archetypeDescription: Record<string,string> = { trainer:'Training, coaching, speaking and education contribution.', research:'Research experience and scientific publications.', digital:'Digital presence, virtual engagement and content.', strategy:'Advisory, leadership and strategic relationship roles.', marketing:'Portfolio experience and product launch readiness.', business:'Patient journey, practice growth and clinic operations.' }

export default async function KTLOverviewPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser()
  if (!ktlUser({ user } as never)) return <section className="ktl-panel"><h1>Access unavailable</h1><Link href="/ktls">Return to KTL list</Link></section>
  const { id: rawID } = await params
  const id = Number(rawID)
  if (!Number.isSafeInteger(id) || id < 1) notFound()
  const payload = await getPayload({ config })
  let ktl
  try { ktl = await payload.findByID({ collection: 'ktls', id, user, overrideAccess: false, depth: 2 }) } catch { notFound() }
  const [drafts, submissions, questions, activities, archetypeDocs, actionDocs] = await Promise.all([
    payload.find({ collection: 'ktl-profile-drafts', where: { ktl: { equals: id } }, user, overrideAccess: false, depth: 1, limit: 1 }),
    payload.find({ collection: 'ktl-submissions', where: { ktl: { equals: id } }, user, overrideAccess: false, depth: 0, limit: 1, sort: '-submittedAt' }),
    payload.find({ collection: 'ktl-questions', where: { active: { equals: true } }, user, overrideAccess: false, depth: 0, pagination: false, sort: 'order' }),
    payload.find({ collection: 'ktl-activities', where: { active: { equals: true } }, user, overrideAccess: false, depth: 0, pagination: false }),
    payload.find({ collection: 'ktl-archetypes', where: { active: { equals: true } }, user, overrideAccess: false, depth: 0, pagination: false }),
    payload.find({ collection: 'ktl-actions', where: { active: { equals: true } }, user, overrideAccess: false, depth: 0, pagination: false }),
  ])
  const draft = drafts.docs[0], submission = submissions.docs[0]
  const archetypeLabels = { ...archetypeLabel, ...Object.fromEntries(archetypeDocs.docs.map((item) => [item.key, item.label])) }
  const archetypeDescriptions = Object.fromEntries(archetypeDocs.docs.map((item) => [item.key, item.description]))
  const actionByKey = Object.fromEntries(actionDocs.docs.map((item) => [item.key, item]))
  const result = ktl.currentResult && typeof ktl.currentResult === 'object' && !Array.isArray(ktl.currentResult) ? ktl.currentResult as Record<string, any> : {}
  const fallbackRule = result.thresholds || !submission ? undefined : (await payload.find({
    collection: 'ktl-scoring-rules',
    where: { version: { equals: result.ruleVersion ?? submission?.ruleVersion } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })).docs[0]
  const actionThresholds = result.thresholds ?? {
    influence: fallbackRule?.influenceThreshold,
    advocacy: fallbackRule?.advocacyThreshold,
    readinessNextStage: ktl.tier === 'edge' ? null : fallbackRule?.readinessNextStage?.[ktl.tier === 'ascent' ? 'lmt' : ktl.tier],
  }
  const totals = result.totals ?? {}, maxima = result.maxima ?? {}, minimums = result.minimums ?? {}, readiness = result.archetypes ?? {}
  const breakdown = Array.isArray(result.breakdown) ? result.breakdown : []
  const allowedQuestions = questions.docs.filter(q => q.domain === 'both' || q.domain === ktl.domain || ktl.domain === 'both')
  const questionMap = new Map(allowedQuestions.map(q => [q.id,q]))
  const answerByQuestion = new Map((submission?.answers ?? []).map(answer => [relationID(answer.question),answer]))
  const owner = draft?.editor && typeof draft.editor === 'object' ? draft.editor.name || draft.editor.email : 'Another user'
  const draftMine = draft && relationID(draft.editor) === user.id
  const market = typeof ktl.market === 'object' ? ktl.market.name : 'Market'
  const specialty = typeof ktl.specialty === 'object' ? ktl.specialty.label : 'Specialty'
  const activityList = Array.isArray(result.suggestedActivities) ? result.suggestedActivities : activities.docs.filter(activity => readiness[activity.archetype]?.qualifies && (activity.domain === 'both' || activity.domain === ktl.domain || ktl.domain === 'both')).map(activity => ({name:activity.name,archetype:activity.archetype,domain:activity.domain}))
  const detail = (name:string) => breakdown.filter(item => item.archetype === name)
  const products: [string, unknown][] = submission
    ? [
        ['Competitor products', submission.competitorProducts],
        ['Galderma Ax', submission.axProducts],
        ['Galderma Cx', submission.cxProducts],
        ['Galderma Rx', submission.rxProducts],
      ]
    : []
  const productValue = (value:unknown) => Array.isArray(value) && value.length ? value.map(item => typeof item === 'object' && item && 'label' in item ? item.label : String(item)).join(', ') : 'None recorded'
  const actionLabel = actionByKey[result.action]?.label ?? pretty(result.action ?? 'Unavailable')
  const fitLabel = pretty(result.levelFit ?? 'Unavailable')
  const scoredOn = result.scoredAt ?? submission?.submittedAt
  const scoreDate = scoredOn ? new Date(scoredOn).toLocaleDateString() : 'Not yet reviewed'
  const roleNames = ['trainer', 'research', 'digital', 'strategy', 'marketing', 'business']

  return <div className="ktl-stack ktl-dashboard">
    <div className="ktl-breadcrumb"><Link href="/ktls">KTL profiles</Link><span>/</span><span>{ktl.name}</span></div>
    <section className="hub-profile-card">
      <header className="hub-profile-head">
        <div>
          <p className="hub-kicker">KTL PROFILE</p>
          <h1>{ktl.name}</h1>
          <p className="hub-profile-meta">{specialty} <span>·</span> {ktl.institution} <span>·</span> {market}</p>
          <div className="hub-profile-tags">
            <span className="hub-tag hub-tag-domain">{ktl.domain.toUpperCase()}</span>
            <span className="hub-tag hub-tag-tier">{ktl.tier.toUpperCase()}</span>
            <span className="hub-submitted"><span aria-hidden="true">✓</span> {pretty(ktl.profileStatus)}</span>
          </div>
          <p className="hub-profile-review">Last profile review {scoreDate}{submission ? ' · scored with current rules' : ''}</p>
        </div>
        <div className="hub-profile-actions">
          <div className="hub-switch-field">
            <label htmlFor="ktl-switch">Switch KTL</label>
            <select id="ktl-switch" defaultValue={String(id)} aria-label="Switch KTL">
              <option value={String(id)}>{ktl.name} · {specialty}, {market}</option>
            </select>
          </div>
          <div className="hub-profile-buttons">
            <Link className="hub-button hub-button-outline" href={`/ktls/${id}/edit`}>✎ <span>Update profile</span></Link>
            <Link className="hub-button" href={`/ktls/${id}/print`}>▣ <span>PDF preview</span></Link>
          </div>
        </div>
      </header>
      {draft && <div className="hub-profile-notice" role="status"><strong>Profile update in progress.</strong> {draftMine ? 'You are editing this KTL.' : `${owner} is editing this KTL.`} Results below reflect the last submission.</div>}
    </section>
    <section className="hub-dashboard-status" aria-label="Profile status">
      <span className={`hub-stage hub-stage-${result.action ?? 'unknown'}`}>{actionLabel}</span>
      <span><strong>{fitLabel}</strong> tier fit</span>
      <span>{Object.values(readiness).filter((item: any) => item?.qualifies).length} of {roleNames.length} roles qualified</span>
      <span>Plan <strong>{(result.improve ?? []).length ? 'in progress' : 'not set'}</strong></span>
      <span className="hub-status-next">Next: <Link href={`/ktls/${id}/profile`}>{submission ? 'Update the profile' : 'Complete the profile'}</Link></span>
    </section>
    {ktl.profileStatus === 'not-started' || !submission ? <section className="ktl-empty"><h2>Profile not submitted</h2><p>Submit the questionnaire to calculate strategic importance and archetype readiness.</p><Link className="ktl-button ktl-button-primary" href={`/ktls/${id}/profile`}>Open questionnaire</Link></section> : <>
    <section className="hub-dashboard-grid">
      <article className={`hub-dashboard-card hub-strategic-card action-${result.action ?? 'unknown'}`}>
        <p className="hub-kicker">Strategic importance</p>
        <div className="hub-card-split">
          <div className="hub-quadrant" aria-label={`Strategic importance: ${actionLabel}`}>
            {(['engage','activate','monitor','develop'] as const).map(action => <span key={action} className={`hub-quadrant-${action} ${result.action === action ? 'is-current' : ''}`}>{actionByKey[action]?.label ?? pretty(action)}</span>)}
          </div>
          <div>
            <h2>{actionLabel}</h2>
            <p>{actionByKey[result.action]?.description ?? 'Invest against a defined future capability or visibility need.'}</p>
            <p className="hub-card-detail">Influence {totals.influence ?? 0} of {maxima.influence ?? 0} · Advocacy {totals.advocacy ?? 0} of {maxima.advocacy ?? 0}</p>
          </div>
        </div>
        <p className="hub-decision-note">A decision aid, not a label. Use it with what you know about the KTL.</p>
        <details className="hub-how"><summary>How this is worked out</summary><p>Strategic importance combines influence and advocacy against the active scoring thresholds.</p></details>
      </article>
      <article className="hub-dashboard-card hub-tier-card">
        <p className="hub-kicker">Tier fit</p>
        <h2>{fitLabel}{fitLabel !== 'Unavailable' ? ` ${ktl.tier.toUpperCase()}` : ''}</h2>
        <p>{ktl.tier.toUpperCase()} classification · readiness {totals.readiness ?? 0} of {maxima.readiness ?? 0}. {result.unmetMinimums?.length ? `${result.unmetMinimums.length} minimums are below target.` : 'All applicable minimums are met.'}</p>
        <div className="hub-tier-scale" aria-label="KTL tier pathway">
          {(['lt','lmt','apex','edge'] as const).map(tier => <span key={tier} className={ktl.tier === tier ? 'is-current' : ''}><strong>{tier.toUpperCase()}</strong><small>{tier === 'lt' ? 'Build' : tier === 'lmt' ? 'Deliver' : tier === 'apex' ? 'Activate' : 'Co-create'}</small></span>)}
        </div>
        <p className="hub-card-detail">Next on the pathway: {ktl.tier === 'edge' ? 'EDGE, Co-create' : 'APEX, Faculty leader'}.</p>
        <details className="hub-how"><summary>How this is worked out</summary><p>Tier fit compares the current profile with the minimums configured for the active scoring rules.</p></details>
      </article>
    </section>
    <section className="hub-dashboard-card hub-roles-card">
      <header className="hub-card-header"><div><p className="hub-kicker">Engagement roles</p><h2>May suit {roleNames.filter(name => readiness[name]?.qualifies).slice(0, 2).map(name => archetypeLabels[name]?.toLowerCase()).join(', ') || 'future partnership'}</h2></div><div className="hub-legend"><span><i className="hub-legend-bar" /> Average answer</span><span><i className="hub-legend-line" /> Baseline</span></div></header>
      <details className="hub-how"><summary>How this is worked out</summary><p>Each role compares the submitted answer average with the role baseline for this KTL.</p></details>
      <div className="hub-role-list">{roleNames.map(name => { const value = readiness[name] ?? {}; const max = value.maximum || Math.max(detail(name).length * 4, 1); const percent = Math.min(100, ((value.score ?? 0) / max) * 100); const baselinePercent = value.baseline == null ? null : Math.min(100, (value.baseline / max) * 100); return <div className="hub-role" key={name}><div className="hub-role-label"><strong>{archetypeLabels[name]}</strong><span>{value.qualifies ? 'Meets baseline' : 'Below baseline'}</span></div><div className="hub-role-track"><span style={{ width: `${percent}%` }} />{baselinePercent != null && <i style={{ left: `${baselinePercent}%` }} />}</div><div className="hub-role-score">{value.score ?? 0} / {max}</div></div> })}</div>
    </section>
      <section className="ktl-panel ktl-fit-panel"><header><div><p className="ktl-eyebrow">CURRENT LEVEL FIT</p><h2>{ktl.tier.toUpperCase()} · {pretty(result.levelFit ?? 'Unavailable')}</h2></div><span className={`ktl-fit-pill fit-${result.levelFit ?? 'unknown'}`}>{pretty(result.levelFit ?? 'Unavailable')}</span></header><p>Readiness {totals.readiness ?? 0}/{maxima.readiness ?? 0}{actionThresholds.readinessNextStage != null ? ` · next-stage threshold ${actionThresholds.readinessNextStage}` : ''}. Tier is a people decision; this result does not change the tier.</p>{(result.unmetMinimums ?? []).length ? <ul>{result.unmetMinimums.map((item:any,index:number)=><li key={index}><strong>{item.name ?? item.code}</strong><span>{item.score} points against a minimum of {item.minimum} · {item.reason ?? 'below current tier minimum'}</span></li>)}</ul> : <p className="ktl-success-copy">All applicable question and total minimums are met.</p>}</section>
      <section className="ktl-panel ktl-archetype-panel"><header><div><p className="ktl-eyebrow">ENGAGEMENT ARCHETYPES</p><h2>Readiness across six roles</h2></div><span>Qualified: {archetypes.filter(name=>readiness[name]?.qualifies).length} of 6</span></header><div className="ktl-archetype-grid">{archetypes.map(name=>{const value=readiness[name]??{score:0,maximum:0,baseline:null,result:'not-assessed',qualifies:false};const label=archetypeLabels[name];return <article key={name} className="ktl-archetype-card"><div><h3>{label}</h3><span className={`ktl-fit-pill fit-${value.result}`}>{pretty(value.result)}</span></div><p className="ktl-archetype-description">{archetypeDescriptions[name] ?? archetypeDescription[name]}</p><strong>{value.score} <small>/ {value.maximum ?? detail(name).length*4}</small></strong><p>Current tier baseline: {value.baseline == null ? 'Not assessed' : value.baseline}</p>{value.baseline != null && <p>{value.score < value.baseline ? `${value.baseline-value.score} points below baseline` : value.nextBaseline != null && value.score>=value.nextBaseline ? `Meets next tier baseline (${value.nextBaseline})` : 'Meets current tier baseline'}</p>}{detail(name).length>0 && <details className="ktl-archetype-questions"><summary>Question scores ({detail(name).length})</summary><ul>{detail(name).map((q:any,index:number)=><li key={index}><span>{q.code} · {q.title}</span><strong>{q.points}/4{q.minimum==null?' · N/A minimum':` · minimum ${q.minimum}`}</strong></li>)}</ul></details>}</article>})}</div></section>
      <section className="ktl-two-col"><article className="ktl-panel ktl-list-panel"><header><div><p className="ktl-eyebrow">READINESS PLAN</p><h2>Elements to improve</h2></div><span>{(result.improve??[]).length}</span></header>{(result.improve??[]).length ? <ul>{result.improve.map((item:any,index:number)=><li key={index}><div><strong>{item.title ?? item.code}</strong><span>{archetypeLabels[item.archetype] ?? pretty(item.archetype)}</span></div><span>{item.points} / {item.minimum} minimum</span></li>)}</ul> : <p>There are no recorded gaps against the applicable question minimums.</p>}</article><article className="ktl-panel ktl-list-panel"><header><div><p className="ktl-eyebrow">READINESS PLAN</p><h2>Strengths to leverage</h2></div><span>{(result.strengthen??[]).length}</span></header>{(result.strengthen??[]).length ? <ul>{result.strengthen.map((item:any,index:number)=><li key={index}><div><strong>{item.title ?? item.code}</strong><span>{archetypeLabels[item.archetype] ?? pretty(item.archetype)}</span></div><span>{item.points} points</span></li>)}</ul> : <p>No questions currently meet the next tier minimum (EDGE strength requires level 4).</p>}</article></section>
      <section className="ktl-panel ktl-activities"><header><div><p className="ktl-eyebrow">SUGGESTED ACTIVITIES</p><h2>Ways to engage</h2></div></header>{activityList.length ? <div className="ktl-activity-grid">{activityList.map((activity:any,index:number)=><article key={`${activity.name}-${index}`}><span>{archetypeLabels[activity.archetype] ?? pretty(activity.archetype)}</span><strong>{activity.name}</strong><small>{String(activity.domain).toUpperCase()}</small></article>)}</div> : <p>No activities are configured for this profile’s qualified archetypes and domain yet.</p>}</section>
      <section className="ktl-panel ktl-products"><header><div><p className="ktl-eyebrow">PRODUCTS IN USE</p><h2>Portfolio selections</h2></div></header><dl>{products.map(([label,value])=><div key={String(label)}><dt>{label}</dt><dd>{productValue(value)}</dd></div>)}</dl></section>
      <details className="ktl-panel ktl-breakdown"><summary><span><p className="ktl-eyebrow">FULL SCORE BREAKDOWN</p><strong>Questions, answers and minimums</strong></span><span>Expand ↓</span></summary><div className="ktl-breakdown-body">{(['influence','advocacy','readiness'] as const).map(group=>{const items=breakdown.filter(item=>item.scoreGroup===group);return <section key={group}><h3>{pretty(group)} · {totals[group]??0}/{maxima[group]??0} <small>minimum {minimums[group]??0}</small></h3><div className="ktl-breakdown-table"><table><thead><tr><th>Question</th><th>Selected answer</th><th>Points</th><th>Tier minimum</th><th>Counts toward</th></tr></thead><tbody>{items.map((item:any,index:number)=>{const saved=answerByQuestion.get(item.questionID);const q=questionMap.get(item.questionID);const answerText=item.answerText ?? saved?.answerText ?? (q&&saved? q.answerLevels[`level${saved.level}` as keyof typeof q.answerLevels] : null);return <tr key={index}><td>{item.code} · {item.title}</td><td>{answerText ?? 'Not answered (0)'}</td><td>{item.points} / 4</td><td>{item.minimum == null ? 'N/A' : item.minimum}</td><td>{pretty(group)} + {archetypeLabels[item.archetype] ?? pretty(item.archetype)}</td></tr>})}</tbody></table></div></section>})}<p className="ktl-scoring-meta">Current score uses rules v{result.ruleVersion ?? submission.ruleVersion}; submitted with rules v{submission.ruleVersion} on {new Date(result.scoredAt ?? submission.submittedAt).toLocaleString()}. Last submitted by {typeof submission.submittedBy==='object'?submission.submittedBy.name??submission.submittedBy.email:'team member'} on {new Date(submission.submittedAt).toLocaleString()}.</p></div></details>
    </>}
  </div>
}
