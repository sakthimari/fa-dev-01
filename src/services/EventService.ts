import { generateClient } from 'aws-amplify/data'
import { getCurrentUser } from 'aws-amplify/auth'
import type { Schema } from '../../amplify/data/resource'
import { ImageUploadService } from './ImageUploadService'
import { ProfileService } from './ProfileService'

const client = generateClient<Schema>()

export interface CreateEventData {
  title: string
  description?: string
  location?: string
  startDateTime: string
  endDateTime?: string
  image?: File
}

export interface EventData {
  id: string
  title: string
  description: string
  location: string
  startDateTime: string
  endDateTime: string | null
  imageUrl: string
  organizerId: string
  organizerName: string
  createdAt: string
  attendeeCount: number
  isAttending: boolean
}

export class EventService {
  /**
   * Create a new event, optionally uploading a cover image
   */
  static async createEvent(eventData: CreateEventData): Promise<EventData> {
    const user = await getCurrentUser()
    const profile = await ProfileService.getProfile()

    const organizerName = (profile?.firstName || profile?.lastName)
      ? `${profile?.firstName || ''} ${profile?.lastName || ''}`.trim()
      : 'Someone'

    let imageKey = ''
    let imageUrl = ''

    if (eventData.image) {
      const timestamp = Date.now()
      const extension = eventData.image.name.split('.').pop()
      const filename = `event-${timestamp}-${Math.random().toString(36).substr(2, 9)}.${extension}`

      try {
        const uploadResult = await ImageUploadService.uploadFeedPhoto(eventData.image, filename)
        imageKey = uploadResult.key
        imageUrl = uploadResult.url || ''
      } catch (error) {
        console.warn('Failed to upload to feed-photos, falling back to public folder:', error)
        const uploadResult = await ImageUploadService.uploadFeedPhotoPublic(eventData.image, filename)
        imageKey = uploadResult.key
        imageUrl = uploadResult.url || ''
      }
    }

    const now = new Date().toISOString()
    const { data: created, errors } = await client.models.Event.create({
      title: eventData.title,
      description: eventData.description || '',
      location: eventData.location || '',
      startDateTime: eventData.startDateTime,
      endDateTime: eventData.endDateTime || null,
      imageKey,
      imageUrl,
      organizerId: user.userId,
      organizerName,
      createdAt: now,
      updatedAt: now,
    })

    if (errors && errors.length > 0) {
      throw new Error(errors[0].message || 'Failed to create event')
    }
    if (!created) {
      throw new Error('Failed to create event')
    }

    return {
      id: created.id,
      title: created.title,
      description: created.description || '',
      location: created.location || '',
      startDateTime: created.startDateTime,
      endDateTime: created.endDateTime || null,
      imageUrl: created.imageUrl || '',
      organizerId: created.organizerId,
      organizerName: created.organizerName || 'Someone',
      createdAt: created.createdAt || now,
      attendeeCount: 0,
      isAttending: false,
    }
  }

  /**
   * List all events, newest first, with attendee counts and whether the
   * current user is attending each one.
   */
  static async listEvents(): Promise<EventData[]> {
    const user = await getCurrentUser()

    const [{ data: events }, { data: attendees }] = await Promise.all([
      client.models.Event.list({ limit: 200 }),
      client.models.EventAttendee.list({ limit: 1000 }),
    ])

    const attendeesByEvent = new Map<string, Set<string>>()
    for (const attendee of attendees || []) {
      if (!attendee.eventId) continue
      if (!attendeesByEvent.has(attendee.eventId)) {
        attendeesByEvent.set(attendee.eventId, new Set())
      }
      attendeesByEvent.get(attendee.eventId)!.add(attendee.userId)
    }

    const results: EventData[] = (events || []).map((event) => {
      const attendeeSet = attendeesByEvent.get(event.id) || new Set<string>()
      return {
        id: event.id,
        title: event.title,
        description: event.description || '',
        location: event.location || '',
        startDateTime: event.startDateTime,
        endDateTime: event.endDateTime || null,
        imageUrl: event.imageUrl || '',
        organizerId: event.organizerId,
        organizerName: event.organizerName || 'Someone',
        createdAt: event.createdAt || '',
        attendeeCount: attendeeSet.size,
        isAttending: attendeeSet.has(user.userId),
      }
    })

    // Soonest upcoming events first
    results.sort((a, b) => new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime())

    return results
  }

  /**
   * RSVP the current user as "going" to an event
   */
  static async rsvpToEvent(eventId: string): Promise<void> {
    const user = await getCurrentUser()
    const profile = await ProfileService.getProfile()
    const userName = (profile?.firstName || profile?.lastName)
      ? `${profile?.firstName || ''} ${profile?.lastName || ''}`.trim()
      : 'Someone'

    const { data: existing } = await client.models.EventAttendee.list({
      filter: { eventId: { eq: eventId }, userId: { eq: user.userId } }
    })

    if (existing && existing.length > 0) {
      return // already RSVP'd
    }

    const { errors } = await client.models.EventAttendee.create({
      eventId,
      userId: user.userId,
      userName,
      createdAt: new Date().toISOString(),
    })

    if (errors && errors.length > 0) {
      throw new Error(errors[0].message || 'Failed to RSVP to event')
    }
  }

  /**
   * Cancel the current user's RSVP for an event
   */
  static async cancelRsvp(eventId: string): Promise<void> {
    const user = await getCurrentUser()

    const { data: existing } = await client.models.EventAttendee.list({
      filter: { eventId: { eq: eventId }, userId: { eq: user.userId } }
    })

    await Promise.all(
      (existing || []).map(row => client.models.EventAttendee.delete({ id: row.id }))
    )
  }

  /**
   * Delete an event (organizer only — enforced by owner authorization)
   */
  static async deleteEvent(eventId: string): Promise<void> {
    const { data: attendees } = await client.models.EventAttendee.list({
      filter: { eventId: { eq: eventId } }
    })

    await Promise.all(
      (attendees || []).map(row => client.models.EventAttendee.delete({ id: row.id }))
    )

    const { errors } = await client.models.Event.delete({ id: eventId })
    if (errors && errors.length > 0) {
      throw new Error(errors[0].message || 'Failed to delete event')
    }
  }
}
