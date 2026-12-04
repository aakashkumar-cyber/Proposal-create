import logo from '../assets/idcube-logo.png?inline'
import { SITE_URL } from '../lib/core'

// IDCUBE logo, links to the company website. `chip` puts it on a white pill for dark backgrounds.
export default function Logo({ height = 40, chip = false, tagline = false }) {
  return (
    <a className={'logo-link' + (chip ? ' chip-bg' : '')} href={SITE_URL} target="_blank" rel="noopener noreferrer" title="Visit idcubesystems.com">
      <img src={logo} alt="IDCUBE" style={{ height }} />
      {tagline && <small>CLOUD ACCESS CONTROL</small>}
    </a>
  )
}
