import { uploadData, getUrl, list, remove } from 'aws-amplify/storage';
import { getCurrentUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

export class ProfilePhotoService {
  /**
   * Upload a profile photo and update user profile
   */
  static async uploadProfilePhoto(userId: string, file: File): Promise<{
    success: boolean;
    photoUrl?: string;
    photoKey?: string;
    error?: string;
  }> {
    try {
      console.log('Uploading profile photo for user:', userId);

      const fileExtension = file.name.split('.').pop() || 'jpg';
      const photoPath = `public/profile-photos/${userId}/avatar-${Date.now()}.${fileExtension}`;

      await uploadData({
        path: photoPath,
        data: file,
        options: {
          contentType: file.type,
          metadata: { userId, uploadDate: new Date().toISOString() },
        },
      }).result;

      console.log('File uploaded successfully:', photoPath);

      // Update user profile with the new photo path
      const userProfile = await client.models.UserProfile.list({
        filter: { owner: { eq: userId } },
      });

      if (userProfile.data && userProfile.data.length > 0) {
        await client.models.UserProfile.update({
          id: userProfile.data[0].id,
          profilePhotoKey: photoPath,
        });
      }

      const photoUrl = await this.getPhotoUrl(photoPath);
      return { success: true, photoUrl: photoUrl || undefined, photoKey: photoPath };
    } catch (error) {
      console.error('Error uploading profile photo:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Upload failed',
      };
    }
  }

  /**
   * Get a presigned URL for any stored photo path
   */
  static async getPhotoUrl(path: string): Promise<string | null> {
    try {
      if (!path) return null;
      const result = await getUrl({ path, options: { expiresIn: 3600 } });
      return result.url.toString();
    } catch (error) {
      console.error('Error getting photo URL:', error);
      return null;
    }
  }

  /**
   * Alias for getProfilePhotoUrlByUserId (backwards compatibility)
   */
  static async getProfilePhotoUrl(userId: string): Promise<string | null> {
    return this.getProfilePhotoUrlByUserId(userId);
  }

  /**
   * Get profile photo URL for a user (looks up their profile)
   */
  static async getProfilePhotoUrlByUserId(userId: string): Promise<string | null> {
    try {
      const userProfile = await client.models.UserProfile.list({
        filter: { owner: { eq: userId } },
      });

      if (!userProfile.data || userProfile.data.length === 0) return null;

      const profile = userProfile.data[0];
      if (!profile.profilePhotoKey) return null;

      return this.getPhotoUrl(profile.profilePhotoKey);
    } catch (error) {
      console.error('Error getting profile photo for user:', userId, error);
      return null;
    }
  }

  /**
   * Get profile photo for display in posts/comments (with fallback)
   */
  static async getFriendProfilePhotoForPost(
    userId: string,
    userName: string,
    storedPhotoUrl?: string | null
  ): Promise<string> {
    try {
      if (storedPhotoUrl && storedPhotoUrl.includes('amazonaws.com')) {
        return storedPhotoUrl;
      }

      const freshUrl = await this.getProfilePhotoUrlByUserId(userId);
      if (freshUrl) return freshUrl;

      return this.getProfilePhotoWithFallback(userId, userName, null);
    } catch (error) {
      console.warn('Error getting friend profile photo, using fallback:', error);
      return this.getProfilePhotoWithFallback(userId, userName, null);
    }
  }

  /**
   * Generate an avatar URL with initials as fallback
   */
  static getProfilePhotoWithFallback(
    userId: string,
    userName: string,
    profilePhotoUrl?: string | null
  ): string {
    if (profilePhotoUrl) return profilePhotoUrl;

    const initials = userName
      .split(' ')
      .map(n => n.charAt(0))
      .join('')
      .substring(0, 2)
      .toUpperCase();

    const colors = [
      '6366f1', 'ef4444', '10b981', 'f59e0b',
      '8b5cf6', 'ec4899', '06b6d4', '84cc16', 'f97316', '6b7280',
    ];
    const colorIndex =
      userId.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) % colors.length;

    return `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&background=${colors[colorIndex]}&color=fff&size=64&font-size=0.6`;
  }

  /**
   * Delete profile photo from S3 and clear the key in DB
   */
  static async deleteProfilePhoto(userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const userProfile = await client.models.UserProfile.list({
        filter: { owner: { eq: userId } },
      });

      if (!userProfile.data || userProfile.data.length === 0) {
        return { success: false, error: 'No profile found' };
      }

      const profile = userProfile.data[0];
      if (!profile.profilePhotoKey) {
        return { success: false, error: 'No profile photo to delete' };
      }

      await remove({ path: profile.profilePhotoKey });
      await client.models.UserProfile.update({
        id: profile.id,
        profilePhotoKey: null,
      });

      return { success: true };
    } catch (error) {
      console.error('Error deleting profile photo:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Delete failed',
      };
    }
  }

  /**
   * List all profile photos for a user
   */
  static async listUserProfilePhotos(userId: string): Promise<string[]> {
    try {
      const result = await list({ path: `public/profile-photos/${userId}/` });
      return result.items.map(item => item.path);
    } catch (error) {
      console.error('Error listing profile photos:', error);
      return [];
    }
  }
}
