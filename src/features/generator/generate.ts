const alphabet =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!#$%&*+-=?@^_'

function randomIndex(size: number) {
  const bound = 2 ** 32 - (2 ** 32 % size)
  const buffer = new Uint32Array(1)
  // Reject out-of-range draws so each character or word has equal probability.
  do crypto.getRandomValues(buffer)
  while (buffer[0] >= bound)
  return buffer[0] % size
}

export function generatePassword(length: number) {
  if (!Number.isInteger(length) || length < 16 || length > 64) {
    throw new Error('Choose a password length from 16 to 64.')
  }
  return Array.from(
    { length },
    () => alphabet[randomIndex(alphabet.length)],
  ).join('')
}

export async function generatePassphrase(length: number) {
  if (!Number.isInteger(length) || length < 4 || length > 10) {
    throw new Error('Choose 4 to 10 passphrase words.')
  }
  const { dictionary } = await import('@zxcvbn-ts/language-common')
  const words = dictionary['diceware-common']
  if (!words.length) throw new Error('The passphrase word list is unavailable.')
  return Array.from({ length }, () => words[randomIndex(words.length)]).join(
    '-',
  )
}
