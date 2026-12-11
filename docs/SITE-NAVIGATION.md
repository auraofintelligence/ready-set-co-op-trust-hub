# Ready SET Co-op site navigation

The core site has 20 pages in its public reading sequence. Training & work and Events & experiences lead to 41 topic pages, each with a return link to its overview. The Member portal and Organiser workspace provide the two routes into private tools. All 63 pages appear in the site directory.

## What changed

| Finding | Change |
| --- | --- |
| The public header, mobile dock, formation link strip and private headers each offered their own routes. | All pages use the same header. Map is direct at every width. The portal and organiser retain their own tool tabs inside the workspace. |
| Below the old desktop breakpoint, a Menu control opened a full-width section. The bottom dock repeated several of those links. | A compact panel opens from the Menu control on narrow screens. The two desktop groups use dropdowns anchored to their labels. |
| Sign-in sat at the bottom of the Co-op hub dropdown. | Member portal has a first-level link. Take part leads to enquiries and the sample lesson. |
| The numbered site directory read like the footer tour and repeated the enquiry explanation. | The directory groups every page by what the visitor wants to do. It also links directly to working holiday work, the sample lesson and the enquiry form. |
| The footer offered several links from the main menu and repeated the directory link. | One footer information group holds About, Sources, How it works, Site directory, Straddie Noticeboard Network (SNN), Licence and Contact. Previous and Next still offer the public reading sequence. |

## Full page map

| Visitor goal | Pages | Entry |
| --- | --- | --- |
| Find work, train or volunteer | `jobs.html` | Training & work, with a direct working holiday link in the directory |
| Find an activity | `events.html` | Events |
| Explore a particular work or event topic | `pathway-*.html` | Overview cards and the topic groups in the site directory |
| Try a lesson or send an enquiry | `join.html` | Take part or the direct directory links |
| Find or suggest a place | `map.html` | Map |
| Find public information or prepare a project | `media-assets.html`, `grant-roadmap.html`, `boundaries.html` | Resources |
| Browse all pages | `site-map.html` | Resources or Site information in the footer |
| Understand membership and formation | `members.html`, `formation.html`, `cooperative-law.html`, `governance.html`, `formation-planner.html`, `cooperative-network.html` | Co-op |
| Sign in, access courses or work in an assigned group | `portal.html` | Member portal |
| Manage governance records, enquiries or map submissions | `manage.html` | Authorised links from the portal or formation pages, or Site directory → Accounts and private workspaces |
| Understand the project and its sources | `index.html`, `about.html`, `ecosystem-links.html` | Home logo, Co-op or Site information in the footer |
| Read earlier proposals | `trust-ladder.html`, `ballow-road.html`, `horizon.html` | Site directory → Earlier research, with contextual links and the footer reading sequence |

Use `scripts/site-navigation.mjs` for menu destinations, page labels and the directory. Run `node scripts/refresh-shell.mjs` after a menu change. Edit the work and event content in `scripts/pathways.mjs` and run `node scripts/build-pathways.mjs` to regenerate the topic pages, overview cards, directory and XML sitemap. The generated HTML keeps the links available without JavaScript. The site check compares every header with the shared source and checks topic links, enquiries, directory coverage and the public reading sequence.
