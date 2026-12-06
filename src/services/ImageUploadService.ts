import { uploadData, getUrl, remove, list } from 'aws-amplify/storage';
import { getCurrentUser } from 'aws-amplify/auth';

export interface ImageUploadResult {
  url: string;
  key: string;
}

export class ImageUploadService {
  // Upload profile photo to public path (readable by all authenticated users)
  static async uploadProfilePhoto(file: File): Promise<ImageUploadResult> {
    try {
      const currentUser = await getCurrentUser();
      const fileExtension = file.name.split('.').pop();
      const fileName = `profile-${Date.now()}.${fileExtension}`;
      const path = `public/profile-photos/${currentUser.userId}/${fileName}`;

      await uploadData({
        path,
        data: file,
        options: { contentType: file.type },
      }).result;

      const url = await getUrl({ path }).then(r => r.url.toString());
      return { url, key: path };
    } catch (error) {
      console.error('Error uploading profile photo:', error);
      throw error;
    }
  }

  // Upload cover photo to public path
  static async uploadCoverPhoto(file: File): Promise<ImageUploadResult> {
    try {
      const currentUser = await getCurrentUser();
      const fileExtension = file.name.split('.').pop();
      const fileName = `cover-${Date.now()}.${fileExtension}`;
      const path = `public/cover-photos/${currentUser.userId}/${fileName}`;

      await uploadData({
        path,
        data: file,
        options: { contentType: file.type },
      }).result;

      const url = await getUrl({ path }).then(r => r.url.toString());
      return { url, key: path };
    } catch (error) {
      console.error('Error uploading cover photo:', error);
      throw error;
    }
  }

  // Upload feed photo to public path
  static async uploadFeedPhoto(file: File, filename?: string): Promise<ImageUploadResult> {
    try {
      const currentUser = await getCurrentUser();
      const fileExtension = file.name.split('.').pop();
      const finalFileName = filename || `feed-${Date.now()}.${fileExtension}`;
      const path = `public/feed-photos/${currentUser.userId}/${finalFileName}`;

      await uploadData({
        path,
        data: file,
        options: { contentType: file.type },
      }).result;

      const url = await getUrl({ path }).then(r => r.url.toString());
      return { url, key: path };
    } catch (error) {
      console.error('Error uploading feed photo:', error);
      throw error;
    }
  }

  // Alias kept for backwards compatibility
  static async uploadFeedPhotoPublic(file: File, filename?: string): Promise<ImageUploadResult> {
    return this.uploadFeedPhoto(file, filename);
  }

  // List feed photos for current user
  static async listFeedPhotos(): Promise<Array<{ key: string; url: string; lastModified?: Date }>> {
    try {
      const currentUser = await getCurrentUser();
      const prefix = `public/feed-photos/${currentUser.userId}/`;

      const result = await list({ path: prefix });

      const photos = await Promise.all(
        result.items
          .filter(item => item.path !== prefix)
          .map(async (item) => {
            try {
              const url = await getUrl({ path: item.path }).then(r => r.url.toString());
              return { key: item.path, url, lastModified: item.lastModified };
            } catch {
              return null;
            }
          })
      );

      const valid = photos.filter((p): p is NonNullable<typeof p> => p !== null);
      valid.sort((a, b) => {
        if (!a.lastModified || !b.lastModified) return 0;
        return b.lastModified.getTime() - a.lastModified.getTime();
      });
      return valid;
    } catch (error) {
      console.error('Error listing feed photos:', error);
      return [];
    }
  }

  // Delete image by path
  static async deleteImage(path: string): Promise<void> {
    try {
      await remove({ path });
    } catch (error) {
      console.error('Error deleting image:', error);
      throw error;
    }
  }

  // Validate image file
  static validateImageFile(file: File): { isValid: boolean; error?: string } {
    const maxSize = 5 * 1024 * 1024; // 5MB
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

    if (!allowedTypes.includes(file.type)) {
      return { isValid: false, error: 'Please upload a valid image file (JPEG, PNG, or WebP)' };
    }
    if (file.size > maxSize) {
      return { isValid: false, error: 'Image size must be less than 5MB' };
    }
    return { isValid: true };
  }
}

export default ImageUploadService;
