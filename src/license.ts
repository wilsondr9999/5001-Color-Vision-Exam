// The program's license, and the cookie that records the user accepting it.

import licenseText from '../LICENSE?raw'

export const LICENSE_NAME = 'GNU Affero General Public License, version 3 or (at your option) any later version'
export const LICENSE_TEXT = licenseText

/** Cookie name, and a value tied to the license so a future license change asks again. */
export const CONSENT_COOKIE = 'cve_license_accepted'
export const CONSENT_VALUE = 'agpl-3.0'
export const CONSENT_MAX_AGE_SECONDS = 365 * 24 * 60 * 60

/** True if the cookie string (document.cookie) records acceptance of this license. */
export function hasAcceptedLicense(cookies: string): boolean {
  return cookies
    .split(';')
    .map((c) => c.trim())
    .some((c) => c === `${CONSENT_COOKIE}=${CONSENT_VALUE}`)
}

/** The Set-Cookie string recording acceptance for one year. */
export function consentCookie(secure: boolean): string {
  const parts = [`${CONSENT_COOKIE}=${CONSENT_VALUE}`, `Max-Age=${CONSENT_MAX_AGE_SECONDS}`, 'Path=/', 'SameSite=Lax']
  if (secure) parts.push('Secure')
  return parts.join('; ')
}

export function readConsent(): boolean {
  return hasAcceptedLicense(document.cookie)
}

export function recordConsent(): void {
  document.cookie = consentCookie(location.protocol === 'https:')
}
