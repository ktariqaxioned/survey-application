'use client'
import Link from 'next/link'
export function PrintControls({ id }: { id: number }){return <div className="ktl-print-controls"><Link href={`/ktls/${id}`} className="ktl-button ktl-button-secondary">← Back to dashboard</Link><button className="ktl-button ktl-button-primary" onClick={()=>window.print()}>Print / Save as PDF</button></div>}
