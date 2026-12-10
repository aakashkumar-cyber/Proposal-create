import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import Logo from '../components/Logo'
import ScrollTop from '../components/ScrollTop'
import { DocTabs, Page, useToast } from '../components/ui'
import { getQuote } from '../lib/db'
import { unpackQuote } from '../lib/core'

// Public read-only page opened from a shared link (no login needed)
export default function Share() {
  const { token } = useParams()
  const [q, setQ] = useState(undefined)
  const [toast, node] = useToast()
  const [type, setType] = useState('proposal')
  useEffect(() => {
    if (token.startsWith('d.')) setQ(unpackQuote(token.slice(2)))
    else getQuote(token).then(setQ).catch(() => setQ(null))
  }, [token])
  if (q === undefined) return <Page><p className="muted">Loading...</p></Page>
  if (!q) return <Page><div className="card empty">This link is invalid or has been removed.</div></Page>
  return (
    <>
      <ScrollTop />
      <div className="top"><Logo height={38} tagline /></div>
      <Page>
        <DocTabs q={q} type={type} setType={setType} link={location.href} toast={toast} showActions />
        {node}
      </Page>
    </>
  )
}
