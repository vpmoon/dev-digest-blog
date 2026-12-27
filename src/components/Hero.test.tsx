import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { Hero } from './Hero'

describe('Hero', () => {
  it('renders with non-empty tagline text (AC-2)', () => {
    render(<Hero />)
    const tagline = screen.getByText('Stay sharp.')
    expect(tagline).toBeInTheDocument()
  })

  it('renders with non-empty description text (AC-2)', () => {
    render(<Hero />)
    const description = screen.getByText('Your daily digest of developer news.')
    expect(description).toBeInTheDocument()
  })
})
