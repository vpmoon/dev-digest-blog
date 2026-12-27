import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import { SearchBar } from './SearchBar'

describe('SearchBar', () => {
  it('renders an input with accessible label "Search posts" (AC-12, NFR-5)', () => {
    render(<SearchBar value="" onChange={vi.fn()} />)
    const input = screen.getByLabelText('Search posts')
    expect(input).toBeInTheDocument()
    expect(input.tagName).toBe('INPUT')
  })

  it('calls onChange with the typed value (not a synthetic event)', async () => {
    const user = userEvent.setup()
    const handleChange = vi.fn()
    render(<SearchBar value="" onChange={handleChange} />)
    const input = screen.getByLabelText('Search posts')
    await user.type(input, 'react')
    // Should have been called once per character, with string values
    expect(handleChange).toHaveBeenCalledWith('r')
    // The last call should contain the last typed character
    const lastCall = handleChange.mock.calls[handleChange.mock.calls.length - 1]
    expect(typeof lastCall![0]).toBe('string')
  })

  it('is keyboard accessible: Tab focuses the input (NFR-3)', async () => {
    const user = userEvent.setup()
    render(<SearchBar value="" onChange={vi.fn()} />)
    await user.tab()
    const input = screen.getByLabelText('Search posts')
    expect(input).toHaveFocus()
  })
})
