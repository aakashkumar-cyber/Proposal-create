import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { DocTabs, Page, useToast } from '../components/ui'
import { getQuote } from '../lib/db'
import { unpackQuote } from '../lib/core'

// Public read-only page opened from a shared link (no login needed)
export default function Share() {
  const { token } = useParams()
  const [q, setQ] = useState(undefined)
  const [toast, node] = useToast()
  useEffect(() => {
    if (token.startsWith('d.')) setQ(unpackQuote(token.slice(2)))
    else getQuote(token).then(setQ).catch(() => setQ(null))
  }, [token])
  if (q === undefined) return <Page><p className="muted">Loading...</p></Page>
  if (!q) return <Page><div className="card empty">This link is invalid or has been removed.</div></Page>
  return (
    <>
      <div className="top"><div className="brand"><div className="logo">{'⚡'}</div><div>IDCUBE<small>CLOUD ACCESS CONTROL</small></div></div></div>
      <Page>
        <DocTabs q={q} link={location.href} toast={toast} showShare={false} />
        {node}
      </Page>
    </>
  )
}
