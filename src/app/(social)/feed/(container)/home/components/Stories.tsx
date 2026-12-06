import { Card, OverlayTrigger, Tooltip } from 'react-bootstrap'
import { FaPlus } from 'react-icons/fa6'

const Stories = () => {
  return (
    <div className="d-flex gap-2">
      <OverlayTrigger overlay={<Tooltip>Stories are coming soon</Tooltip>}>
        <Card
          className="border border-2 border-dashed h-150px px-4 px-sm-5 shadow-none d-flex align-items-center justify-content-center text-center flex-shrink-0"
          style={{ cursor: 'not-allowed', opacity: 0.6 }}
        >
          <div>
            <span className="rounded-circle icon-md bg-light d-inline-flex align-items-center justify-content-center">
              <FaPlus />
            </span>
            <h6 className="mt-2 mb-0 small">Post a Story</h6>
          </div>
        </Card>
      </OverlayTrigger>
      <div className="d-flex align-items-center text-muted small">
        Stories are coming soon — check back later!
      </div>
    </div>
  )
}
export default Stories
