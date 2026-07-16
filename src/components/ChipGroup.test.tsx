import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ChipGroup } from '@/components/ChipGroup'

const OPTIONS = [
  { value: 'nigerian', label: 'Nigerian' },
  { value: 'italian', label: 'Italian' },
]

describe('ChipGroup', () => {
  it('adds an unselected option on click', async () => {
    const onChange = vi.fn()
    render(<ChipGroup legend="Cuisines" options={OPTIONS} value={['nigerian']} onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Italian' }))
    expect(onChange).toHaveBeenCalledWith(['nigerian', 'italian'])
  })

  it('removes a selected option on click and marks it pressed', async () => {
    const onChange = vi.fn()
    render(<ChipGroup legend="Cuisines" options={OPTIONS} value={['nigerian']} onChange={onChange} />)
    const selected = screen.getByRole('button', { name: /nigerian/i })
    expect(selected).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(selected)
    expect(onChange).toHaveBeenCalledWith([])
  })
})
