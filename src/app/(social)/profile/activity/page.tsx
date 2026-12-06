import { useEffect, useState } from 'react'
import { Card, CardBody, CardFooter, CardHeader, CardTitle } from 'react-bootstrap'
import { BsCalendarEvent, BsChatSquareText, BsPeopleFill, BsPersonPlus } from 'react-icons/bs'
import clsx from 'clsx'
import { timeSince } from '@/utils/date'
import PageMetaData from '@/components/PageMetaData'
import LoadMoreButton from './components/LoadMoreButton'
import { ActivityService, type ActivityItem } from '@/services/ActivityService'

const PAGE_SIZE = 5

const iconFor = (id: string) => {
  if (id.startsWith('event-created') || id.startsWith('rsvp')) return <BsCalendarEvent size={18} className="text-white" />
  if (id.startsWith('comment')) return <BsChatSquareText size={16} className="text-white" />
  if (id.startsWith('connection')) return <BsPersonPlus size={18} className="text-white" />
  return <BsPeopleFill size={18} className="text-white" />
}

const variantFor = (id: string) => {
  if (id.startsWith('event-created') || id.startsWith('rsvp')) return 'danger'
  if (id.startsWith('comment')) return 'info'
  if (id.startsWith('connection')) return 'success'
  return 'primary'
}

const Activity = () => {
  const [activity, setActivity] = useState<ActivityItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  useEffect(() => {
    const loadActivity = async () => {
      try {
        setLoading(true)
        setError(false)
        const items = await ActivityService.getUserActivity()
        setActivity(items)
      } catch (err) {
        console.error('Error loading activity:', err)
        setError(true)
      } finally {
        setLoading(false)
      }
    }

    loadActivity()
  }, [])

  const visibleActivity = activity.slice(0, visibleCount)
  const hasMore = visibleCount < activity.length

  return (
    <>
      <PageMetaData title="Activity" />
      <Card>
        <CardHeader className="border-0 pb-0">
          <CardTitle> Activity feed</CardTitle>
        </CardHeader>
        <CardBody>
          {loading ? (
            <p className="text-muted">Loading your activity...</p>
          ) : error ? (
            <p className="text-muted">Couldn't load your activity right now.</p>
          ) : activity.length === 0 ? (
            <div className="text-center py-4">
              <p className="text-muted mb-0">No activity yet.</p>
              <small className="text-muted">Posts, events and connections you make will show up here.</small>
            </div>
          ) : (
            <div className="timeline">
              {visibleActivity.map((item, idx) => (
                <div className={clsx('timeline-item', { 'align-items-center': visibleActivity.length - 1 != idx })} key={item.id}>
                  <div className="timeline-icon">
                    <div className="avatar text-center">
                      {item.avatar ? (
                        <img className="avatar-img rounded-circle" src={item.avatar} alt="" />
                      ) : (
                        <div className={`avatar-img rounded-circle bg-${variantFor(item.id)} d-flex align-items-center justify-content-center`}>
                          {iconFor(item.id)}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="timeline-content">
                    <div className="d-sm-flex justify-content-between">
                      <div>
                        <p className="small mb-0">{item.title}</p>
                        {item.description && <p className="small mb-0">{item.description}</p>}
                      </div>
                      <p className="small ms-sm-3 mt-2 mt-sm-0 text-nowrap">{timeSince(new Date(item.time))}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
        {hasMore && (
          <CardFooter className="border-0 py-3 text-center position-relative d-grid pt-0">
            <LoadMoreButton onClick={() => setVisibleCount((count) => count + PAGE_SIZE)} />
          </CardFooter>
        )}
      </Card>
    </>
  )
}
export default Activity
