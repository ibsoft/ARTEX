# 07 · web-view / plugin / Worker / cross mini-program navigation

## web-view

- It can only load the business domains configured in the backend; HTTPS, no IP / localhost.
- Risks:
  - `src` is controlled by user input / an API response → open redirect / phishing; even when the initial domain is legitimate, a 302 inside the H5 to an external domain may be blocked or let through by WeChat, this has to be tested.
  - XSS in the H5 itself → the JSSDK can be called (`wx.miniProgram.navigateTo`, `postMessage`, `getEnv`), affecting the mini-program page navigation / data passing.
  - The `postMessage` data is not validated → the mini program treats the H5 data as trusted input (`token`, `userId`, `redirect`).
  - The sharing scope of the Cookie / localStorage, and the cleanup on logout.
- Test: use your own H5 / test domain; craft the `src` parameter; prove the execution with `console.log` in the H5; check the `bindmessage` handling logic.

## Plugin

- A plugin is a third-party mini program, the framework guarantees data isolation unless you actively pass data.
- Risks: the plugin provider is compromised / pushes a malicious update; the plugin page collects user information; the plugin calls APIs with excessive permissions; the plugin version is not pinned; parameter tampering on the plugin function pages (payment / shipping address / invoice).
- Test: walk `plugin.json`, `requirePlugin` and the plugin AppID / version; check the input parameters of the plugin pages; check whether the plugin returns sensitive data; look up the plugin CVEs / announcements.

## Worker

- `wx.createWorker` is a separate thread, it cannot touch the UI; it is still inside the mini-program sandbox; it can `postMessage`.
- The main risks are CPU / memory abuse, keys / algorithms placed in the worker (still reversible) and a tampered worker script (which requires repackaging).
- It is not a common vulnerability point; the test focuses on stability / resources.

## Cross mini-program navigation

- `wx.navigateToMiniProgram({appId, path, extraData, envVersion})`; `wx.openEmbeddedMiniProgram`; `wx.navigateBackMiniProgram`.
- Risks: `appId/path` is user controlled → phishing / navigation to the test version; the target page trusts `extraData` → parameter injection / unauthorized access; `envVersion: 'develop'/'trial'` opens an unpublished version.
- Test: change the `appId` to your own test mini program; change the `path`; inject the `extraData`; observe the behaviour of the target page.

## CPRF (cross-page / cross mini-program request forgery)

- Principle: the page `onLoad(options)` receives the parameters and automatically issues a request with the locally stored logged-in token / openid; the attacker crafts a share path / mini-program code so that the victim opens it while logged in and one request is completed.
- Test:
  1. Use your own two accounts; account A logs in normally.
  2. Craft a share path / mini-program code of the form `path?action=...&id=...`.
  3. After account B opens it, check whether the state of account A changes (only read-only / rollbackable operations).
  4. Evidence: the victim's account state changes + the request logs; state the exploitation conditions (the link has to be opened).
- False positive: a user confirmation is required; no state change; the token is not carried automatically.

## Page route parameter audit

- Extract all the pages from `app-config.json`/`app.json`.
- Search for `onLoad(options)`, `options.xxx`, `decodeURIComponent`, `navigateTo`, `redirectTo`, `switchTab`.
- Check whether the parameters flow directly into:
  - the URL / data / header of `wx.request`
  - the `web-view src`
  - the appId / path of `wx.navigateToMiniProgram`
  - `wx.setStorage`/`eval`
- High-value parameters: `redirect`, `url`, `path`, `id`, `userId`, `openid`, `token`, `action`, `type`.
