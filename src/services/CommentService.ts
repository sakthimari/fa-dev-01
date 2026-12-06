import { generateClient } from 'aws-amplify/data';
import { getCurrentUser, fetchUserAttributes } from 'aws-amplify/auth';
import type { Schema } from '../../amplify/data/resource';
import { ProfilePhotoService } from './ProfilePhotoService';
import { commentEvents } from '../utils/commentEvents';

/** Get current user's profile by matching owner field (email-based Cognito) */
async function getCurrentUserProfile() {
  const user = await getCurrentUser();
  let email = user.signInDetails?.loginId || '';
  try {
    const attrs = await fetchUserAttributes();
    email = attrs.email || email;
  } catch { /* ignore */ }

  const { data: allProfiles } = await client.models.UserProfile.list({ limit: 200 });
  const profile = (allProfiles || []).find(p => {
    const owner = p.owner || '';
    return owner === user.username || owner === email || owner === user.userId ||
      owner.startsWith(user.username + '::') || owner.startsWith(user.userId + '::');
  });
  return { user, email, profile: profile || null };
}

const client = generateClient<Schema>();

export interface CreateCommentInput {
  content: string;
  postId: string;
}

export interface CommentData {
  id: string;
  content: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorProfilePhoto: string | null;
  createdAt: string;
  updatedAt: string;
  owner?: string;
}

export class CommentService {
  /**
   * Create a new comment
   */
  static async createComment(input: CreateCommentInput): Promise<CommentData | null> {
    try {
      const { user, email, profile } = await getCurrentUserProfile();

      if (!user?.userId) {
        console.error('No authenticated user');
        return null;
      }

      // Build author name — guard against null/undefined fields
      let authorName = 'Anonymous User';
      if (profile?.firstName || profile?.lastName) {
        authorName = `${profile.firstName || ''} ${profile.lastName || ''}`.trim();
      } else {
        const emailPart = (email || '').split('@')[0];
        authorName = emailPart.charAt(0).toUpperCase() + emailPart.slice(1) || 'Anonymous User';
      }

      // Get profile photo with fallback avatar
      let authorProfilePhoto: string | null = null;
      try {
        authorProfilePhoto = await ProfilePhotoService.getProfilePhotoWithFallback(user.userId, authorName);
      } catch {
        authorProfilePhoto = profile?.profilePhotoUrl || null;
      }
      
      console.log('Step 3: Preparing comment data...');
      const commentInput = {
        content: input.content,
        postId: input.postId,
        authorId: user.userId,
        authorName: authorName,
        authorProfilePhoto: authorProfilePhoto,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      
      console.log('Comment input for creation:', commentInput);
      
      console.log('Step 4: Creating comment in database...');
      const response = await client.models.Comment.create(commentInput);
      
      console.log('Comment creation response:', response);
      console.log('Response data:', response.data);
      console.log('Response errors:', response.errors);

      if (response.data) {
        console.log('✅ Comment created successfully:', response.data);
        
        // Increment comment count on the post
        await this.incrementPostCommentCount(input.postId);
        
        // Generate fresh profile photo URL
        const commentWithFreshUrl = await this.generateFreshCommentUrls([response.data]);
        const finalComment = commentWithFreshUrl[0] || null;
        
        console.log('🎉 Final comment with fresh URLs:', finalComment);
        
        // Emit comment added event for real-time updates
        if (finalComment) {
          commentEvents.emit('commentAdded', {
            postId: input.postId,
            comment: finalComment
          });
          console.log('📡 Comment event emitted for real-time updates');
        }
        
        return finalComment;
      } else {
        console.error('Comment creation failed - no data in response:', response);
        console.error('Response errors:', response.errors);
        
        // Print detailed error information
        if (response.errors && response.errors.length > 0) {
          response.errors.forEach((error, index) => {
            console.error(`Error ${index + 1}:`, error);
          });
        }
        
        return null;
      }
    } catch (error) {
      console.error('Error creating comment - full error:', error);
      console.error('Error details:', {
        message: (error as any)?.message,
        name: (error as any)?.name,
        stack: (error as any)?.stack
      });
      return null;
    }
  }

  /**
   * Get comments for a specific post
   */
  static async getCommentsByPostId(postId: string): Promise<CommentData[]> {
    try {
      console.log('🔍 Fetching comments for post:', postId);
      
      // Get current user for logging
      let currentUserId = 'unknown';
      try {
        const user = await getCurrentUser();
        currentUserId = user.userId;
      } catch (error) {
        console.warn('Could not get current user for comment fetching:', error);
      }
      
      console.log('👤 Current user requesting comments:', currentUserId);
      
      // Primary strategy: Standard query with postId filter
      const response = await client.models.Comment.list({
        filter: {
          postId: {
            eq: postId
          }
        }
      });

      console.log('📋 Primary query response:', {
        dataLength: response.data?.length || 0,
        hasData: !!response.data,
        errors: response.errors
      });

      let comments = response.data || [];

      // Fallback strategy: If no comments found or errors, try client-side filtering
      if (comments.length === 0 || (response.errors && response.errors.length > 0)) {
        console.log('🔄 Primary query returned no results or had errors, trying fallback strategy...');
        
        try {
          const allCommentsResponse = await client.models.Comment.list();
          if (allCommentsResponse.data) {
            const filteredComments = allCommentsResponse.data.filter(comment => 
              comment.postId === postId
            );
            
            console.log('🎯 Fallback strategy results:', {
              allComments: allCommentsResponse.data.length,
              filteredForPost: filteredComments.length
            });
            
            if (filteredComments.length > comments.length) {
              console.log('✅ Fallback strategy found more comments, using those');
              comments = filteredComments;
            }
          }
        } catch (fallbackError) {
          console.warn('⚠️ Fallback strategy also failed:', fallbackError);
        }
      }

      if (comments && comments.length > 0) {
        console.log('💬 Comment details:');
        comments.forEach((comment, index) => {
          console.log(`  Comment ${index + 1}:`, {
            id: comment.id,
            authorId: comment.authorId,
            authorName: comment.authorName,
            content: comment.content?.substring(0, 50) + '...',
            createdAt: comment.createdAt
          });
        });

        // Generate fresh URLs for all comments
        const commentsWithFreshUrls = await this.generateFreshCommentUrls(comments);
        
        // Sort by creation date (newest first)
        const sortedComments = commentsWithFreshUrls.sort((a, b) => 
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        
        console.log('✅ Successfully processed', sortedComments.length, 'comments for post:', postId);
        
        return sortedComments;
      }
      
      console.log('⚠️ No comment data returned for post:', postId);
      return [];
    } catch (error) {
      console.error('❌ Error fetching comments for post:', postId, error);
      return [];
    }
  }

  /**
   * Delete a comment (only by owner)
   */
  static async deleteComment(commentId: string, postId: string): Promise<boolean> {
    try {
      console.log('Deleting comment:', commentId);
      
      const response = await client.models.Comment.delete({ id: commentId });
      
      if (response.data) {
        // Decrement comment count on the post
        await this.decrementPostCommentCount(postId);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error deleting comment:', error);
      return false;
    }
  }

  /**
   * Generate fresh URLs for comment authors' profile photos
   */
  private static async generateFreshCommentUrls(comments: any[]): Promise<CommentData[]> {
    const commentsWithFreshUrls = await Promise.all(
      comments.map(async (comment) => {
        let freshProfilePhotoUrl = comment.authorProfilePhoto;
        
        try {
          // Use ProfilePhotoService to get profile photo with fallback
          freshProfilePhotoUrl = await ProfilePhotoService.getProfilePhotoWithFallback(
            comment.authorId, 
            comment.authorName
          );
          console.log(`Got fresh profile photo for ${comment.authorName}:`, freshProfilePhotoUrl);
        } catch (error) {
          console.warn('Could not generate fresh profile photo URL for comment:', error);
          // Keep original URL as fallback
          freshProfilePhotoUrl = comment.authorProfilePhoto;
        }

        return {
          id: comment.id,
          content: comment.content,
          postId: comment.postId,
          authorId: comment.authorId,
          authorName: comment.authorName,
          authorProfilePhoto: freshProfilePhotoUrl,
          createdAt: comment.createdAt,
          updatedAt: comment.updatedAt,
          owner: comment.owner,
        };
      })
    );

    return commentsWithFreshUrls;
  }

  /**
   * Increment comment count on a post
   */
  private static async incrementPostCommentCount(postId: string): Promise<void> {
    try {
      // Get current post
      const postResponse = await client.models.Post.get({ id: postId });
      if (postResponse.data) {
        const currentCount = (postResponse.data as any).comments || 0;
        await client.models.Post.update({
          id: postId,
          comments: currentCount + 1,
        });
      }
    } catch (error) {
      console.warn('Could not increment comment count:', error);
    }
  }

  /**
   * Decrement comment count on a post
   */
  private static async decrementPostCommentCount(postId: string): Promise<void> {
    try {
      // Get current post
      const postResponse = await client.models.Post.get({ id: postId });
      if (postResponse.data) {
        const currentCount = (postResponse.data as any).comments || 0;
        await client.models.Post.update({
          id: postId,
          comments: Math.max(0, currentCount - 1), // Ensure it doesn't go below 0
        });
      }
    } catch (error) {
      console.warn('Could not decrement comment count:', error);
    }
  }

  /**
   * Get comment count for a post
   */
  static async getCommentCount(postId: string): Promise<number> {
    try {
      const response = await client.models.Comment.list({
        filter: {
          postId: {
            eq: postId
          }
        }
      });
      
      return response.data?.length || 0;
    } catch (error) {
      console.error('Error getting comment count:', error);
      return 0;
    }
  }

  /**
   * Debug method to test comment permissions
   */
  static async debugCommentPermissions(postId: string): Promise<any> {
    try {
      console.group('🔐 Comment Permissions Debug');
      
      const user = await getCurrentUser();
      console.log('Current user:', {
        userId: user.userId,
        email: user.signInDetails?.loginId
      });
      
      // Test reading comments
      const comments = await this.getCommentsByPostId(postId);
      console.log('Can read comments:', comments.length > 0 ? '✅' : '⚠️ No comments or permission denied');
      
      // Test creating a comment (dry run)
      console.log('Testing comment creation permissions...');
      
      const testInput = {
        content: `Test comment from ${user.userId} at ${new Date().toISOString()}`,
        postId: postId
      };
      
      try {
        const testComment = await this.createComment(testInput);
        console.log('Can create comments:', testComment ? '✅' : '❌');
        
        // Clean up test comment if created
        if (testComment && testComment.id) {
          await this.deleteComment(testComment.id, postId);
          console.log('Test comment cleaned up');
        }
        
      } catch (createError) {
        console.log('Cannot create comments:', '❌', (createError as any)?.message || createError);
      }
      
      console.groupEnd();
      
      return {
        userId: user.userId,
        canRead: comments.length >= 0, // True if no error occurred
        testResults: 'Check console for details'
      };
      
    } catch (error) {
      console.error('Debug permissions failed:', error);
      return { error: (error as any)?.message || 'Unknown error' };
    }
  }
}
