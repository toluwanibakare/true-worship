# Windows code signing

Status, 18 December 2026: the Windows installer builds unsigned. The
workflow passes `WIN_CSC_LINK` and `WIN_CSC_KEY_PASSWORD` secrets to
electron-builder as `CSC_LINK` and `CSC_KEY_PASSWORD`, and a verify step
now fails the build if a certificate secret is set but the installer does
not carry a valid signature. Without the secret it warns and uploads the
unsigned installer.

## The .pfx route no longer exists for new certificates

Since 1 June 2023, CA/Browser Forum rules require the private key for a
publicly trusted code signing certificate to be generated and kept in
hardware: a USB token, an HSM, or a cloud signing service. Certificate
authorities no longer hand out an exportable `.pfx` with the private key,
for OV or EV. So base64-encoding a `.pfx` into `WIN_CSC_LINK` only works
with an old certificate issued before that rule. A new certificate means
choosing a signing service or token, and the workflow changes to match.

Certificates issued from 1 March 2026 are also valid for at most 460 days.

## EV does not skip SmartScreen any more

Microsoft removed the EV SmartScreen bypass in 2024. EV and OV installers
build reputation the same way now, through downloads over time with the
same publisher identity. Paying the EV premium only to avoid the
SmartScreen warning is not justified. A signed installer can still warn
until its file hash and publisher build reputation.

## Routes, cheapest first

Prices checked 18 December 2026 against vendor pages and December 2026
comparisons. Confirm before paying, prices move.

1. **SignPath Foundation, free.** Free signing for open source projects.
   True Worship is public and GPL-3.0, which fits the headline rules.
   Conditions include an OSI-approved licence for every component, no
   proprietary components except system libraries, an actively maintained
   project already released in the form to be signed, MFA, and manual
   approval of every release. Disclose the bundled whisper.cpp binaries
   and the Grandi/NDI components when applying, they may affect
   eligibility. The publisher shown to users is SignPath Foundation, not
   True Worship. Signing runs as a post-build GitHub Actions step, not
   through `CSC_LINK`.
2. **Certum Open Source Code Signing in the Cloud, about EUR 49 a year.**
   For individual open source developers, key in Certum's SimplySign cloud
   HSM, publisher shows as Open Source Developer plus your name. Official
   signing is through the SimplySign desktop app with a phone OTP, which
   does not run unattended on GitHub-hosted runners. Community tools can
   sign in CI with the TOTP seed, but they are unofficial and the seed is
   effectively the signing key, so treat that route with care.
3. **SSL.com IV/OV plus eSigner, about $129 + $180 = $309 a year.**
   Individual Validation works without a registered company. eSigner is
   officially supported in CI through CodeSignTool with username,
   password, credential ID and TOTP secret as GitHub secrets. This is the
   cheapest officially supported unattended CI route with your own name
   as publisher.
4. **Azure Artifact Signing (formerly Trusted Signing), $9.99 a month.**
   Not available here: individual developers must be in the US or Canada,
   and organisations must be in a listed set of countries that does not
   include Nigeria.
5. **EV certificates, $349 a year and up before key storage.** Not worth
   it for SmartScreen. EV is for kernel driver submission and enterprise
   procurement rules.

## Code signing policy

Only Windows installers built by GitHub Actions from this public
repository are submitted for signing. Locally built binaries are never
signed. Release signing is approved by the project maintainer.

## Verifying a signed installer

On Windows:

```powershell
Get-AuthenticodeSignature .\\True-Worship-<version>-Setup.exe |
  Format-List Status, SignerCertificate, TimeStamperCertificate
```

`Status` must be `Valid`, the publisher must be the expected identity,
and a timestamp certificate must be present so the signature stays valid
after the signing certificate expires. electron-builder timestamps with
the DigiCert RFC 3161 server by default.
