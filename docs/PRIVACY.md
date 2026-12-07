# Privacy

NightWatch analyzes passwords in your browser. The password input, analysis summary, consent toggle, and imported dataset exist for the lifetime of the current page. NightWatch uses no analytics, cookies, localStorage, sessionStorage, or IndexedDB. The production service worker keeps static build assets in Cache Storage for offline launch. It excludes passwords, datasets, exports, and breach responses. A password explicitly copied to the clipboard can be retained by the operating system or clipboard managers. Browser extensions and browser-managed form behavior are outside this control.

**Clear** empties the input, clears its results, and releases application references. **Clear dataset** unloads the dataset independently. JavaScript memory cannot be securely erased on demand. Clearing does not guarantee immediate removal of every copy from browser memory.

Online checking is off by default. To make a request, enable online checking and select **Check HIBP**. HIBP receives the first five characters of the locally generated SHA-1 hash along with network metadata. The full hash and password remain local. Response data exists only as long as needed for parsing and matching. Requests already sent cannot be recalled.

The optional JSON download contains analysis metadata, including password length, patterns, and breach status. It can reveal characteristics of the password even though it omits the password and hash. No file is downloaded unless you select **Export JSON**.
