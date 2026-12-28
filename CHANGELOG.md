# @omnidotdev/arbor-app

## 0.2.1

### Patch Changes

- [#115](https://github.com/omnidotdev/arbor-app/pull/115) [`0ab0466`](https://github.com/omnidotdev/arbor-app/commit/0ab04663ce7a786a74b57321340b22780650edb9) Thanks [@coopbri](https://github.com/coopbri)! - Self-hosted installs no longer trust a client-sent `cf-connecting-ip` header for sign-in rate limits and session IPs. Set `TRUSTED_PROXY_HEADERS=cf-connecting-ip` when the app runs behind Cloudflare.

- [#114](https://github.com/omnidotdev/arbor-app/pull/114) [`112fd3e`](https://github.com/omnidotdev/arbor-app/commit/112fd3e90eb1773559fa20d351e2e36a7bb98e2b) Thanks [@coopbri](https://github.com/coopbri)! - Repositories you collaborate on keep showing in your repository list, token picker and graph.

- [#109](https://github.com/omnidotdev/arbor-app/pull/109) [`44298cf`](https://github.com/omnidotdev/arbor-app/commit/44298cfcb034b1a4f3b40becee7cda641c4344fd) Thanks [@coopbri](https://github.com/coopbri)! - Comments and reviews now show each person's Omni account name and photo instead of their handle.

- [#112](https://github.com/omnidotdev/arbor-app/pull/112) [`47248fe`](https://github.com/omnidotdev/arbor-app/commit/47248fe82a8106946e4ab73c0f33e01f6550cce4) Thanks [@coopbri](https://github.com/coopbri)! - The home page now says the org-wide graph comes with Pro and blast-radius tracing with Team.

- [#111](https://github.com/omnidotdev/arbor-app/pull/111) [`65a3c85`](https://github.com/omnidotdev/arbor-app/commit/65a3c85ea27cb5ba3cc6c8f8b86601b4b5118f9a) Thanks [@coopbri](https://github.com/coopbri)! - A workspace address typed with capital letters, like /@Acme, now opens the workspace at its lowercase address.

- [#117](https://github.com/omnidotdev/arbor-app/pull/117) [`98a03b0`](https://github.com/omnidotdev/arbor-app/commit/98a03b0eb4e340794a88c176dd287dd4e8ca081b) Thanks [@coopbri](https://github.com/coopbri)! - The home and beta application pages no longer show how many people have signed up.

- [#77](https://github.com/omnidotdev/arbor-app/pull/77) [`9cc826e`](https://github.com/omnidotdev/arbor-app/commit/9cc826ecfdcecaa7c9dbbe2e7c1aeb11b9917e70) Thanks [@coopbri](https://github.com/coopbri)! - Buttons, inputs, and cards now use the shared Omni components, so they match the rest of Omni.

  Press `?` anywhere, or pick "Keyboard shortcuts" in the command palette, to see every keyboard shortcut.

## 0.2.0

### Minor Changes

- [#107](https://github.com/omnidotdev/arbor-app/pull/107) [`55ca487`](https://github.com/omnidotdev/arbor-app/commit/55ca487dee7d1f3811d41b03463124c928d5ff8b) Thanks [@coopbri](https://github.com/coopbri)! - Repository settings now list the Omni products connected to a repository and what each may do. An administrator can turn a product's merging on or off, or remove it.

### Patch Changes

- [#104](https://github.com/omnidotdev/arbor-app/pull/104) [`7584517`](https://github.com/omnidotdev/arbor-app/commit/7584517a9445996f94003fa26e887421513d7bf0) Thanks [@coopbri](https://github.com/coopbri)! - Build the app on the same Node runtime it runs on, so every server dependency ships with it and pages that need one no longer fail in production.

- [#100](https://github.com/omnidotdev/arbor-app/pull/100) [`e50ed43`](https://github.com/omnidotdev/arbor-app/commit/e50ed433f0233884a11fc2121d3289c106b538d3) Thanks [@coopbri](https://github.com/coopbri)! - Signing in to Arbor works again. After the last update, signing in could bring you back to the same page still signed out; Arbor now picks up your sign-in as before.

- [#103](https://github.com/omnidotdev/arbor-app/pull/103) [`170eee3`](https://github.com/omnidotdev/arbor-app/commit/170eee3238e10a687a2531a63db48f46c5e27c88) Thanks [@coopbri](https://github.com/coopbri)! - Changing a repository's visibility in its settings now uses the API's dedicated visibility change, so a refused change, such as making a repository private past your plan's private repository limit, shows why it failed instead of silently doing nothing

- [#106](https://github.com/omnidotdev/arbor-app/pull/106) [`bb5c200`](https://github.com/omnidotdev/arbor-app/commit/bb5c200713ee84699226f8637a9d2b5d13e598b2) Thanks [@coopbri](https://github.com/coopbri)! - The app now serves its own robots.txt and sitemap.xml, so search engines find its public pages at their current address. The structured data in each page's head is now escaped safely.

- [#108](https://github.com/omnidotdev/arbor-app/pull/108) [`c20aef1`](https://github.com/omnidotdev/arbor-app/commit/c20aef1ad26c5a3e3466e1b151e195f4a4c3c605) Thanks [@coopbri](https://github.com/coopbri)! - Stay signed in when you sign in to another Omni app.

- [#105](https://github.com/omnidotdev/arbor-app/pull/105) [`f5af331`](https://github.com/omnidotdev/arbor-app/commit/f5af3319ecc9954faec02c41244a201533886b01) Thanks [@coopbri](https://github.com/coopbri)! - Updates TanStack Start to fix a cross-site scripting issue.

## 0.1.1

### Patch Changes

- [#98](https://github.com/omnidotdev/arbor-app/pull/98) [`3786dba`](https://github.com/omnidotdev/arbor-app/commit/3786dba9b1aa99eb50ca23a77f059a2c1e1d53f7) Thanks [@coopbri](https://github.com/coopbri)! - Restore a sign-in that ended in Omni (signed out and in again elsewhere) instead of showing pages with no workspaces. One tab signs in again and the others follow, so signing in again in several tabs no longer fails. If that does not work, the page offers a "Sign in again" button.

## 0.1.0

### Minor Changes

- [#82](https://github.com/omnidotdev/arbor-app/pull/82) [`bb60c09`](https://github.com/omnidotdev/arbor-app/commit/bb60c09dac2f99e0c58ce9501a4dde4ff98eb445) Thanks [@coopbri](https://github.com/coopbri)! - Links from Arbor to your Omni account (Manage account, workspaces, Upgrade, Manage subscription) now open it as the same account you use in Arbor, even when another account is signed in on the browser

- [#70](https://github.com/omnidotdev/arbor-app/pull/70) [`66f73ea`](https://github.com/omnidotdev/arbor-app/commit/66f73ea9b6643efca47f13fb732d27930edc7690) Thanks [@coopbri](https://github.com/coopbri)! - Workspace owners and admins can move a repository to another of their workspaces from its settings (**Move repository**). The confirm names the target and what changes, and you land on the repository in its new workspace. Old links to a moved repository now redirect to the same page where it lives now.

### Patch Changes

- [#89](https://github.com/omnidotdev/arbor-app/pull/89) [`3e2bb41`](https://github.com/omnidotdev/arbor-app/commit/3e2bb41720ff1325e4ba1de7b57e59e49714548a) Thanks [@coopbri](https://github.com/coopbri)! - Pages left open for a while keep working: the app renews its sign-in in the background and retries a refused request once with the renewed sign-in, instead of showing a session expired screen

- [#85](https://github.com/omnidotdev/arbor-app/pull/85) [`a0cde33`](https://github.com/omnidotdev/arbor-app/commit/a0cde33257a4ed1a5f26b31445871e78754d2bec) Thanks [@coopbri](https://github.com/coopbri)! - A tab left open across an update now moves onto the latest version: coming back to an idle tab reloads it, and while something would be lost (typed text, a running request, or an open dialog) a "Arbor has been updated" notice offers a Reload button. A page that hits a file removed by an update reloads once instead of showing an error

- [#97](https://github.com/omnidotdev/arbor-app/pull/97) [`2e4870f`](https://github.com/omnidotdev/arbor-app/commit/2e4870fe81a1d51baef7179ae6a65a11efc7f330) Thanks [@coopbri](https://github.com/coopbri)! - The "has been updated" notice no longer appears when nothing you use changed, and Reload always lands on the new version

- [#68](https://github.com/omnidotdev/arbor-app/pull/68) [`a5f0586`](https://github.com/omnidotdev/arbor-app/commit/a5f05861e267dd12e2aaf0c46aa8fb5a9c967c01) Thanks [@coopbri](https://github.com/coopbri)! - Signed-in users who do not have closed-beta access yet are now taken straight to the application page when they open an Arbor page, instead of seeing a page that cannot load.

- [#87](https://github.com/omnidotdev/arbor-app/pull/87) [`0c4ef6a`](https://github.com/omnidotdev/arbor-app/commit/0c4ef6a19f0bbde43060d990737fd137fed0349c) Thanks [@coopbri](https://github.com/coopbri)! - The favicon, app icons, and the logo in the header, sidebar, footer, and 404 page now use Arbor's current logo.

- [#91](https://github.com/omnidotdev/arbor-app/pull/91) [`01e872f`](https://github.com/omnidotdev/arbor-app/commit/01e872fb867c2f48dec355b3df59c5caf5f7552b) Thanks [@coopbri](https://github.com/coopbri)! - Deleting a repository, deleting a branch, removing a branch protection rule, and removing a repository from a project now all ask for confirmation in a dialog that names what is being removed. Deleting a repository still requires typing its full name, the dialog can no longer be closed while the delete is in progress, and a failed delete now shows an error you can retry from.

- [#78](https://github.com/omnidotdev/arbor-app/pull/78) [`21de6be`](https://github.com/omnidotdev/arbor-app/commit/21de6beb282de616a01b90132f8146129c20e87a) Thanks [@coopbri](https://github.com/coopbri)! - Arbor now follows your Omni session: switching accounts or signing out in another Omni app switches or signs out here too, the next time you come back to the tab

- [#92](https://github.com/omnidotdev/arbor-app/pull/92) [`f7cf061`](https://github.com/omnidotdev/arbor-app/commit/f7cf06107f397989a05a48af5e8394104c73ccd0) Thanks [@coopbri](https://github.com/coopbri)! - Pages no longer flash an empty state before their data loads: the commit history no longer shows "No commits yet", a workspace no longer shows "No repositories in this workspace yet", a pull request no longer shows "No reviews yet", and repository settings no longer show blank name fields or "No protection rules" while loading

- [#71](https://github.com/omnidotdev/arbor-app/pull/71) [`4bdd480`](https://github.com/omnidotdev/arbor-app/commit/4bdd4803be3687ab62f51188ab6c7b921173034e) Thanks [@coopbri](https://github.com/coopbri)! - Dropdowns now match the rest of the interface.

- [#93](https://github.com/omnidotdev/arbor-app/pull/93) [`05d14ee`](https://github.com/omnidotdev/arbor-app/commit/05d14eefa5742488a92c1b246bc39b76a6a413c9) Thanks [@coopbri](https://github.com/coopbri)! - Share images now get a new URL whenever they change, so link previews on Threads, X, LinkedIn, and chat apps show the current card instead of a cached one. The site and beta-apply cards use fingerprinted asset URLs, and repository cards carry a version that changes with the card's design

- [#94](https://github.com/omnidotdev/arbor-app/pull/94) [`59c1f29`](https://github.com/omnidotdev/arbor-app/commit/59c1f29283e6d56225146ccde016fee92d5cf65e) Thanks [@coopbri](https://github.com/coopbri)! - Share images render with a font bundled into the app instead of one fetched from an outside service, so they keep rendering, and look the same, if that service changes or is down

- [#63](https://github.com/omnidotdev/arbor-app/pull/63) [`47f0e6e`](https://github.com/omnidotdev/arbor-app/commit/47f0e6e2b80914d4f75b5dfab23740dd3c740898) Thanks [@coopbri](https://github.com/coopbri)! - Buy and manage plans on the Omni account hub. The pricing page's paid plans now open the hub's confirm step for that plan and workspace, "New workspace" opens the hub's workspaces console, and Manage billing on a workspace's dashboard opens plan management on the hub; each comes back to Arbor. The in-app checkout, billing portal, and cancel and renew actions are removed.

- [#86](https://github.com/omnidotdev/arbor-app/pull/86) [`bd2d642`](https://github.com/omnidotdev/arbor-app/commit/bd2d64290d0bb121f569499edae06089c4654e25) Thanks [@coopbri](https://github.com/coopbri)! - The pricing page shows your current plan correctly whatever form the billing service sends it in.

- [#66](https://github.com/omnidotdev/arbor-app/pull/66) [`3431575`](https://github.com/omnidotdev/arbor-app/commit/34315758697294350d0bc5502537db5ff09c3552) Thanks [@coopbri](https://github.com/coopbri)! - Stop writing users' email addresses to the logs: a failed sign-in token check logs only the error message, not the user's email and name, by moving to `@omnidotdev/providers` v0.2.0.

- [#65](https://github.com/omnidotdev/arbor-app/pull/65) [`043d53d`](https://github.com/omnidotdev/arbor-app/commit/043d53d80c00ba4b92f8790aca10ccae7e681f3c) Thanks [@coopbri](https://github.com/coopbri)! - Fix pages failing to load (HTTP 431) for accounts that belong to many workspaces

- [#80](https://github.com/omnidotdev/arbor-app/pull/80) [`2ad5d19`](https://github.com/omnidotdev/arbor-app/commit/2ad5d195374a99c7509959993a5a1f6a26b47eb9) Thanks [@coopbri](https://github.com/coopbri)! - Sign-in session data sent to the browser no longer includes the session token

- [#81](https://github.com/omnidotdev/arbor-app/pull/81) [`8b06a62`](https://github.com/omnidotdev/arbor-app/commit/8b06a623d33de3d4283bbb9b788043febb6d44b2) Thanks [@coopbri](https://github.com/coopbri)! - Sign-in session tokens stay out of reach of scripts running on the page.

- [#90](https://github.com/omnidotdev/arbor-app/pull/90) [`b43e157`](https://github.com/omnidotdev/arbor-app/commit/b43e157eac95e05b82814c65b7ccb8b68bb518b5) Thanks [@coopbri](https://github.com/coopbri)! - On a phone, the sidebar's open button is now announced by screen readers, and opening a dialog never moves the page behind it.

- [#84](https://github.com/omnidotdev/arbor-app/pull/84) [`f81b485`](https://github.com/omnidotdev/arbor-app/commit/f81b4858c60824a332afb564f54ce902940d8d3a) Thanks [@coopbri](https://github.com/coopbri)! - Opening a signed-in page while signed out, such as a link from a notification email, now signs you in and returns you to that page instead of dropping you on the home page.

- [#67](https://github.com/omnidotdev/arbor-app/pull/67) [`fa9f4d5`](https://github.com/omnidotdev/arbor-app/commit/fa9f4d54467d5b117de0dadd39a290cf4b5b8b5b) Thanks [@coopbri](https://github.com/coopbri)! - Fix signed-in pages such as Repositories sometimes loading with an authorization error: pages now always render with your session, and a page load refreshes your sign-in at most once.

- [#64](https://github.com/omnidotdev/arbor-app/pull/64) [`69136f5`](https://github.com/omnidotdev/arbor-app/commit/69136f5f44becbbc13cc5b3a9de9ed7a51c70108) Thanks [@coopbri](https://github.com/coopbri)! - The changed-files tree on pull requests now supports full keyboard navigation (arrow keys, Home/End, and typeahead), and the unified/split diff switch is now a segmented control

- [#83](https://github.com/omnidotdev/arbor-app/pull/83) [`65831b3`](https://github.com/omnidotdev/arbor-app/commit/65831b3f4dcc2b63f0a6f954d5f90f09289d6774) Thanks [@coopbri](https://github.com/coopbri)! - The pricing page now lists unlimited collaborators on the Free plan, matching every plan

- [#88](https://github.com/omnidotdev/arbor-app/pull/88) [`652a4f9`](https://github.com/omnidotdev/arbor-app/commit/652a4f9db192c9950f67f8f09fd64e5c907c3177) Thanks [@coopbri](https://github.com/coopbri)! - Picking a workspace now shows its logo, name, and handle everywhere, the same way as the workspace switcher: the plan picker on the pricing page, the owner picker when creating a repository or project (your own account is marked Personal), and the workspace picker when moving a repository. The switcher marks your personal workspace too, and on a phone the menu drawer scrolls itself instead of the page behind it.

- [#69](https://github.com/omnidotdev/arbor-app/pull/69) [`81116e9`](https://github.com/omnidotdev/arbor-app/commit/81116e9fe039bbb74f74e0b58bf07caf891f4a7e) Thanks [@coopbri](https://github.com/coopbri)! - The workspace switcher now shows each workspace's `@handle` under its name, and its "Manage workspaces" link can be reached with the keyboard.

- [#75](https://github.com/omnidotdev/arbor-app/pull/75) [`951ce2a`](https://github.com/omnidotdev/arbor-app/commit/951ce2a37f32359b332a5d2b95753edd079217de) Thanks [@coopbri](https://github.com/coopbri)! - The workspace menu in the sidebar now scrolls when you belong to many workspaces, and opens at the same width as the switcher.
