# NightWatch – Password Security Analyzer

> **[Open NightWatch ↗](https://0xh4r5h4cybersec-ui.github.io/nightwatch-password-strength-checker/)**

<img src="public/favicon.svg" width="64" height="64" alt="NightWatch shield and lock">

**Your password. Your privacy. Your security.**

NightWatch is a browser-based password security analyzer. A password can contain uppercase letters, digits, and symbols and still be easy to guess. NightWatch estimates guessing resistance, explains patterns that contribute to the estimate, and checks breach exposure with a dataset you select.

## Features

- Live zxcvbn-ts scoring from 0 to 4 with a five-segment meter, dictionary and pattern findings, and actionable feedback.
- Four crack-time estimates covering rate-limited and unthrottled online guessing and slow- and fast-hash offline attacks.
- Memory-only local SHA-1 dataset import and lookup. File parsing and strength estimation run in separate workers.
- An optional, explicitly initiated Have I Been Pwned (HIBP) range check with padded responses.
- Local password and Diceware passphrase generation, a site policy checker, and a custom guessing-rate scenario.
- An installable app shell for offline reloads. Only versioned static assets enter the service worker cache.
- A keyboard-accessible, responsive dashboard with reduced-motion support, masked input, and a metadata-only JSON export.

## Screenshots

![NightWatch production dashboard after analyzing a masked synthetic test phrase](docs/screenshots/dashboard.png)

The dashboard can be captured locally using the production preview below. For an idle screenshot, leave the password field empty. For a results screenshot, use a synthetic test phrase, keep it masked, and review all visible fields, browser chrome, and developer tools before sharing. Crop unrelated tabs or identifying information. Avoid screenshots of credentials, hashes, personal datasets, or network traces.

## Technology stack

React, TypeScript, Vite, CSS, Lucide React, zxcvbn-ts, Web Workers, Web Crypto, Vitest, React Testing Library, Playwright, ESLint, Prettier, and GitHub Actions.

## Architecture

```mermaid
flowchart LR
  Input["Masked input in React state"] --> Strength["Strength worker and zxcvbn-ts"]
  Strength --> Summary["Findings and crack-time estimates"]
  File["User-selected text file"] --> Local["Dataset worker and memory-only index"]
  Input --> Local
  Local --> Summary
  Input --> Hash["Web Crypto SHA-1"]
  Consent["Enable online check, then Check HIBP"] --> Hash
  Hash -->|"Five hex characters"| HIBP["HIBP range API"]
  HIBP --> Match["Browser compares suffixes"]
  Hash --> Match
  Match --> Summary
  Summary --> Export["Optional JSON metadata export"]
```

NightWatch passes input to the strength worker after a brief pause in typing or on manual submission. The worker extracts aggregate metrics from the estimator and discards its token-bearing response. The local dataset worker holds a hash index, computes SHA-1 on demand, and returns a classification and optional count. Recommendations combine the estimator's feedback with observed patterns and breach outcomes. See [Architecture](docs/ARCHITECTURE.md).

## Install and run

Use Node.js 24 LTS and npm. From a checkout of this repository, run:

```bash
npm ci
npm run dev
```

Open the localhost URL printed by Vite. Browsers require HTTPS or a trusted loopback origin for Web Crypto. The Vite server only serves frontend assets.

### Build and preview

```bash
npm run build
npm run preview
```

Open the preview URL. Serve `dist/` over HTTPS or localhost. Opening `index.html` through a `file:` URL can prevent scripts or workers from loading. For offline use, keep the production build locally and serve it on loopback. The production build also precaches its static assets on the first successful load. Open **Settings** to check offline readiness and install on a supporting browser. Other browsers may offer **Add to Home Screen**. Close all open NightWatch tabs after a new build is detected so the browser can switch versions.

### Verify

```bash
npm run lint
npm run typecheck
npm run format:check
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm audit
```

On Linux, use `npx playwright install --with-deps chromium` if browser system libraries are missing. To use an installed Chromium, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its executable path. Tests use synthetic fixtures and mock the HIBP response.

## Offline dataset checking

Import a UTF-8 text file of up to 64 MiB, then type a password to check it locally. Each line contains 40 hexadecimal SHA-1 characters with an optional positive integer count separated by a colon. Blank lines are allowed. Duplicate hashes retain the highest reported count. An invalid line rejects the import and reports its line number. Use **Clear dataset** to release the working index. Imports stream through the worker and show progress. Use **Cancel import** to discard an in-progress file. The in-memory lookup index can consume more RAM than the file size. Dataset files are never uploaded. NightWatch does not ship a breach dataset.

**EXPOSED** means the selected source contained the hash. **NOT FOUND** means the selected source contained no match. **UNAVAILABLE** means the check has not run or could not be completed. Local results depend on dataset coverage, age, and provenance. A result of NOT FOUND cannot establish that a password has never been compromised.

## Password tools

The generator uses Web Crypto with uniform selection to create 16–64 character random passwords or 4–10 word passphrases from the bundled Diceware list. Generated values replace the input and stay masked. **Copy password** is explicit. The operating system or clipboard manager may retain a copied value.

Site policy checks report individual length and character requirements separately from the strength score. The custom attack scenario divides the estimator’s guess count by the selected guesses per second. The four default zxcvbn-ts estimates remain available for comparison.

## Optional HIBP checking

Enter a password, explicitly enable the online check, and select **Check HIBP**. NightWatch hashes the password locally, sends the first five uppercase hexadecimal characters over HTTPS, then compares the remaining 35 characters with the response locally. It requests padded results and ignores zero-count padding. The request uses an eight-second timeout, omits credentials and referrers, disallows redirects, and uses `cache: no-store`. API failures and malformed responses are reported as unavailable. [HIBP API documentation](https://haveibeenpwned.com/API/v3#PwnedPasswords).

## Privacy and limitations

Passwords and datasets are processed in browser memory. The app uses no persistent browser storage, analytics, external fonts, backend, or database. Editing or clearing a password invalidates displayed results and cancels pending online work. JavaScript cannot guarantee immediate or secure erasure of memory. SHA-1 is used only for compatibility with breach datasets.

Estimator outputs depend on the bundled dictionaries, matchers, and fixed guessing assumptions. Real attack speeds vary with rate limiting, hardware, hash parameters, and attacker knowledge. Breach checking cannot establish that a password is safe. Malicious extensions, malware, compromised imports or builds, browser memory inspection, and network metadata remain relevant risks. See [Privacy](docs/PRIVACY.md) and [Threat model](docs/THREAT_MODEL.md).

## Directory structure

```text
src/components/          Password input, results, breach controls
src/features/            Strength, hashing, breach lookup, recommendations
src/hooks/               In-memory state and asynchronous job lifecycle
src/workers/             Strength scoring and local dataset processing
src/styles/              Responsive dashboard styling
public/                  Shield logo and favicon
tests/                   Unit and React integration tests
e2e/                     Production-build Chromium tests
docs/                    Architecture, privacy, and threat model
.github/workflows/       Continuous integration
```

## Publish on GitHub Pages

1. Replace the copyright holder placeholder in [LICENSE](LICENSE) and create an empty public GitHub repository named `nightwatch-password-security-analyzer`.
2. From the local project directory, stage, review, and publish the source.

   ```bash
   git add .
   git diff --cached --stat
   git commit -m "Initial NightWatch release"
   git remote add origin https://github.com/YOUR-USERNAME/nightwatch-password-security-analyzer.git
   git push -u origin main
   ```

3. On GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**. If the first run started before Pages was enabled, go to **Actions → Deploy to GitHub Pages → Run workflow** and select `main`.
4. Open the deployment link in the Actions run. The default project URL is `https://YOUR-USERNAME.github.io/nightwatch-password-security-analyzer/`. Add the live URL to the repository’s **About → Website** field and share it from your portfolio.

The [Pages workflow](.github/workflows/pages.yml) deploys only the built static files. It derives the canonical URL and link previews from your Pages configuration, so a custom domain configured in Pages also works. [GitHub Pages workflow guide](https://docs.github.com/en/get-started/start-your-journey/deploying-your-website-automatically).

### Help search engines discover the site

- In Google Search Console, add a URL-prefix property for the deployed HTTPS URL. For HTML-tag verification, copy the token from the tag’s `content` attribute into **Settings → Secrets and variables → Actions → Variables** as `NIGHTWATCH_GOOGLE_VERIFICATION`, redeploy, then verify ownership.
- Submit `sitemap.xml` from the deployed project URL in Search Console and use **URL Inspection** to request indexing for the home page.
- Use the full name **NightWatch Password Security Analyzer** in repository and portfolio links. Indexing and ranking depend on the search engine. A sitemap helps discovery but does not guarantee that the site appears for “NightWatch.” [Google Search Central](https://developers.google.com/search/help/crawling-index-faq).

## Future enhancements

Evaluate additional local dictionaries, localized feedback, and synthetic accessibility checks for more browser engines.

## License

[MIT](LICENSE). See [third-party notices](public/THIRD_PARTY_NOTICES.md) for bundled package and dictionary attribution.
