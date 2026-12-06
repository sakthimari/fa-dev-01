import { generateClient } from 'aws-amplify/data'
import { getCurrentUser } from 'aws-amplify/auth'
import type { Schema } from '../../amplify/data/resource'
import { ImageUploadService } from './ImageUploadService'
import { ProfileService } from './ProfileService'
import { getConnections } from './ConnectionService'

const client = generateClient<Schema>()

const STORY_LIFETIME_MS = 24 * 60 * 60 * 1000

export interface StoryItem {
  id: string
  mediaUrl: string
  mediaType: 'image' | 'video'
  caption: string
  createdAt: string
  expiresAt: string
  isOwn: boolean
}

export interface AuthorStories {
  authorId: string
  authorName: string
  authorAvatar: string
  stories: StoryItem[]
}

export interface CreateStoryData {
  media: File
  caption?: string
}

export class StoryService {
  static async createStory(data: CreateStoryData): Promise<void> {
    const user = await getCurrentUser()
    const profile = await ProfileService.getProfile()
    const authorName = (profile?.firstName || profile?.lastName)
      ? `${profile?.firstName || ''} ${profile?.lastName || ''}`.trim()
      : 'Someone'

    const isVideo = data.media.type.startsWith('video/')
    const timestamp = Date.now()
    const extension = data.media.name.split('.').pop()
    const filename = `story-${timestamp}-${Math.random().toString(36).substr(2, 9)}.${extension}`

    let mediaKey = ''
    let mediaUrl = ''
    try {
      const uploadResult = await ImageUploadService.uploadFeedPhoto(data.media, filename)
      mediaKey = uploadResult.key
      mediaUrl = uploadResult.url || ''
    } catch (error) {
      console.warn('Failed to upload story to feed-photos, falling back to public folder:', error)
      const uploadResult = await ImageUploadService.uploadFeedPhotoPublic(data.media, filename)
      mediaKey = uploadResult.key
      mediaUrl = uploadResult.url || ''
    }

    const now = new Date()
    const { errors } = await client.models.Story.create({
      authorId: user.userId,
      authorName,
      authorProfilePhoto: profile?.profilePhotoUrl || '',
      mediaKey,
      mediaUrl,
      mediaType: isVideo ? 'video' : 'image',
      caption: data.caption || '',
      createdAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + STORY_LIFETIME_MS).toISOString(),
    })

    if (errors && errors.length > 0) {
      throw new Error(errors[0].message || 'Failed to post story')
    }
  }

  /** Active (non-expired) stories from the current user and their family connections, grouped by author */
  static async listActiveStories(): Promise<AuthorStories[]> {
    const user = await getCurrentUser()
    const connections = await getConnections(user.userId)
    const authorIds = [user.userId, ...connections.map((c) => c.friendId)]

    const { data: allStories } = await client.models.Story.list({ limit: 200 })
    const now = Date.now()

    const active = (allStories || []).filter(
      (story) => authorIds.includes(story.authorId) && new Date(story.expiresAt).getTime() > now
    )

    const grouped = new Map<string, AuthorStories>()
    for (const story of active) {
      const key = story.authorId
      const item: StoryItem = {
        id: story.id,
        mediaUrl: story.mediaUrl || '',
        mediaType: (story.mediaType as 'image' | 'video') || 'image',
        caption: story.caption || '',
        createdAt: story.createdAt || now.toString(),
        expiresAt: story.expiresAt,
        isOwn: story.authorId === user.userId,
      }
      if (!grouped.has(key)) {
        grouped.set(key, {
          authorId: story.authorId,
          authorName: story.authorName || 'Someone',
          authorAvatar: story.authorProfilePhoto || '',
          stories: [item],
        })
      } else {
        grouped.get(key)!.stories.push(item)
      }
    }

    // Sort each author's stories oldest-first (so the viewer plays in order)
    const result = Array.from(grouped.values()).map((group) => ({
      ...group,
      stories: group.stories.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    }))

    // Current user's own stories first, then most-recently-posted family first
    result.sort((a, b) => {
      if (a.authorId === user.userId) return -1
      if (b.authorId === user.userId) return 1
      const aLatest = new Date(a.stories[a.stories.length - 1].createdAt).getTime()
      const bLatest = new Date(b.stories[b.stories.length - 1].createdAt).getTime()
      return bLatest - aLatest
    })

    return result
  }

  static async deleteStory(storyId: string): Promise<void> {
    const { errors } = await client.models.Story.delete({ id: storyId })
    if (errors && errors.length > 0) {
      throw new Error(errors[0].message || 'Failed to delete story')
    }
  }
}
