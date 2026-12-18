import { describe, expect, it } from 'vitest'
import { LICENSE_TEXT, consentCookie, hasAcceptedLicense } from './license'

describe('license', () => {
  it('bundles the full AGPL v3 text', () => {
    expect(LICENSE_TEXT.startsWith('GNU AFFERO GENERAL PUBLIC LICENSE')).toBe(true)
    expect(LICENSE_TEXT).toContain('Version 3, 19 November 2007')
    expect(LICENSE_TEXT).toContain('END OF TERMS AND CONDITIONS')
  })

  it('recognises the consent cookie among others', () => {
    expect(hasAcceptedLicense('')).toBe(false)
    expect(hasAcceptedLicense('a=1; cve_license_accepted=agpl-3.0; b=2')).toBe(true)
    expect(hasAcceptedLicense('cve_license_accepted=agpl-3.0')).toBe(true)
    expect(hasAcceptedLicense('cve_license_accepted=other-license')).toBe(false)
    expect(hasAcceptedLicense('xcve_license_accepted=agpl-3.0')).toBe(false)
  })

  it('sets a one-year cookie, Secure only over HTTPS', () => {
    expect(consentCookie(true)).toBe('cve_license_accepted=agpl-3.0; Max-Age=31536000; Path=/; SameSite=Lax; Secure')
    expect(consentCookie(false)).not.toContain('Secure')
  })
})
