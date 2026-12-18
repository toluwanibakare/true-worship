# Code signing policy

Status, 18 December 2026: True Worship Windows installers are currently
published unsigned while a SignPath Foundation application is prepared.
Windows SmartScreen may warn on first download. Choose More info, then
Run anyway, only for an installer downloaded from this repository's
GitHub Releases page.

Free code signing provided by [SignPath.io](https://about.signpath.io),
certificate by [SignPath Foundation](https://signpath.org).

That attribution applies once signing is approved and enabled. Until
then, no installer should be described as signed by SignPath Foundation.

## What is signed

Only Windows installers built by GitHub Actions from this public
repository are submitted for signing. Locally built binaries are never
signed. Each signing request is approved manually for a specific
release. Product name metadata is True Worship and product version
metadata matches the release version in each build.

## Team roles

- Authors and committers: Toluwani Bakare, repository owner, trusted to
  modify source code without additional review.
- Reviewers: Toluwani Bakare reviews every change proposed by people
  who are not committers, including external pull requests, before
  merge.
- Approvers: Toluwani Bakare approves every signing request manually
  and decides whether a release can be code signed.

All team members must use multi-factor authentication for GitHub and
SignPath access.

## Privacy policy

This program will not transfer any information to other networked
systems unless specifically requested by the user or the person
installing or operating it.

The following user-requested network features send the request needed
for that feature to the named service:

- Bible lookup can query bible-api.com for public domain translations.
- Copyrighted Bible translations can be looked up through API.Bible
  with the user's own API.Bible key. The key is kept on the user's
  computer and sent to API.Bible to authorise those lookups.
- Online lyrics search sends the search terms to the lyrics source the
  app queries and marks community results clearly.
- The Whisper speech model downloads on first use into the app data
  folder, from the model host named in the app documentation, and
  speech recognition then runs locally.

Users are also affected by the privacy policies of bible-api.com,
API.Bible, the online lyrics source, and the Whisper model host when
they choose those features. True Worship does not sell user data and
does not add analytics or advertising trackers to the desktop app.

## Bundled components disclosure

The Windows installer bundles whisper.cpp binaries for local speech
recognition. whisper.cpp is MIT licensed upstream software, built in
the GitHub Actions workflow, and its model downloads on first use.
Unsigned upstream binaries may be included inside a signed installer.

The installer also includes Grandi, Apache-2.0 Node.js bindings for NDI
output. Grandi bundles NDI SDK files under the NDI SDK License, which
is not an OSI-approved licence. This is disclosed honestly for the
SignPath Foundation application because SignPath requires an
OSI-approved licence for all components and no proprietary components
except system libraries. True Worship will follow SignPath guidance on
this component, including removing it, separately handling it, or
changing the Windows build if required for eligibility.

## Signing routes considered

Since 1 June 2023, new publicly trusted code signing certificates
cannot be handed out as an exportable .pfx with the private key. The
key must live on a hardware token, an HSM, or a cloud signing service.
EV no longer skips SmartScreen, so the EV premium is not justified for
this project. SignPath Foundation is the first route because True
Worship is public and GPL-3.0. Paid fallbacks checked on 18 December
2026 were Certum Open Source cloud signing at about EUR 49 a year and
SSL.com IV/OV plus eSigner at about $309 a year.

## Verifying a signed installer

On Windows:

```powershell
Get-AuthenticodeSignature .\True-Worship-<version>-Setup.exe |
  Format-List Status, SignerCertificate, TimeStamperCertificate
```

Status must be Valid, the publisher must be the expected identity, and
a timestamp certificate must be present.
