import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { Pagination } from './Pagination'

describe('Pagination', () => {
  it('renders links to /page/2 and /page/3 for 3 total pages (AC-9)', () => {
    render(<Pagination totalPages={3} currentPage={1} />)
    const link2 = screen.getByRole('link', { name: '2' })
    const link3 = screen.getByRole('link', { name: '3' })
    expect(link2).toHaveAttribute('href', '/page/2')
    expect(link3).toHaveAttribute('href', '/page/3')
  })

  it('page-2 link has aria-current="page" when currentPage=2 (AC-10, NFR-4)', () => {
    render(<Pagination totalPages={3} currentPage={2} />)
    const link2 = screen.getByRole('link', { name: '2' })
    expect(link2).toHaveAttribute('aria-current', 'page')
    // Other links must NOT have aria-current
    expect(screen.getByRole('link', { name: '1' })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('link', { name: '3' })).not.toHaveAttribute('aria-current')
  })

  it('returns null (no DOM) when totalPages <= 1', () => {
    const { container } = render(<Pagination totalPages={1} currentPage={1} />)
    expect(container.firstChild).toBeNull()
  })

  it('returns null when totalPages is 0', () => {
    const { container } = render(<Pagination totalPages={0} currentPage={1} />)
    expect(container.firstChild).toBeNull()
  })

  it('page-1 link uses href="/" (EC-7)', () => {
    render(<Pagination totalPages={3} currentPage={1} />)
    const link1 = screen.getByRole('link', { name: '1' })
    expect(link1).toHaveAttribute('href', '/')
  })
})
