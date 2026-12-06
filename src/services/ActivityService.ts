import { generateClient } from 'aws-amplify/data'
import { getCurrentUser } from 'aws-amplify/auth'
import type { Schema } from '../../amplify/data/resource'
import { PostService } from './PostService'
import { EventService } from './EventService'
import { getConnections } from './ConnectionService'
import { ProfileService } from './ProfileService'

const client = generateClient<Schema>()

export interface ActivityItem {
  id: string
  title: string
  description?: string
  avatar?: string
  time: string
}

/**
 * Retry a request once after a short delay. Amplify occasionally throws a
 * transient "NoSignedUser" error when several GraphQL requests race right
 * after a page load, even though the user is signed in.
 */
async function withRetry<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn()
  } catch (error) {
    console.warn('Request failed, retrying once:', error)
    await new Promise((resolve) => setTimeout(resolve, 500))
    try {
      return await fn()
    } catch (retryError) {
      console.error('Request failed again after retry:', retryError)
      return fallback
    }
  }
}

export class ActivityService {
  /**
   * Build a real activity feed for the current user: their own posts,
   * events they created, events they RSVP'd to, comments they made, and
   * new connections — merged and sorted newest first.
   */
  static async getUserActivity(): Promise<ActivityItem[]> {
    const user = await getCurrentUser()
    const userId = user.userId

    const [postsResult, events, connections, commentsResult] = await Promise.all([
      withRetry(() => PostService.getPosts(50), { posts: [], nextToken: undefined }),
      withRetry(() => EventService.listEvents(), []),
      withRetry(() => getConnections(userId), []),
      withRetry(() => client.models.Comment.list({ filter: { authorId: { eq: userId } }, limit: 50, authMode: 'userPool' }), { data: [] }),
    ])

    const items: ActivityItem[] = []

    // Your own posts
    for (const post of postsResult.posts) {
      if (post.authorId !== userId) continue
      let summary = 'You shared an update'
      if (post.content?.trim()) summary = `You posted: "${post.content.trim().slice(0, 80)}${post.content.length > 80 ? '…' : ''}"`
      else if (post.videoUrls?.length) summary = 'You shared a video'
      else if (post.imageUrls?.length) summary = 'You shared a photo'
      else if (post.feeling) summary = `You shared that you're feeling ${post.feeling}`

      items.push({
        id: `post-${post.id}`,
        title: summary,
        avatar: post.authorProfilePhoto,
        time: post.createdAt,
      })
    }

    // Events you created
    for (const event of events) {
      if (event.organizerId !== userId) continue
      items.push({
        id: `event-created-${event.id}`,
        title: `You created the event "${event.title}"`,
        time: event.createdAt,
      })
    }

    // Events you RSVP'd to (not your own)
    const attendingEvents = events.filter((event) => event.isAttending && event.organizerId !== userId)
    if (attendingEvents.length > 0) {
      try {
        const { data: myAttendance } = await withRetry(
          () => client.models.EventAttendee.list({ filter: { userId: { eq: userId } }, authMode: 'userPool' }),
          { data: [] }
        )
        for (const event of attendingEvents) {
          const attendeeRow = myAttendance?.find((row) => row.eventId === event.id)
          items.push({
            id: `rsvp-${event.id}`,
            title: `You're going to "${event.title}"`,
            time: attendeeRow?.createdAt || event.createdAt,
          })
        }
      } catch (error) {
        console.error('Error loading RSVP activity:', error)
      }
    }

    // Comments you made
    for (const comment of commentsResult.data || []) {
      if (!comment.content) continue
      items.push({
        id: `comment-${comment.id}`,
        title: `You commented: "${comment.content.trim().slice(0, 80)}${comment.content.length > 80 ? '…' : ''}"`,
        time: comment.createdAt || new Date().toISOString(),
      })
    }

    // New connections
    const connectionProfiles = await Promise.all(
      connections.map(async (connection) => {
        try {
          const friendProfile = await ProfileService.getProfileByUserId(connection.friendId)
          const name = (friendProfile?.firstName || friendProfile?.lastName)
            ? `${friendProfile?.firstName || ''} ${friendProfile?.lastName || ''}`.trim()
            : 'a friend'
          return {
            id: `connection-${connection.id}`,
            title: `You connected with ${name}`,
            avatar: friendProfile?.profilePhotoUrl,
            time: connection.createdAt || new Date().toISOString(),
          }
        } catch {
          return null
        }
      })
    )
    items.push(...connectionProfiles.filter((item): item is ActivityItem => item !== null))

    // Merge and sort newest first
    items.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())

    return items
  }
}
