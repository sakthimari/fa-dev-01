import { getUrl } from 'aws-amplify/storage';

/**
 * Get a presigned URL for an S3 path.
 * Paths are stored as full paths like `public/profile-photos/{userId}/file.jpg`
 */
export const getImageUrl = async (path: string | undefined | null): Promise<string | null> => {
  if (!path) return null;

  // If it's already a full HTTP URL (presigned or CDN), return as-is
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }

  try {
    const result = await getUrl({ path });
    let url = result.url.toString();

    // Fix HTML entity encoding issues (convert &amp; to &)
    if (url.includes('&amp;')) {
      url = url.replace(/&amp;/g, '&');
    }

    return url;
  } catch (error) {
    console.error('Error getting image URL for path:', path, error);
    return null;
  }
};

export const getProfileImageUrl = async (profilePhotoKey: string | undefined | null): Promise<string | null> => {
  return getImageUrl(profilePhotoKey);
};

export const getCoverImageUrl = async (coverPhotoKey: string | undefined | null): Promise<string | null> => {
  return getImageUrl(coverPhotoKey);
};
