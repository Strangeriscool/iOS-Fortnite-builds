# iOS Archive Admin

A small, static admin interface for the iOS Fortnite build archive.

## Run locally

Open `index.html` in a modern browser. The page uses GitHub's REST API directly; no server or package install is required.

## Connect

Create a fine-grained personal access token for `Strangeriscool/iOS-Fortnite-builds` with repository access and **Contents: Read and write** (Metadata read is provided automatically). Paste it into the connect form. The token is held only in the current tab's memory and is not saved to storage or included in this repository.

The admin loads and edits `builds.js` and `site-content.js`, then commits changes to the selected branch. Use the **Website content** section to change the welcome popup, archive labels, project cards and details, credits, links, and site artwork. Image fields accept either a repo path (for example `assets/seasons/cover.webp`) or a public image URL. The original site content is kept as the restore template. Review your edits before saving; the app checks each file's latest SHA and blocks stale writes.

## Hosting and access

This is a static app with no server-side authentication. Anyone who can open the page can see the admin interface, though they still need a valid token to write. Keep access to the deployed page restricted to trusted admins. Do not put a token in the source code or GitHub Pages settings.

The public archive repository is configured in `admin.js` as `Strangeriscool/iOS-Fortnite-builds`.
