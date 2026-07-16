import { useState } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Modal } from '@/components/Modal'

describe('Modal', () => {
  it('renders a labelled dialog when open', () => {
    render(
      <Modal open onClose={() => {}} title="Regenerate this week?">
        Body
      </Modal>,
    )
    expect(screen.getByRole('dialog', { name: 'Regenerate this week?' })).toBeInTheDocument()
  })

  it('renders nothing when closed', () => {
    render(
      <Modal open={false} onClose={() => {}} title="Hidden">
        Body
      </Modal>,
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('closes on Escape', async () => {
    const onClose = vi.fn()
    render(
      <Modal open onClose={onClose} title="Confirm">
        Body
      </Modal>,
    )
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('moves focus into the dialog, traps Tab, and returns focus on close', async () => {
    function Harness() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open dialog
          </button>
          <Modal
            open={open}
            onClose={() => setOpen(false)}
            title="Trap test"
            footer={
              <button type="button" onClick={() => setOpen(false)}>
                Confirm
              </button>
            }
          >
            Body
          </Modal>
        </>
      )
    }
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Open dialog' })
    await userEvent.click(trigger)

    // Focus moved into the dialog
    const dialog = screen.getByRole('dialog', { name: 'Trap test' })
    expect(dialog.contains(document.activeElement)).toBe(true)

    // Tab cycles within the dialog (close button → confirm → wraps back)
    await userEvent.tab()
    expect(dialog.contains(document.activeElement)).toBe(true)
    await userEvent.tab()
    expect(dialog.contains(document.activeElement)).toBe(true)
    await userEvent.tab()
    expect(dialog.contains(document.activeElement)).toBe(true)

    // Close → focus returns to the trigger
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(document.activeElement).toBe(trigger))
  })

  it('closes when the scrim is clicked', async () => {
    const onClose = vi.fn()
    const { container } = render(
      <Modal open onClose={onClose} title="Confirm">
        Body
      </Modal>,
    )
    void container
    const scrim = document.querySelector('.bg-overlay')
    expect(scrim).not.toBeNull()
    await userEvent.click(scrim as Element)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
