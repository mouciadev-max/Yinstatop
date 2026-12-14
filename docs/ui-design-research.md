# Yinstatop UI Design Research and Direction Proposals

**Status** Research and concept proposal.

**Working branch** `feat/professional-ui-redesign`

**Purpose:** Give the product owner three evidence-informed visual directions to approve before visual implementation begins.

## Scope and research limits

I inspected the local Next.js app structure, token sheet, homepage hero, navbar and the Creator and Brand overview page implementations. Yinstatop currently uses an Ultraviolet palette: near-white/lilac backgrounds, dark ink, a restrained purple accent (`#7048db`), Inter typography, soft rules, rounded cards and small shadows. The homepage leads with creator discovery and partnership; Creator overview already presents verified Instagram values and ranking context; Brand overview centers campaign activity and applications. The repository has routes for Creator analytics, rankings, profile and settings, and Brand analytics, rankings, creator discovery, saved creators and campaigns.

The web research below uses accessible page text and public documentation. It does not claim pixel-level inspection of source CSS, private product screens, or a running authenticated Yinstatop session. Where precise typefaces, colors or interaction states were not exposed by the inspected source, that is stated rather than inferred. Public product pages may change over time. Inspiration is about transferable structure and interaction patterns; no brand identity or visual asset should be copied.

## Existing Yinstatop baseline

- **Brand:** Yinstatop / Ultraviolet; the current accent is `#7048db` with dark ink and pale violet surfaces.
- **Type:** Inter is loaded and used for body and display text.
- **Shape and density:** generously rounded cards, soft borders and spacious page gutters. Current dashboard components use a familiar sidebar-plus-main-content structure.
- **Homepage story:** creator discovery, verified signals, rankings and brand partnerships.
- **Creator workspace:** Instagram-connected data, dashboard, analytics, rankings, profile, settings, campaigns, applications and messages.
- **Brand workspace:** campaign management and applications, creator discovery, rankings, saved creators and messages.
- **Non-negotiable content principle:** clearly distinguish Meta-verified values, self-reported values and unavailable values. Never imply that a missing metric is zero or invent a comparative score.

## Reference review

The “professional takeaways” and “Yinstatop application” columns are design analysis. They do not assert that the named product exposes Yinstatop data or that its visual system should be copied.

| # | Reference and inspected page | Typography and color evidence | Layout and hierarchy | Navigation and interaction evidence | Professional takeaway | Possible Yinstatop application; avoid copying |
|---:|---|---|---|---|---|---|
| 1 | [Linear — Homepage](https://linear.app/) | The inspected page text does not establish exact font/color tokens. Its copy uses short, high-contrast headline hierarchy. | Product proposition first, supporting explanation and calls to action, followed by a workspace preview. | Product/resource/customer/pricing navigation; product entry and signup actions. | A concrete interface preview explains a product better than abstract feature claims. | Show a truthful Yinstatop creator-to-brand workflow preview; do not reuse Linear’s copy, iconography or interface. |
| 2 | [Linear — Default team pages](https://linear.app/docs/default-team-pages) | Documentation page; precise product font and colors are not specified by its text. | Team home can surface pinned resources, links and members before deeper project content. | Team pages, links/shortcuts and members/docs views. | A workspace landing page should answer “where am I and what can I do here?” | Organize dashboard entry points around creator analytics or brand campaigns; don’t copy its navigation labels. |
| 3 | [Linear — UI refresh](https://linear.app/changelog/2026-03-12-ui-refresh) | Changelog describes a dimmer sidebar and consistent icon treatment; no exact palette values stated. | Consistent headers and view controls; content is visually prioritized over chrome. | Refined icons, keyboard shortcuts, and cohesive navigation/views. | Reduce competing UI chrome and make page controls predictable. | Keep dashboard sidebars quiet and align page titles, filters and actions; retain Yinstatop’s own purple identity. |
| 4 | [Modash — Influencer discovery](https://www.modash.io/features/influencer-discovery) | Inspected page did not disclose exact typeface or UI token values. | Discovery/vetting/management are presented as a connected creator workflow. | Feature navigation links discovery with management, tracking and payment capabilities. | Explain the path from finding a creator to acting on the fit. | Connect Brand discovery to profile review, saving and campaign invitation; do not imply unsupported workflow capabilities. |
| 5 | [Modash — Find influencers](https://www.modash.io/find-influencers) | Exact type and palette are not established in the extracted text. | Search and filters lead into creator result/profile cards with audience and category context. | Search/filter/browse patterns and profile entry points. | Discovery works best when filters and results remain understandable together. | Keep Brand filters visible and show the provenance of verified versus creator-entered fields. Do not reuse example figures. |
| 6 | [Modash — Pricing and capabilities](https://www.modash.io/pricing) | Exact font/color values are not stated in the inspected content. | Capability groupings distinguish discovery, management and tracking work. | Feature and plan navigation expose distinct user jobs. | Separate jobs into clear product areas rather than a wall of features. | Make “Discover,” “Campaigns” and “Measure” destinations legible in Brand navigation; don’t reproduce pricing or claims. |
| 7 | [Attio — Homepage](https://attio.com/) | Text extraction does not establish exact type or palette. Product narrative is broken into short sections. | A context-first message is followed by product-oriented proof and use cases. | Product, ecosystem and getting-started navigation. | Pair positioning with proof of how the product helps. | Introduce Yinstatop’s data trust model on the homepage alongside the workflow; no borrowed visuals. |
| 8 | [Attio — Navigating Attio](https://attio.com/help/reference/attio-101/introduction-to-navigating-attio) | Help documentation; exact interface colors/fonts are not stated. | Describes a persistent sidebar with a main content panel. | Expandable workspace navigation, global search/command access, record directories. | Persistent navigation and global search lower the cost of moving around complex workspaces. | Consider clear dashboard navigation and contextual search if the existing search is made functional; don’t add controls without behavior. |
| 9 | [Attio — MCP prompts and best practices](https://attio.com/help/reference/how-to-guides/attio-mcp-prompts-and-best-practices) | Documentation text does not specify UI typography or colors. | Guidance is structured around context and specific work outcomes. | Describes controlled, context-aware operations. | Good workflow design makes scope and consequences clear. | Apply this to campaign and creator actions with explicit context/confirmation; not a visual template. |
| 10 | [TrustMRR — Homepage](https://trustmrr.com/) | Extracted copy does not determine exact font or color tokens. | Search and listed entities are paired with compact summary fields. | Search, add/list, category/statistics/dashboard routes. | A data marketplace should expose why an item is worth opening. | Creator cards can show only verified, permitted summary fields plus a source cue; never copy site data or imply MRR-like scores. |
| 11 | [TrustMRR — Stats](https://trustmrr.com/stats) | Exact type/colors are not stated in page text. | Comparative charts have labels, controls and leaderboard context. | Tabs, filters/inputs and category routes. | Explain chart scope and let people understand what is being compared. | Label ranking cohort, calculation date and provisional status; never fabricate comparative axes or values. |
| 12 | [TrustMRR — Company detail](https://trustmrr.com/startup/outrank) | Exact styles are not established by text extraction. | Summary, rank, metric details, owner context and data freshness are grouped. | Detail page links back into the directory and supporting views. | Provenance and last-updated context help people judge data quality. | Show Instagram data source, sync time and unavailable metrics near profile values; do not borrow this page’s content. |
| 13 | [TrustMRR — Get-startup API docs](https://trustmrr.com/docs/api/get-startup) | API documentation, not a visual design reference. | Field schema communicates rank, source/date and nullable values. | Endpoint/field reference. | Nullable values should remain semantically distinct from zero. | Carry this principle into analytics cards, charts and ranking explanations; do not borrow API wording. |
| 14 | [Stripe — Homepage](https://stripe.com/) | Locale-specific page text; exact design tokens are not reliably available from extracted text. | Product/solution/resource hierarchy leads to product explanations and proof points. | Hierarchical navigation grouped by product and audience. | A large offering can remain navigable when categories are clear. | Use distinct Creator and Brand information architecture while retaining a shared visual system; do not mimic Stripe’s styling. |
| 15 | [Stripe — Products](https://stripe.com/products) | Extracted text does not specify precise font/color tokens. | Capability catalogue organizes products into discoverable groups. | Product categories and detail routes. | Group tools by user need and make the next step obvious. | Group Creator analytics by profile, content and performance; organize Brand functions by discovery and campaign lifecycle. |
| 16 | [Stripe Marketplace — Syft Analytics](https://marketplace.stripe.com/apps/syft-analytics) | The opened page exposed little readable text, so typography/colors could not be assessed. Search-result description mentions dashboards, visualizations and period reports. | Evidence is limited to the listing’s analytics description. | Marketplace listing context only. | Analytics descriptions should tell users what can be monitored and over what period. | Distinguish account-level reporting windows from media lifetime values; visual claims require direct review before adopting. |
| 17 | [Contra — Homepage](https://contra.com/) | Exact typeface and colors are not established by extracted text. | Creator work and profiles sit beside search and marketplace calls to action. | Payments/partnerships navigation; post-job and creator-search actions. | A two-sided marketplace should make each audience’s next action clear. | Separate Creator “show your work” and Brand “find a partner” entry points; do not copy Contra assets or claims. |
| 18 | [Contra — Portfolios](https://contra.com/portfolios) | Precise font and palette are not established in the page text. | Portfolio identity and profile information are treated as related but distinct. | Portfolio creation/editing and contact CTA patterns. | A creator’s work deserves a deliberate presentation surface, distinct from account settings. | Keep Creator profile/public portfolio focused on proof and contact while account controls remain in Settings. |
| 19 | [Contra — Portfolio guide](https://contra.com/blog/creating-a-portfolio-for-your-freelance-career) | Editorial article, not an exact UI token reference. | Recommends work, services, recommendations and project highlights. | Calls to action connect viewing work with contacting a creator. | Creator profile pages need a clear narrative and action, not just a metric grid. | Emphasize portfolio, niche and relevant verified performance; never make unsupported endorsement claims. |
| 20 | [Vercel — Homepage](https://vercel.com/) | Extracted page text does not establish exact typography/color values. | Product and developer proof organized under a focused hierarchy. | Products/tools/build/resources navigation. | Technical platforms benefit from clear audience and product categories. | Keep Yinstatop dashboards task-oriented and avoid decorative menus with no destination. |
| 21 | [Vercel — Deployments](https://vercel.com/docs/deployments) | Documentation page; exact UI style is not specified. | Deployment summary surfaces related resources such as middleware, assets and functions. | Inspect/log/promote/redeploy actions are grouped with deployment context. | Put operational controls near the object they affect. | Place sync status/actions beside the connected Instagram account and relevant data; do not introduce unrelated controls. |
| 22 | [Vercel — Projects](https://vercel.com/docs/projects) | Documentation text does not establish precise font/color design. | Project overview groups deployments and project settings. | Project navigation includes domains, environment variables and observability. | Settings should be discoverable by scope and project context. | Organize Creator settings into account, Instagram, privacy and notifications rather than a single long form. |
| 23 | [Vercel — Dashboard redesign](https://vercel.com/blog/dashboard-redesign) | Blog text discusses changes, not complete current design tokens. | Project-specific navigation and deployment overview are described. | Logs integrated into deployment overview; project navigation for domains/configuration. | Keep evidence and actions close to the project state they explain. | Put last successful sync and sync history beside analytics status; don’t copy the Vercel dashboard. |
| 24 | [Mobbin](https://mobbin.com/) | Reference library; exact original product tokens vary by captured app. | Searchable collection of real product screens and flows. | Search and onboarding into captured app references. | Compare real flows, not just isolated hero screenshots. | Use as a later visual QA reference when implementation starts; do not treat a library as evidence of Yinstatop functionality. |
| 25 | [SaaSFrame](https://www.saasframe.io/) | Reference library; typography and palette depend on source screen. | Categorizes landing pages, onboarding, dashboards, settings and empty states. | Browse by screen pattern and product. | Review complete states and flows as well as polished landing pages. | Validate empty/loading/error states for Creator and Brand workflows; no direct copy. |
| 26 | [Awwwards](https://www.awwwards.com/) | Individual websites vary; directory itself is an editorial collection. | Curated site categories include interaction, portfolio and one-page work. | Editorial awards/categories guide exploration. | Motion and visual novelty need to serve a clear information hierarchy. | Consider motion only where it supports discovery or feedback; preserve accessibility and reduced motion. |
| 27 | [Lapa Ninja](https://www.lapa.ninja/) | Source designs vary; this is a screenshot/index library. | Organizes patterns such as hero, CTA, footer, FAQ, About and “how it works.” | Filterable by section, industry, style and platform. | Landing pages can be evaluated section by section. | Review the Yinstatop homepage as a story with distinct proof, workflow and action sections; do not use unrelated templates. |
| 28 | [Layers](https://layers.to/) | Collection spans varied source styles. | Filter tags include dashboard, sidebar, landing page and minimalism. | Tag/filter discovery. | A useful reference workflow lets the team compare like with like. | Compare dashboard density and navigation patterns separately from marketing pages. |
| 29 | [Dribbble](https://dribbble.com/) | Showcase styles vary and are not a consistent product system. | Search/tag discovery surfaces concepts and screens. | Popular tags include dashboard, landing, portfolio and onboarding. | Concept boards can generate visual alternatives. | Treat concepts as mood references only; verify every adopted pattern in a functional application. |

### Research sources with limited evidence

- [Refero](https://refero.design/) and [Land-book](https://land-book.com/) exposed insufficient readable page content in this research pass.
- [Godly](https://godly.website) did not load usable content in this environment.
- [Designspiration](https://www.designspiration.com/) indicated that JavaScript is required; there was not enough usable page content to analyze.
- Image search was unavailable due to rate limiting. No unsupported claims about screenshot inspection are made above.

## Three proposed visual directions

All directions preserve Yinstatop’s current name, logo, purple family, verified-data semantics and existing workflows. The distinction is in layout, typographic emphasis, density and how strongly public rankings shape the product identity.

### Direction A — Editorial Creator Index

**Character:** a considered creator publication crossed with a data directory. Warm, composed, human and portfolio-forward.

- **Visual language:** light paper-like neutral surfaces, deep ink, Yinstatop purple as a precise emphasis. Larger editorial headings paired with compact data labels. Use image and creator work as meaningful content, not decoration.
- **Homepage:** asymmetric but orderly introduction; concise platform proposition; a visible, truthful ranking/creator preview; workflow section explaining discovery, verification and partnership; distinct Creator and Brand actions.
- **Creator Dashboard:** a clear “your account” summary, current verified connection/sync state, then a small set of prioritized insights. Profile/work preview sits alongside metrics, with provenance visible.
- **Brand Dashboard:** campaign pipeline and pending actions first; creator discovery is a strong, persistent next step. Creator cards are visual but measured, with verified-data labels and privacy-respecting summaries.
- **Best for:** a memorable creator-centric marketplace that feels curated and credible.
- **Risks:** large editorial typography and imagery can reduce information density; careful responsive layouts are needed.
- **Reference mix:** Contra portfolio structure, TrustMRR’s freshness/provenance, Modash discovery workflow.

### Direction B — Violet Studio Workspace

**Character:** a calm, precise SaaS workspace. The current Ultraviolet identity remains, with more disciplined spacing and a stronger information system.

- **Visual language:** cool white and pale lilac surfaces, existing purple accent, high-contrast ink, fine dividers and restrained card elevation. Consistent page headers, filter bars, charts and state labels.
- **Homepage:** a confident product explanation followed by an actual-feature workflow preview and public ranking/discovery proof. Navigation and actions distinguish Creators from Brands without duplicating the product.
- **Creator Dashboard:** workspace overview with compact verified metrics, reporting period, sync freshness and clear next action. Analytics uses a consistent grid and charts with explicit metric definitions.
- **Brand Dashboard:** campaign overview, application queue and creator search as separate work areas. Filter and table/card density can adapt to task; save/compare actions remain contextual.
- **Best for:** a coherent, scalable experience across many existing dashboard routes and responsive sizes.
- **Risks:** dashboard conventions can feel generic unless Yinstatop’s ranking explanation, provenance cues and creator profile treatment are distinctive.
- **Reference mix:** Linear’s restrained navigation/content hierarchy, Attio’s persistent workspace context, Modash’s discovery controls.

### Direction C — Signal & Ranking System

**Character:** a distinctive performance platform where ranking context is the signature. Confident and energetic, but not gamified.

- **Visual language:** retain purple as the brand anchor; add one restrained supporting signal color for status/visualization only. Strong typographic hierarchy for positions and chart labels, with quiet neutral containers. Avoid glowing gradients, decorative score rings and unsupported “AI” language.
- **Homepage:** lead with how creator discovery and rankings work; show a real ranking sample only when eligible data exists, with provisional states and methodology explained. Provide separate entry points for creator growth and brand discovery.
- **Creator Dashboard:** “your performance” and “your context” are distinct. Actual profile/media values, historical changes and cohort comparisons are never conflated. Show “not enough data” when appropriate.
- **Brand Dashboard:** rankings and discovery can be compared through transparent filters. Profiles explain data freshness, metric sharing and availability before any action.
- **Best for:** clear product differentiation and stronger recognition around Yinstatop’s ranking feature.
- **Risks:** score-led design can imply precision or competition beyond the available evidence. It requires careful wording and transparent eligibility rules.
- **Reference mix:** TrustMRR’s explicit data context, Linear’s visual restraint and Modash’s search workflow.

## Comparison

| Criterion | A — Editorial Creator Index | B — Violet Studio Workspace | C — Signal & Ranking System |
|---|---|---|---|
| Brand distinctiveness | High; creator work and editorial framing lead | Medium; relies on disciplined Yinstatop details | High; ranking/provenance becomes signature |
| Dashboard scalability | Medium | High | Medium-high |
| Creator warmth | High | Medium-high | Medium |
| Brand operational clarity | Medium-high | High | High if comparisons stay transparent |
| Fit with existing Ultraviolet tokens | Good with careful surface/type tuning | Very high | High, with restrained extra chart/status color |
| Risk of “generic SaaS” | Low | Medium | Low |
| Risk of overclaiming metrics | Low-medium | Low | Highest; requires explicit cohort and availability labels |
| Lowest-risk implementation path | Medium | High | Medium |

## Recommendation for approval

**Recommended starting point: Direction B — Violet Studio Workspace**, with selective editorial treatment from Direction A for the public homepage and Creator profiles. This builds on existing tokens and dashboard structure, supports the many current routes, and leaves room for Yinstatop’s verified-data and ranking rules to create distinctiveness without turning metrics into spectacle.

Direction C is a strong alternative if ranking is intended to be Yinstatop’s primary brand signature. Direction A is the strongest alternative if creator identity and portfolio presentation should lead over analytics density.

## Approval checkpoint

Please choose one direction before implementation:

1. **A — Editorial Creator Index**
2. **B — Violet Studio Workspace** (recommended)
3. **C — Signal & Ranking System**
4. **Hybrid** — name the direction to use for the homepage, Creator Dashboard and Brand Dashboard.

Once approved, implementation can proceed on `feat/professional-ui-redesign`. This research phase has not changed application UI, authentication, API behavior, Instagram integration, database schema, or deployment configuration.
