import { useEffect, useState } from 'react'
import { Card, CardBody, CardHeader, CardTitle } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { BsCalendarEvent, BsChatSquareText } from 'react-icons/bs'
import { useAuth } from '@/context/AuthProvider'
import { PostService } from '@/services/PostService'
import { EventService } from '@/services/EventService'
import { getConnections } from '@/services/ConnectionService'

interface ActivityItem {
  id: string
  type: 'post' | 'event'
  authorName: string
  summary: string
  createdAt: string
  link: string
}

const formatTimeAgo = (dateString: string) => {
  const date = new Date(dateString)
  const diffInMinutes = Math.floor((Date.now() - date.getTime()) / (1000 * 60))

  if (diffInMinutes < 1) return 'Just now'
  if (diffInMinutes < 60) return `${diffInMinutes}m`
  if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}hr`
  if (diffInMinutes < 10080) return `${Math.floor(diffInMinutes / 1440)}d`
  return date.toLocaleDateString()
}

const FriendActivity = () => {
  const { user } = useAuth()
  const [items, setItems] = useState<ActivityItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadActivity = async () => {
      if (!user?.userId) {
        setLoading(false)
        return
      }

      try {
        setLoading(true)

        const [connections, postsResult, events] = await Promise.all([
          getConnections(user.userId),
          PostService.getPosts(20),
          EventService.listEvents(),
        ])

        const friendIds = new Set(connections.map((conn) => conn.friendId))

        const postItems: ActivityItem[] = postsResult.posts
          .filter((post) => friendIds.has(post.authorId))
          .map((post) => {
            let fallback = 'shared an update'
            if (post.videoUrls?.length) fallback = 'shared a video'
            else if (post.imageUrls?.length) fallback = 'shared a photo'
            else if (post.feeling) fallback = `is feeling ${post.feeling}`

            return {
              id: `post-${post.id}`,
              type: 'post' as const,
              authorName: post.authorName,
              summary: post.content?.trim() ? post.content : fallback,
              createdAt: post.createdAt,
              link: '/feed/home',
            }
          })

        const eventItems: ActivityItem[] = events
          .filter((event) => friendIds.has(event.organizerId))
          .map((event) => ({
            id: `event-${event.id}`,
            type: 'event',
            authorName: event.organizerName,
            summary: `created the event "${event.title}"`,
            createdAt: event.createdAt,
            link: '/profile/events',
          }))

        const merged = [...postItems, ...eventItems]
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, 5)

        setItems(merged)
      } catch (error) {
        console.error('Error loading friend activity:', error)
        setItems([])
      } finally {
        setLoading(false)
      }
    }

    loadActivity()
  }, [user?.userId])

  return (
    <Card>
      <CardHeader className="pb-0 border-0">
        <CardTitle className="mb-0">Family activity</CardTitle>
      </CardHeader>
      <CardBody>
        {loading ? (
          <p className="text-muted small mb-0">Loading activity...</p>
        ) : items.length === 0 ? (
          <div className="text-center py-2">
            <p className="text-muted small mb-0">No updates from family yet.</p>
            <small className="text-muted">When they post or create an event, it'll show up here.</small>
          </div>
        ) : (
          items.map((item) => (
            <div className="mb-3 d-flex" key={item.id}>
              <div className="flex-shrink-0 me-2">
                {item.type === 'event' ? (
                  <BsCalendarEvent className="text-danger" size={16} />
                ) : (
                  <BsChatSquareText className="text-success" size={16} />
                )}
              </div>
              <div>
                <h6 className="mb-0">
                  <Link to={item.link}>
                    {item.authorName} {item.type === 'event' ? item.summary : `posted: "${item.summary.slice(0, 60)}${item.summary.length > 60 ? '…' : ''}"`}
                  </Link>
                </h6>
                <small className="text-muted">{formatTimeAgo(item.createdAt)}</small>
              </div>
            </div>
          ))
        )}
      </CardBody>
    </Card>
  )
}

export default FriendActivity
