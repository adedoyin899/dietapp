import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Input } from '@/components/Input'

describe('Input', () => {
  it('associates the label with the field', () => {
    render(<Input label="Name" />)
    expect(screen.getByLabelText('Name')).toBeInstanceOf(HTMLInputElement)
  })

  it('exposes the error to assistive tech', () => {
    render(<Input label="Budget" error="Enter a number greater than 0." />)
    const input = screen.getByLabelText('Budget')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Enter a number greater than 0.')
  })

  it('shows hint text when there is no error', () => {
    render(<Input label="Name" hint="Shown on your plan." />)
    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('Shown on your plan.')
  })
})
