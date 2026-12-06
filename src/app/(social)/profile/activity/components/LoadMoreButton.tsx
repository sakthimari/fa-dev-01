import clsx from 'clsx'
import { Button } from 'react-bootstrap'

interface LoadMoreButtonProps {
  onClick: () => void
  loading?: boolean
}

const LoadMoreButton = ({ onClick, loading }: LoadMoreButtonProps) => {
  return (
    <Button
      onClick={onClick}
      variant="primary-soft"
      role="button"
      className={clsx('btn-loader', { active: loading })}
      disabled={loading}
      data-bs-toggle="button"
      aria-pressed="true">
      <span className="load-text"> Load more activity</span>
      <div className="load-icon">
        <div className="spinner-grow spinner-grow-sm" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    </Button>
  )
}
export default LoadMoreButton
