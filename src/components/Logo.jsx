import light from '../assets/idcube-logo.png?inline'
import dark from '../assets/idcube-logo-dark.png?inline'
import { SITE_URL } from '../lib/core'

// IDCUBE logo (transparent, so it sits directly on the page), linked to the company website.
// dark = use the white-text version for dark backgrounds.
export default function Logo({ height = 40, dark: onDark = false, tagline = false }) {
  return (
    <a className="logo-link" href={SITE_URL} target="_blank" rel="noopener noreferrer" title="Visit idcubesystems.com">
      <img src={onDark ? dark : light} alt="IDCUBE" style={{ height }} />
      {tagline && <small>CLOUD ACCESS CONTROL</small>}
    </a>
  )
}
