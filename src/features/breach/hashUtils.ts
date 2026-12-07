export const SHA1 = /^[a-f0-9]{40}$/i

export async function sha1(password: string) {
  const bytes = new TextEncoder().encode(password)
  try {
    // SHA-1 is required for dataset compatibility. It is unsuitable for password storage.
    const digest = await crypto.subtle.digest('SHA-1', bytes)
    return Array.from(new Uint8Array(digest), (byte) =>
      byte.toString(16).padStart(2, '0'),
    )
      .join('')
      .toUpperCase()
  } finally {
    bytes.fill(0)
  }
}
