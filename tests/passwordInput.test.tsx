// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { PasswordInput } from '../src/components/PasswordInput'

afterEach(cleanup)
it('supports typing, visible toggle, Enter submission and clearing', async () => {
  const analyze = vi.fn()
  function Fixture() {
    const [password, updatePassword] = useState('')
    return (
      <PasswordInput
        password={password}
        updatePassword={updatePassword}
        analyze={analyze}

        error=""
      />
    )
  }
  const user = userEvent.setup()
  render(<Fixture />)
  const input = screen.getByLabelText<HTMLInputElement>('Password to analyze')
  expect(input.type).toBe('password')
  expect(
    screen.getByRole<HTMLButtonElement>('button', { name: 'Analyze Password' })
      .disabled,
  ).toBe(true)
  await user.type(input, 'Demo42?{Enter}')
  expect(analyze).toHaveBeenCalledOnce()
  expect(screen.getByText('7 characters')).toBeTruthy()
  await user.click(screen.getByRole('button', { name: 'Show password' }))
  expect(input.type).toBe('text')
  await user.click(screen.getByRole('button', { name: 'Hide password' }))
  expect(input.type).toBe('password')
  await user.click(screen.getByRole('button', { name: 'Clear' }))
  expect(input.value).toBe('')
  expect(document.activeElement).toBe(input)
})
