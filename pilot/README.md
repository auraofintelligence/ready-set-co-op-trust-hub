# Ready SET Co-op | Straddie pilot

Open the [local homepage](http://127.0.0.1:8797/#take-part) or [Map view](http://127.0.0.1:8797/map.html). This branch changes the real homepage, map, map API and enquiry form. The portable file is a shortcut with links to the existing live services and the separate local preview.

## Run locally

From this checkout in PowerShell with Node 24 or later and dependencies installed, use the following commands when the preview server is stopped.

```powershell
$env:READY_PILOT_PREVIEW='1'
$env:READY_SETCO_PORT='8797'
$env:READY_SETCO_DATA_DIR='.local/straddie-preview'
node scripts/local-server.mjs
```

Only the local database is used for local forms. It starts empty. Do not enter live account credentials or personal details. Opening the road map or imagery contacts external providers. Published records are separate from the backdrop.

## Keep the island map current

1. Start with public places people know. Find older or undated observations. Select a place and use **Report a change** or **I checked this place**. A new visit needs its own date. For a missing place, use **Add with details**.
2. Check share permission. Leave private addresses, restricted knowledge and people's movements out. Preserve original sources and versions. A reviewer decides whether a report belongs in the public collection. The public GeoJSON download includes only published places.
3. **Discuss community use** opens a separate private enquiry. A public place name may be suggested for editing. No availability, permission, trading hours or booking is inferred. The host can choose when and on what terms to start a conversation. Requests and offers use the existing intake and receipt.
4. Before a local mapping drive, confirm the reviewer and correction process. Agree with custodians what can be shared. Decide who can keep each layer current before adding paths, building outlines, dated imagery or recovery information. Keep urgent warnings on official channels.

The local map is a first layer of the proposed island digital twin. No automatic imagery refresh, live hazard feed, availability matching, calendar access, public offers, new AI or email automation has been added. No live access or publishing settings were changed.

## Custom software for clubs and businesses

The [club](http://127.0.0.1:8797/join.html?party=community&interest=custom_software#interest-title) and [business](http://127.0.0.1:8797/join.html?party=business&interest=custom_software#interest-title) routes record a separate interest in the existing private register. A participant can describe one job, request connections between tools, identify an outage need or ask about approved Straddie Noticeboard Network updates.

For follow-up, compare recurring jobs across willing groups without sharing their private records. Start with one common task. Agree who can see and change information, how a club can take a copy, how to keep working during an outage, and how to reconcile changes after recovery. Keep public notice approval, correction and expiry separate from private records. No connector, production service or permission to publish is implied by an enquiry.

## Check and package

Run `npm run check`, `npm test`, then `npm run build`. Rebuild the shortcut from the homepage with `node pilot/package-preview.mjs ../Ready-SET-Co-op-handover/Straddie-pilot.html`. The template and packaging code stay outside the public build. No deployment is needed to review the local site.
