import { generateClient } from 'aws-amplify/data'
import { getCurrentUser, fetchUserAttributes } from 'aws-amplify/auth'
import type { Schema } from '../../amplify/data/resource'
import { ImageUploadService } from './ImageUploadService'

const client = generateClient<Schema>()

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

/** Get current user's profile by matching owner field (email-based Cognito) */
async function getCurrentUserProfile() {
  const user = await getCurrentUser()
  let email = user.signInDetails?.loginId || ''
  try {
    const attrs = await fetchUserAttributes()
    email = attrs.email || email
  } catch { /* ignore */ }

  const { data: allProfiles } = await client.models.UserProfile.list({ limit: 200 })
  const profile = (allProfiles || []).find(p => {
    const owner = p.owner || ''
    return owner === user.username || owner === email || owner === user.userId ||
      owner.startsWith(user.username + '::') || owner.startsWith(user.userId + '::')
  })
  return { user, email, profile: profile || null }
}

export interface CreatePostData {
  content: string
  images?: File[]
  videos?: File[]
  feeling?: string
}

export interface PostData {
  id: string
  content: string
  imageKeys: string[]
  imageUrls: string[]
  videoKeys: string[]
  videoUrls: string[]
  feeling: string
  authorId: string
  authorName: string
  authorProfilePhoto: string
  createdAt: string
  updatedAt: string
  likes: number
  comments: number
}

export class PostService {
  /**
   * Create a new post with optional images
   */
  static async createPost(postData: CreatePostData): Promise<PostData> {
    try {
      const { user, email, profile } = await getCurrentUserProfile()

      // Build author name
      let authorName = 'User'
      if (profile?.firstName || profile?.lastName) {
        authorName = `${profile.firstName || ''} ${profile.lastName || ''}`.trim()
      } else {
        const emailPart = (email || '').split('@')[0]
        authorName = emailPart.charAt(0).toUpperCase() + emailPart.slice(1) || 'User'
      }

      // Get profile photo URL
      let authorProfilePhoto = ''
      if (profile?.profilePhotoKey) {
        try {
          const { getImageUrl } = await import('@/utils/imageUtils')
          authorProfilePhoto = await getImageUrl(profile.profilePhotoKey) || ''
        } catch {
          authorProfilePhoto = profile.profilePhotoUrl || ''
        }
      } else if (profile?.profilePhotoUrl) {
        authorProfilePhoto = profile.profilePhotoUrl
      }
      
      console.log('Final author data:', { authorName, authorProfilePhoto })

      let imageKeys: string[] = []
      let imageUrls: string[] = []

      // Upload images if provided
      if (postData.images && postData.images.length > 0) {
        const uploadPromises = postData.images.map(async (image) => {
          const timestamp = Date.now()
          const extension = image.name.split('.').pop()
          const filename = `post-${timestamp}-${Math.random().toString(36).substr(2, 9)}.${extension}`
          
          try {
            // Try to upload to feed-photos folder first
            const uploadResult = await ImageUploadService.uploadFeedPhoto(image, filename)
            return {
              key: uploadResult.key,
              url: uploadResult.url || ''
            }
          } catch (error) {
            // Fallback to public folder if feed-photos fails
            console.warn('Failed to upload to feed-photos, falling back to public folder:', error)
            const uploadResult = await ImageUploadService.uploadFeedPhotoPublic(image, filename)
            return {
              key: uploadResult.key,
              url: uploadResult.url || ''
            }
          }
        })

        const uploadResults = await Promise.all(uploadPromises)
        imageKeys = uploadResults.map(result => result.key)
        imageUrls = uploadResults.map(result => result.url)
      }

      let videoKeys: string[] = []
      let videoUrls: string[] = []

      // Upload videos if provided
      if (postData.videos && postData.videos.length > 0) {
        const uploadPromises = postData.videos.map(async (video) => {
          const timestamp = Date.now()
          const extension = video.name.split('.').pop()
          const filename = `post-video-${timestamp}-${Math.random().toString(36).substr(2, 9)}.${extension}`

          try {
            const uploadResult = await ImageUploadService.uploadFeedPhoto(video, filename)
            return {
              key: uploadResult.key,
              url: uploadResult.url || ''
            }
          } catch (error) {
            console.warn('Failed to upload video to feed-photos, falling back to public folder:', error)
            const uploadResult = await ImageUploadService.uploadFeedPhotoPublic(video, filename)
            return {
              key: uploadResult.key,
              url: uploadResult.url || ''
            }
          }
        })

        const uploadResults = await Promise.all(uploadPromises)
        videoKeys = uploadResults.map(result => result.key)
        videoUrls = uploadResults.map(result => result.url)
      }

      // Create the post
      const result = await client.models.Post.create({
        content: postData.content,
        imageKeys,
        imageUrls,
        videoKeys,
        videoUrls,
        feeling: postData.feeling || '',
        authorId: user.userId,
        authorName,
        authorProfilePhoto,
        likes: 0,
        comments: 0
      })

      if (!result.data) {
        throw new Error('Failed to create post')
      }

      return {
        id: result.data.id,
        content: result.data.content || '',
        imageKeys: (result.data.imageKeys || []).filter((key): key is string => key !== null),
        imageUrls: (result.data.imageUrls || []).filter((url): url is string => url !== null),
        videoKeys: (result.data.videoKeys || []).filter((key): key is string => key !== null),
        videoUrls: (result.data.videoUrls || []).filter((url): url is string => url !== null),
        feeling: result.data.feeling || '',
        authorId: result.data.authorId || '',
        authorName: result.data.authorName || '',
        authorProfilePhoto: result.data.authorProfilePhoto || '',
        createdAt: result.data.createdAt || new Date().toISOString(),
        updatedAt: result.data.updatedAt || new Date().toISOString(),
        likes: result.data.likes || 0,
        comments: result.data.comments || 0
      }
    } catch (error) {
      console.error('Error creating post:', error)
      throw new Error('Failed to create post. Please try again.')
    }
  }

  /**
   * Get all posts for the feed (only from connected users and own posts)
   */
  static async getPosts(limit: number = 20, nextToken?: string): Promise<{
    posts: PostData[]
    nextToken?: string
  }> {
    try {
      const currentUser = await getCurrentUser()
      const currentUserId = currentUser.userId
      
      // Get user's connections to filter posts
      let connections: Array<{ id: string; friendId: string; inviterId: string; createdAt: string | null }> = []
      try {
        const { getConnections } = await import('./ConnectionService')
        connections = await withRetry(() => getConnections(currentUserId), [])
      } catch (error) {
        console.warn('Failed to load connections, showing only own posts:', error)
      }
      
      // Create array of allowed user IDs (connections + current user)
      const allowedUserIds = [
        currentUserId, // Include own posts
        ...connections.map(conn => conn.friendId) // Include posts from connected friends
      ]
      
      console.log('Loading feed for user:', currentUserId)
      console.log('User connections:', connections.length)
      console.log('Allowed post authors:', allowedUserIds)

      // If user has no connections, only show their own posts
      if (connections.length === 0) {
        console.log('User has no connections, showing only own posts')
      }

      // Get more posts than needed since we'll filter them
      let allFilteredPosts: any[] = []
      let currentNextToken = nextToken
      let attempts = 0
      const maxAttempts = 3 // Prevent infinite loops

      while (allFilteredPosts.length < limit && attempts < maxAttempts) {
        attempts++
        
        const result = await withRetry(
          () => client.models.Post.list({
            limit: limit * 2, // Get more posts since we'll filter them
            nextToken: currentNextToken,
            authMode: 'userPool'
          }),
          { data: [], nextToken: undefined }
        )

        if (!result.data || result.data.length === 0) {
          break // No more posts available
        }

        // Filter posts to only include those from connected users or self
        const filteredBatch = result.data.filter(post => {
          if (!post.authorId) return false // Skip posts without author ID
          const isAllowed = allowedUserIds.includes(post.authorId)
          if (!isAllowed) {
            console.log('Filtering out post from non-connected user:', post.authorId)
          }
          return isAllowed
        })

        allFilteredPosts.push(...filteredBatch)
        currentNextToken = result.nextToken || undefined

        // If no more posts or we've reached our limit, stop
        if (!result.nextToken || allFilteredPosts.length >= limit) {
          break
        }
      }

      // Take only the requested limit after filtering
      const postsToProcess = allFilteredPosts.slice(0, limit)

      console.log(`Loaded ${allFilteredPosts.length} posts from connected users, processing ${postsToProcess.length}`)

      // Process posts and regenerate image URLs from keys
      const posts: PostData[] = await Promise.all(
        postsToProcess.map((post) => this.transformRawPost(post, currentUserId))
      )

      // Sort by creation date (newest first)
      posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

      return {
        posts,
        nextToken: currentNextToken || undefined
      }
    } catch (error) {
      console.error('Error fetching posts:', error)
      throw new Error('Failed to load posts. Please try again.')
    }
  }

  /**
   * Get a specific author's own posts (e.g. for viewing a family member's profile)
   */
  static async getPostsByAuthor(authorId: string, limit: number = 20): Promise<PostData[]> {
    try {
      const currentUser = await getCurrentUser()

      const result = await withRetry(
        () => client.models.Post.list({
          filter: { authorId: { eq: authorId } },
          limit,
          authMode: 'userPool'
        }),
        { data: [] }
      )

      if (!result.data || result.data.length === 0) {
        return []
      }

      const posts: PostData[] = await Promise.all(
        result.data.map((post) => this.transformRawPost(post, currentUser.userId))
      )

      posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

      return posts
    } catch (error) {
      console.error('Error fetching posts by author:', error)
      return []
    }
  }

  /**
   * Shared per-post transform: regenerates fresh image/video/avatar URLs and
   * the live comment count for a single raw Post record.
   */
  private static async transformRawPost(post: any, currentUserId: string): Promise<PostData> {
      let freshImageUrls: string[] = []
          
          // Regenerate image URLs from keys to ensure they're not expired
          if (post.imageKeys && post.imageKeys.length > 0) {
            try {
              const { getImageUrl } = await import('@/utils/imageUtils')
              const urlPromises = post.imageKeys
                .filter((key: any): key is string => key !== null && key !== '')
                .map(async (key: string) => {
                  try {
                    return await getImageUrl(key)
                  } catch (error) {
                    console.warn('Failed to get URL for image key:', key, error)
                    return null
                  }
                })
              
              const urls = await Promise.all(urlPromises)
              freshImageUrls = urls.filter((url): url is string => url !== null && url !== '')
              
              console.log('Regenerated image URLs for post:', post.id, freshImageUrls)
            } catch (error) {
              console.warn('Failed to regenerate image URLs for post:', post.id, error)
              // Fallback to stored URLs if regeneration fails
              freshImageUrls = (post.imageUrls || []).filter((url: any): url is string => url !== null)
            }
          }

          let freshVideoUrls: string[] = []

          // Regenerate video URLs from keys to ensure they're not expired
          if (post.videoKeys && post.videoKeys.length > 0) {
            try {
              const { getImageUrl } = await import('@/utils/imageUtils')
              const urlPromises = post.videoKeys
                .filter((key: any): key is string => key !== null && key !== '')
                .map(async (key: string) => {
                  try {
                    return await getImageUrl(key)
                  } catch (error) {
                    console.warn('Failed to get URL for video key:', key, error)
                    return null
                  }
                })

              const urls = await Promise.all(urlPromises)
              freshVideoUrls = urls.filter((url): url is string => url !== null && url !== '')
            } catch (error) {
              console.warn('Failed to regenerate video URLs for post:', post.id, error)
              freshVideoUrls = (post.videoUrls || []).filter((url: any): url is string => url !== null)
            }
          }

          // Handle profile photo with proper fallback
          let freshAuthorProfilePhoto = post.authorProfilePhoto || ''
          if (post.authorId && post.authorName) {
            try {
              // For current user, try to get fresh profile photo URL
              if (post.authorId === currentUserId) {
                const userProfile = await client.models.UserProfile.list({
                  filter: { 
                    owner: { eq: post.authorId }
                  }
                })
                
                const profile = userProfile.data[0]
                if (profile?.profilePhotoKey) {
                  try {
                    const { getImageUrl } = await import('@/utils/imageUtils')
                    const freshPhotoUrl = await getImageUrl(profile.profilePhotoKey)
                    if (freshPhotoUrl) {
                      freshAuthorProfilePhoto = freshPhotoUrl
                      console.log('Regenerated profile photo URL for current user post:', post.authorName, freshPhotoUrl)
                    }
                  } catch (error) {
                    console.warn('Failed to regenerate profile photo URL for current user:', post.authorName, error)
                  }
                }
              } else {
                // For friends' posts, use the specialized method
                const { ProfilePhotoService } = await import('./ProfilePhotoService')
                freshAuthorProfilePhoto = await ProfilePhotoService.getFriendProfilePhotoForPost(
                  post.authorId,
                  post.authorName,
                  post.authorProfilePhoto
                )
                console.log('Got friend profile photo for post:', post.authorName, freshAuthorProfilePhoto)
              }
              
              // If we still don't have a photo, use the fallback
              if (!freshAuthorProfilePhoto) {
                const { ProfilePhotoService } = await import('./ProfilePhotoService')
                freshAuthorProfilePhoto = ProfilePhotoService.getProfilePhotoWithFallback(
                  post.authorId,
                  post.authorName,
                  post.authorProfilePhoto
                )
                console.log('Using fallback avatar for post author:', post.authorName, freshAuthorProfilePhoto)
              }
            } catch (error) {
              console.warn('Failed to get profile photo for author:', post.authorName, error)
              // Ultimate fallback
              const { ProfilePhotoService } = await import('./ProfilePhotoService')
              freshAuthorProfilePhoto = ProfilePhotoService.getProfilePhotoWithFallback(
                post.authorId,
                post.authorName,
                null
              )
            }
          }

          // Get actual comment count from database for accuracy
          let actualCommentCount = post.comments || 0;
          try {
            const commentCountResponse = await client.models.Comment.list({
              filter: { postId: { eq: post.id } }
            });
            actualCommentCount = commentCountResponse.data?.length || 0;
            console.log(`Post ${post.id}: DB count = ${post.comments}, Actual count = ${actualCommentCount}`);
            
            // If counts don't match, update the post record
            if ((post.comments || 0) !== actualCommentCount) {
              console.log(`Updating comment count for post ${post.id}: ${post.comments} -> ${actualCommentCount}`);
              try {
                await client.models.Post.update({
                  id: post.id,
                  comments: actualCommentCount
                });
              } catch (updateError) {
                console.warn('Failed to update post comment count:', updateError);
              }
            }
          } catch (error) {
            console.warn('Failed to get actual comment count for post:', post.id, error);
          }

      return {
        id: post.id,
        content: post.content || '',
        imageKeys: (post.imageKeys || []).filter((key: any): key is string => key !== null),
        imageUrls: freshImageUrls,
        videoKeys: (post.videoKeys || []).filter((key: any): key is string => key !== null),
        videoUrls: freshVideoUrls,
        feeling: post.feeling || '',
        authorId: post.authorId || '',
        authorName: post.authorName || '',
        authorProfilePhoto: freshAuthorProfilePhoto,
        createdAt: post.createdAt || '',
        updatedAt: post.updatedAt || '',
        likes: post.likes || 0,
        comments: actualCommentCount
      }
  }

  /**
   * Delete a post (only by the author)
   */
  static async deletePost(postId: string): Promise<void> {
    try {
      await client.models.Post.delete({ id: postId })
    } catch (error) {
      console.error('Error deleting post:', error)
      throw new Error('Failed to delete post. Please try again.')
    }
  }

  /**
   * Like/unlike a post — tracked per user via localStorage to prevent duplicate likes.
   * Returns true if the post is now liked, false if unliked.
   */
  static async toggleLike(postId: string): Promise<boolean> {
    try {
      const { user } = await getCurrentUserProfile()
      const storageKey = `liked_posts_${user.userId}`
      const liked: string[] = JSON.parse(localStorage.getItem(storageKey) || '[]')
      const alreadyLiked = liked.includes(postId)

      const post = await client.models.Post.get({ id: postId })
      if (!post.data) return false

      const currentLikes = post.data.likes || 0
      const newLikes = alreadyLiked ? Math.max(0, currentLikes - 1) : currentLikes + 1

      const updateResult = await (client.models.Post.update as any)({ id: postId, likes: newLikes })
      if (updateResult?.errors?.length) {
        throw new Error(updateResult.errors[0].message || 'Failed to save like')
      }

      // Update localStorage tracking
      const updated = alreadyLiked ? liked.filter(id => id !== postId) : [...liked, postId]
      localStorage.setItem(storageKey, JSON.stringify(updated))

      return !alreadyLiked
    } catch (error) {
      console.error('Error toggling like:', error)
      throw new Error('Failed to update like. Please try again.')
    }
  }

  /** Check if current user has liked a post */
  static async isLikedByCurrentUser(postId: string): Promise<boolean> {
    try {
      const { user } = await getCurrentUserProfile()
      const liked: string[] = JSON.parse(localStorage.getItem(`liked_posts_${user.userId}`) || '[]')
      return liked.includes(postId)
    } catch {
      return false
    }
  }

  /** Save/unsave a post for the current user (personal bookmark, not a shared count) */
  static async toggleSavePost(postId: string): Promise<boolean> {
    const { user } = await getCurrentUserProfile()
    const storageKey = `saved_posts_${user.userId}`
    const saved: string[] = JSON.parse(localStorage.getItem(storageKey) || '[]')
    const alreadySaved = saved.includes(postId)
    const updated = alreadySaved ? saved.filter(id => id !== postId) : [...saved, postId]
    localStorage.setItem(storageKey, JSON.stringify(updated))
    return !alreadySaved
  }

  static async isSavedByCurrentUser(postId: string): Promise<boolean> {
    try {
      const { user } = await getCurrentUserProfile()
      const saved: string[] = JSON.parse(localStorage.getItem(`saved_posts_${user.userId}`) || '[]')
      return saved.includes(postId)
    } catch {
      return false
    }
  }

  /** Hide a single post from the current user's own feed */
  static async hidePost(postId: string): Promise<void> {
    const { user } = await getCurrentUserProfile()
    const storageKey = `hidden_posts_${user.userId}`
    const hidden: string[] = JSON.parse(localStorage.getItem(storageKey) || '[]')
    if (!hidden.includes(postId)) {
      localStorage.setItem(storageKey, JSON.stringify([...hidden, postId]))
    }
  }

  static async getHiddenPostIds(): Promise<string[]> {
    try {
      const { user } = await getCurrentUserProfile()
      return JSON.parse(localStorage.getItem(`hidden_posts_${user.userId}`) || '[]')
    } catch {
      return []
    }
  }

  /** Mute an author so their posts no longer show in the current user's feed */
  static async muteAuthor(authorId: string): Promise<void> {
    const { user } = await getCurrentUserProfile()
    const storageKey = `muted_authors_${user.userId}`
    const muted: string[] = JSON.parse(localStorage.getItem(storageKey) || '[]')
    if (!muted.includes(authorId)) {
      localStorage.setItem(storageKey, JSON.stringify([...muted, authorId]))
    }
  }

  static async getMutedAuthorIds(): Promise<string[]> {
    try {
      const { user } = await getCurrentUserProfile()
      return JSON.parse(localStorage.getItem(`muted_authors_${user.userId}`) || '[]')
    } catch {
      return []
    }
  }

  /**
   * Debug method to check current user's connections
   */
  static async debugUserConnections(): Promise<void> {
    try {
      const currentUser = await getCurrentUser()
      const currentUserId = currentUser.userId
      
      console.log('=== DEBUG USER CONNECTIONS ===')
      console.log('Current user ID:', currentUserId)
      console.log('Current user email:', currentUser.signInDetails?.loginId)
      
      const { getConnections } = await import('./ConnectionService')
      const connections = await getConnections(currentUserId)
      
      console.log('Total connections:', connections.length)
      connections.forEach((conn, index) => {
        console.log(`Connection ${index + 1}:`, {
          id: conn.id,
          friendId: conn.friendId,
          inviterId: conn.inviterId,
          createdAt: conn.createdAt
        })
      })
      
      const allowedUserIds = [currentUserId, ...connections.map(conn => conn.friendId)]
      console.log('Posts will be shown from these user IDs:', allowedUserIds)
      console.log('=== END DEBUG ===')
    } catch (error) {
      console.error('Debug connections error:', error)
    }
  }

  /**
   * Get user's posts with images for Photos gallery
   */
  static async getUserPhotos(userId?: string): Promise<string[]> {
    try {
      const currentUser = await getCurrentUser()
      const targetUserId = userId || currentUser.userId
      
      console.log('Loading photos for user:', targetUserId)

      // Get all posts for the user
      const result = await withRetry(
        () => client.models.Post.list({
          filter: {
            authorId: { eq: targetUserId }
          },
          authMode: 'userPool'
        }),
        { data: [] }
      )

      if (!result.data || result.data.length === 0) {
        console.log('No posts found for user:', targetUserId)
        return []
      }

      // Extract all image URLs from posts
      const allImageUrls: string[] = []
      
      for (const post of result.data) {
        if (post.imageKeys && post.imageKeys.length > 0) {
          try {
            const { getImageUrl } = await import('@/utils/imageUtils')
            
            // Get fresh URLs for all image keys
            const urlPromises = post.imageKeys
              .filter((key: any): key is string => key !== null && key !== '')
              .map(async (key: string) => {
                try {
                  return await getImageUrl(key)
                } catch (error) {
                  console.warn('Failed to get URL for image key:', key, error)
                  return null
                }
              })
            
            const urls = await Promise.all(urlPromises)
            const validUrls = urls.filter((url): url is string => url !== null && url !== '')
            allImageUrls.push(...validUrls)
            
          } catch (error) {
            console.warn('Failed to generate image URLs for post:', post.id, error)
            // Fallback to stored URLs if regeneration fails
            if (post.imageUrls && post.imageUrls.length > 0) {
              const validStoredUrls = post.imageUrls.filter((url: any): url is string => url !== null)
              allImageUrls.push(...validStoredUrls)
            }
          }
        }
      }

      console.log(`Found ${allImageUrls.length} photos for user:`, targetUserId)
      return allImageUrls

    } catch (error) {
      console.error('Error fetching user photos:', error)
      return []
    }
  }
}
