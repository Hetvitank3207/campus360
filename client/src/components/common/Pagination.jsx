import { memo } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export const Pagination = memo(function Pagination({
  currentPage,
  totalItems,
  itemsPerPage,
  onPageChange,
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage))
  if (totalItems === 0) return null

  const start = (currentPage - 1) * itemsPerPage + 1
  const end = Math.min(totalItems, currentPage * itemsPerPage)

  const pages = Array.from({ length: totalPages }, (_, idx) => idx + 1)

  return (
    <div className="pagination">
      <span>
        Showing <strong>{start}</strong>–<strong>{end}</strong> of{' '}
        <strong>{totalItems}</strong>
      </span>
      <div className="pagination-controls" role="group" aria-label="Pagination">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft size={15} aria-hidden="true" />
          Prev
        </button>

        {pages.map((page) => (
          <button
            key={page}
            type="button"
            className={`btn btn-sm ${
              page === currentPage ? 'btn-primary' : 'btn-secondary'
            }`}
            onClick={() => onPageChange(page)}
            aria-current={page === currentPage ? 'page' : undefined}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          aria-label="Next page"
        >
          Next
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
})
