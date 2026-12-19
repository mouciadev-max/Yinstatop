# Yinstatop — Meta App Review and Business Verification guide

Updated 19 December 2026. This guide applies to the existing Instagram API with Unified Login configuration, using Meta Graph API v27.0. Yinstatop authenticates users with its own Creator accounts and allows optional Instagram authorization from Creator Settings.

## 1. Understand the approval requirements

| Requirement | For independent Creators | Current app status |
| --- | --- | --- |
| Eligible professional Instagram account | Creator or Business type, with access to its owning business portfolio | Must be confirmed for each external account |
| `instagram_basic` | Advanced Access through App Review | Dashboard status unconfirmed |
| `instagram_manage_insights` | Advanced Access through App Review | Dashboard status unconfirmed |
| Business Verification | Complete verification of the business owning the Meta app | Unconfirmed |
| Tech Provider business-use classification | Appropriate for an application serving other businesses' data | Confirm the app's classification in Meta Dashboard |
| Separate Tech Provider Access Verification | Retired under Meta's October 2026 change | No separate legacy Access Verification submission needed |
| Live mode | Required for non-role users under the Unified Login product guidance, subject to app-type dashboard controls | Unconfirmed |
| Live test with a non-role account | Required for Yinstatop's release acceptance | Pending |

Meta's current Unified Login documentation supports client-owned professional accounts and Instagram or Facebook sign-in. A linked Facebook Page is unnecessary for this product. The two required permissions are the `instagram_*` variants used by Unified Login. The separate `instagram_business_*` variants belong to the direct Instagram Login setup. See [Unified Login permissions](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/permissions) and [eligibility](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/eligibility-and-troubleshooting).

**October 2026 policy update.** Meta's current [Access Verification documentation](https://developers.facebook.com/documentation/development/release/access-verification) marks the independent Access Verification process as retired and links to its [October 9 announcement](https://developers.facebook.com/blog/post/2026/10/09/retiring-access-verification-for-tech-provider-apps). Older Tech Provider pages still describe the former process. Verify the app's business-use classification, complete Business Verification, and request Advanced Access. The retirement does not remove those approval requirements or ongoing data-use obligations. See [Meta developer news](https://developers.meta.com/resources/blog/?q=vi) and [Business Verification](https://developers.facebook.com/documentation/development/release/business-verification).

## 2. Complete Business Verification

1. Sign in at [Meta App Dashboard](https://developers.facebook.com/apps/) as an administrator and open the existing Yinstatop app (ID `1147881877886866`). Keep the existing Unified Login product.
2. Open **Settings → Basic → Verification**. Select **Start Verification** or **Business Verification** and confirm the actual business portfolio that owns the app. The administrator completing the process needs business-level admin access.
3. In [Meta Business Settings Security Center](https://business.facebook.com/settings/security), select the same portfolio. In Business Suite, **Settings → Business info → Business verification status → View details** is another entry point if available.
4. Review the legal business name, real address, contact phone, country, website and business identifiers in the verification form. Use the details supported by the business's genuine official documents. If the website is requested, enter the actual accessible HTTPS Yinstatop site.
5. Select **Start verification**. Follow the country/entity-specific form and submit only the documents requested by Meta. Examples of possible evidence include a business registration or incorporation certificate, official tax registration or business license, and matching address or phone evidence. Accepted documents and confirmation methods depend on country and organization type; consult the dashboard's exact list. Do not invent a company identity, purchase verification, or upload documents belonging to someone else.
6. Complete the offered confirmation method and check the status in Security Center. Return to app Basic Settings and verify that the owning business shows as verified. Resolve any mismatched details or restrictions identified by Meta. If the app appears Ineligible, check ownership and the app's verification entry point before starting a support case.
7. Review the app's business-use classification. Where Meta offers an explicit Tech Provider upgrade or selects that classification during Advanced Access requests, use the classification appropriate to serving external Creators. The old separate Access Verification form is no longer a prerequisite.

Sources: [Meta Business Verification](https://developers.facebook.com/documentation/development/release/business-verification), [Meta Business Suite settings](https://business-auth.facebook.com/business/learn/lessons/introduction-meta-business-suite), and the [Business Verification document guidance](https://developers.facebook.com/docs/threat-exchange/getting-access) (business-document section). Use the country-specific verification form as the authoritative document list.

## 3. Verify the application and configuration

1. Navigate to **Use cases → Manage messaging & content on Instagram → Customize → API setup with Unified login**. Under **Configure your app**, select existing configuration `1029348472848229` and confirm it is Instagram Login Compatible.
2. Verify the Instagram asset selection, the system-user access token type, selected expiration and the two analytics permissions. Use the configuration's edit controls to remove unnecessary privileges if allowed. Meta's default configuration may include additional permissions, so inspect the actual consent screen. Yinstatop does not use Instagram DMs, publishing, advertisements or comment moderation for its analytics service. If the configuration requires an unrelated permission, clarify the supported configuration with Meta before requesting approval for it.
3. For beta review testing, the canonical Preview is `https://yinstatop-git-feat-professional-e5130a-mouciadev-maxs-projects.vercel.app`. Confirm the corresponding Preview deployment points to **yinstatop-beta** only. Under Vercel Project Settings → Environment Variables, choose Preview and verify `DATABASE_URL` against the ignored beta environment. Add `NEON_BETA_BRANCH_ID=br-polished-butterfly-becvg7v2` and `NEON_BETA_PROJECT_ID=solitary-paper-20639286` for that Preview, then redeploy the newest reviewed commit. The Instagram routes verify the actual Neon identity before creating an OAuth flow, linking or synchronizing. The exact registered OAuth callback is `/api/auth/instagram/callback` on the Preview origin. For a later public release, register the intended final HTTPS host and use the matching environment variables.
4. Ensure webhook challenge verification, signed POST handling, privacy policy (`/privacy`), data deletion instructions (`/data-deletion`), deauthorization (`/api/instagram/deauthorize`) and deletion callback (`/api/instagram/data-deletion`) are reachable on the intended review/release host. Meta service callbacks and privacy/data deletion pages need accessible routes. Arrange approved reviewer access to any protected Preview before submitting, without distributing private developer credentials or removing protection indiscriminately. No Instagram webhook messaging subscription is needed for the current analytics functionality.
5. In **Settings → Basic**, supply the existing Yinstatop app icon, accurate app category, working business contact email, website, privacy policy and data deletion settings requested by Meta. Complete applicable platform data-handling questions accurately. Keep the real provider data source, opt-in public ranking consent and Brand sharing controls documented.
6. In Development mode, invite a real authorized professional account as a tester under **Generate access tokens** / Instagram test accounts, and accept the invitation as that account. This account must have access to its own owning portfolio. Use the application connection flow so the app receives its own code and token. Do not use a dashboard-generated shared token. Meta's Unified Login setup advises using a real professional test account, rather than Meta synthetic Test Users.

See [Meta Unified Login setup](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started) and [troubleshooting](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/eligibility-and-troubleshooting).

## 4. Complete genuine pre-review verification

- [ ] Confirm the deployed app and database are the authorized beta environment.
- [ ] Sign in as a dedicated Yinstatop Creator using the normal authentication path.
- [ ] Connect a dedicated eligible Instagram professional account using its owning portfolio.
- [ ] Confirm the callback reaches the application, state is consumed, the selected account belongs to the Creator and a connection with encrypted token exists.
- [ ] Inspect token validity, app identity, actual granted permissions, and token expiration using safe server-side Meta API calls.
- [ ] Confirm profile, follower/following counts, media and genuine available account/media Insights. Missing metrics remain unavailable, while actual zeroes remain zero.
- [ ] Confirm initial and manual sync, correct timestamps, account and media reporting periods, Creator Analytics and Profile, and the connection after logout/login.
- [ ] Confirm only authorized metrics appear in rankings and in Brand Discovery, according to consent and sharing preferences.
- [ ] Test revoke/disconnect and deletion on a dedicated disposable integration account with approval. Verify public-ranking removal.
- [ ] Verify a reviewer can access the actual app from outside the developer's machine, sign in and reproduce both walkthroughs.

The beta connection and callback persistence are currently unconfirmed. Record permission evidence only after the above live checks succeed. Existing staging connections must not be reused as disposable test accounts.

## 5. Submit each permission for Advanced Access

1. Open the existing Unified Login product's **Complete App Review → Go to app review**. Alternatively use **App Review → Permissions and Features** to find the two requested permissions. Confirm each current access level. If Advanced Access is already granted, verify it and avoid duplicate requests.
2. Start or edit the App Review request. Complete the app settings and reviewer verification details. The exact dashboard flow may vary by app type.
3. Provide the review website URL, exact steps from Creator login to successful authorized data display, and a dedicated reviewer login through Meta's secure verification details form. Do not put its password in the repository, video or report. If the review environment uses Vercel protection, arrange reviewer access and validate the gate externally first.
4. Include the permission description and separate genuine screen recording for `instagram_basic` and `instagram_manage_insights`. Demonstrate at least one successful API-backed use for each permission. Explain the optional consent, privacy controls and removal procedure.
5. Complete Meta's data-handling and compliance questions, confirm the allowed usage, and submit only when both demos are repeatable. Follow the status under **App Review → Requests** and the developer alerts. Respond to reviewer feedback with corrected evidence as needed.
6. After both Advanced Access approvals and Business Verification are confirmed, enable Live mode through the app dashboard where applicable. Some business app types use permission access levels as their availability controls. The Unified Login product's non-role client documentation calls for Live mode. Confirm the actual app's available controls before switching.
7. Finally test with a consenting real Creator who is outside the developer/tester group and owns or manages a separate eligible portfolio. Verify account-specific token and isolation, initial profile/Insights sync, manual refresh, privacy and revocation. Record the verified release result. No approval or live-mode change is performed by this guide.

Sources: [Instagram App Review](https://developers.facebook.com/documentation/instagram-platform/app-review), [App Review introduction](https://developers.facebook.com/docs/resp-plat-initiatives/app-review/introduction/), [App modes](https://developers.facebook.com/documentation/development/build-and-test/app-modes), [reviewer access mistakes](https://developers.facebook.com/docs/app-review/submission-guide/common-mistakes/).

## 6. Permission-specific reviewer scripts

Use an authorized beta Creator/account combination. These are scripts for future real recordings; no video or successful connection has been simulated as review evidence. Record each actual workflow in English at 1920 × 1080 with clear captions, approximately two to three minutes each. Pause capture while entering passwords, OTPs, access credentials or personal details unrelated to the review. Do not show developer tools containing tokens or OAuth query values.

### `instagram_basic` — profile and media access

Suggested description for Meta (confirm against actual successful integration before submission):

> Yinstatop helps Creators manage their professional profile and discover relevant Brand collaborations. When a Creator voluntarily connects an Instagram professional account, Yinstatop uses this permission to import the authorized account's profile details, audience size and available media metadata. The Creator can inspect this information in their workspace and manage their consent. The integration does not publish posts or send Instagram messages.

| Time | On-screen action | Caption |
| --- | --- | --- |
| 0:00–0:15 | Homepage and Creator sign-in entry | Yinstatop helps Creators and Brands collaborate. |
| 0:15–0:35 | Sign in, open Creator Settings and connection guidance | Connecting a professional Instagram account is optional. |
| 0:35–1:10 | Click Connect Instagram, show actual Meta login/consent, select the correct portfolio and professional account | Meta grants access to the Creator's own authorized profile and media. |
| 1:10–1:35 | Return to Yinstatop; select account if required; wait for sync | Yinstatop retrieves account details using `instagram_basic`. |
| 1:35–2:00 | Show real username, profile image, follower/following counts and media where returned | Verified profile information is imported from Instagram. |
| 2:00–2:20 | Show privacy choices, Settings disconnect control and data deletion policy | The Creator controls sharing and can remove the connected data. |

Evidence checklist:

- [ ] Visible genuine authorization and account selection.
- [ ] Actual connected account and returned profile/media information.
- [ ] Successful sync and source label.
- [ ] Connection consent and removal options visible.
- [ ] No credential exposure, unrelated accounts or mock content.

### `instagram_manage_insights` — analytics access

Suggested description for Meta (confirm against actual successful integration before submission):

> Yinstatop uses Instagram Insights to help authorized Creators understand their Instagram content and account performance. After consent, the Creator Analytics workspace displays metrics supplied by Meta for the connected professional account, including available reach, views, shares, saves and interactions. Creators can refresh their authorized analytics, distinguish missing metrics from measured zeroes, and control whether selected data is shared with Brands or published in rankings.

| Time | On-screen action | Caption |
| --- | --- | --- |
| 0:00–0:20 | Homepage, sign in as the authorized Creator | Yinstatop helps Creators understand performance and collaborate with Brands. |
| 0:20–0:50 | In Settings show the authorized connection and genuine Meta consent for the Insights permission | The Creator authorizes access to their professional account's Insights. |
| 0:50–1:15 | Click Refresh analytics after cooldown; show progress and persisted success or available partial result | Yinstatop requests fresh authorized Instagram analytics. |
| 1:15–1:55 | Open Creator Analytics, show account reporting period, charts and real available metrics | Account Insights describe the selected reporting period. |
| 1:55–2:20 | Open media performance, show actual supported lifetime metrics for a post or carousel | Media Insights describe lifetime performance of individual media objects. |
| 2:20–2:40 | Show last successful sync, unavailable/zero distinction, sharing and privacy controls | Creators can control data sharing and remove their Instagram connection. |

Evidence checklist:

- [ ] Permission consent and actual successful Meta Insights response verified by the backend.
- [ ] Real account-level and media-level values visible with clear periods.
- [ ] Manual refresh and updated successful synchronization time visible.
- [ ] Unavailable values and genuine zeroes accurately represented.
- [ ] No credential exposure or unrelated permissions requested.

Submit the two videos on their corresponding permission forms. Keep the reviewer steps consistent with the recorded application. Meta reviews the actual ability to reproduce each permission use; approval of one permission does not establish approval of the other.
