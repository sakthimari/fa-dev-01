import { generateClient } from "aws-amplify/data";
import type { Schema } from "../../amplify/data/resource";
import { getImageUrl } from "@/utils/imageUtils";
import { getCurrentUser } from 'aws-amplify/auth';

const client = generateClient<Schema>();

export interface UserProfileData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  birthday: string;
  gender: string;
  bio: string;
  location: string;
  website: string;
  profession: string;
  company: string;
  joinDate?: string;
  coverPhotoUrl?: string;
  profilePhotoUrl?: string;
  coverPhotoKey?: string;
  profilePhotoKey?: string;
}

export interface CreateProfileData {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  bio?: string;
  location?: string;
  website?: string;
  profession?: string;
  company?: string;
}

export class OptimizedProfileService {
  
  /**
   * ✅ RECOMMENDED: Get current user's profile using owner field
   */
  static async getCurrentUserProfile() {
    try {
      const user = await getCurrentUser();
      console.log('Getting profile for user:', user.userId);
      
      // Query by owner field (most reliable)
      const result = await client.models.UserProfile.list({
        filter: { 
          owner: { eq: user.userId }
        },
        limit: 1
      });
      
      const profile = result.data[0];
      if (profile) {
        console.log('✅ Profile found by owner:', profile.id);
        return await this.enhanceProfileWithUrls(profile);
      }
      
      console.log('❌ No profile found for current user');
      return null;
      
    } catch (error) {
      console.error('Error getting current user profile:', error);
      return null;
    }
  }
  
  /**
   * ✅ RECOMMENDED: Get profile by email with normalization
   */
  static async getProfileByEmail(email: string) {
    try {
      const normalizedEmail = email.trim().toLowerCase();
      console.log('Searching profile by email:', normalizedEmail);
      
      const result = await client.models.UserProfile.list({
        filter: { 
          email: { eq: normalizedEmail }
        },
        limit: 1
      });
      
      const profile = result.data[0];
      if (profile) {
        console.log('✅ Profile found by email:', profile.id);
        return await this.enhanceProfileWithUrls(profile);
      }
      
      console.log('❌ No profile found for email:', normalizedEmail);
      return null;
      
    } catch (error) {
      console.error('Error getting profile by email:', error);
      return null;
    }
  }
  
  /**
   * ✅ BEST: Robust profile lookup with email + owner fallback
   */
  static async getProfileRobust(email?: string) {
    try {
      const user = await getCurrentUser();
      const userEmail = email || user.signInDetails?.loginId;
      
      if (!userEmail) {
        console.warn('No email available for profile lookup');
        return await this.getProfileByOwner(user.userId);
      }
      
      console.log('🔍 Robust profile lookup for:', userEmail);
      
      // Try email first (faster with secondary index)
      let profile = await this.getProfileByEmail(userEmail);
      
      // Fallback to owner query if email fails
      if (!profile) {
        console.log('📋 Email query failed, trying owner fallback');
        profile = await this.getProfileByOwner(user.userId);
        
        // If found by owner but email doesn't match, sync it
        if (profile && profile.email !== userEmail.trim().toLowerCase()) {
          console.log('🔄 Email mismatch detected, syncing email');
          await this.syncProfileEmail(profile.id, userEmail);
          profile = { ...profile, email: userEmail.trim().toLowerCase() };
        }
      }
      
      return profile;
      
    } catch (error) {
      console.error('Error in robust profile lookup:', error);
      return null;
    }
  }
  
  /**
   * Get profile by owner (for fallback)
   */
  static async getProfileByOwner(userId: string) {
    try {
      const result = await client.models.UserProfile.list({
        filter: { 
          owner: { eq: userId }
        },
        limit: 1
      });
      
      const profile = result.data[0];
      if (profile) {
        return await this.enhanceProfileWithUrls(profile);
      }
      
      return null;
      
    } catch (error) {
      console.error('Error getting profile by owner:', error);
      return null;
    }
  }
  
  /**
   * Create new profile with proper normalization
   */
  static async createProfile(data: CreateProfileData) {
    try {
      const user = await getCurrentUser();
      
      const profileData = {
        ...data,
        email: data.email.trim().toLowerCase(),
        displayName: `${data.firstName} ${data.lastName}`.trim(),
        joinDate: new Date().toISOString(),
        lastActiveAt: new Date().toISOString(),
        isActive: true,
      };
      
      const result = await client.models.UserProfile.create(profileData);
      console.log('✅ Profile created successfully:', result.data?.id);
      return result;
      
    } catch (error) {
      console.error('❌ Error creating profile:', error);
      throw error;
    }
  }
  
  /**
   * Update profile with email sync
   */
  static async updateProfile(profileId: string, updates: Partial<UserProfileData>) {
    try {
      const updateData: any = {
        id: profileId,
        ...updates,
        lastActiveAt: new Date().toISOString()
      };
      
      if (updates.email) {
        updateData.email = updates.email.trim().toLowerCase();
      }
      
      if (updates.firstName || updates.lastName) {
        const profile = await client.models.UserProfile.get({ id: profileId });
        if (profile.data) {
          const firstName = updates.firstName || profile.data.firstName || '';
          const lastName = updates.lastName || profile.data.lastName || '';
          updateData.displayName = `${firstName} ${lastName}`.trim();
        }
      }
      
      const result = await client.models.UserProfile.update(updateData);
      console.log('✅ Profile updated successfully');
      return result;
      
    } catch (error) {
      console.error('❌ Error updating profile:', error);
      throw error;
    }
  }
  
  /**
   * Sync profile email to match Cognito email
   */
  static async syncProfileEmail(profileId: string, cognitoEmail: string) {
    try {
      await client.models.UserProfile.update({
        id: profileId,
        email: cognitoEmail.trim().toLowerCase(),
        lastActiveAt: new Date().toISOString()
      });
      
      console.log('✅ Profile email synced with Cognito');
      
    } catch (error) {
      console.error('❌ Error syncing profile email:', error);
    }
  }
  
  /**
   * Enhance profile with presigned URLs
   */
  private static async enhanceProfileWithUrls(profile: any) {
    try {
      const enhanced = { ...profile };
      
      if (profile.profilePhotoKey) {
        enhanced.profilePhotoUrl = await getImageUrl(profile.profilePhotoKey);
      }
      
      if (profile.coverPhotoKey) {
        enhanced.coverPhotoUrl = await getImageUrl(profile.coverPhotoKey);
      }
      
      return enhanced;
      
    } catch (error) {
      console.warn('Could not enhance profile with URLs:', error);
      return profile;
    }
  }
  
  /**
   * Search profiles (public method)
   */
  static async searchProfiles(searchTerm: string, limit: number = 10) {
    try {
      const normalizedTerm = searchTerm.trim().toLowerCase();
      
      const result = await client.models.UserProfile.list({
        filter: {
          or: [
            { firstName: { contains: normalizedTerm }},
            { lastName: { contains: normalizedTerm }},
            { email: { contains: normalizedTerm }},
            { displayName: { contains: normalizedTerm }}
          ]
        },
        limit,
        authMode: 'userPool'
      });
      
      return result.data || [];
      
    } catch (error) {
      console.error('Error searching profiles:', error);
      return [];
    }
  }
}

// Keep the old ProfileService for backward compatibility but mark as deprecated
export class ProfileService {
  /**
   * @deprecated Use OptimizedProfileService.getCurrentUserProfile() instead
   */
  static async saveProfile(profileData: UserProfileData) {
    console.warn('⚠️ ProfileService.saveProfile is deprecated. Use OptimizedProfileService.createProfile instead');
    // Implementation here for backward compatibility...
  }
  
  /**
   * @deprecated Use OptimizedProfileService.getCurrentUserProfile() instead
   */
  static async getUserProfile() {
    console.warn('⚠️ ProfileService.getUserProfile is deprecated. Use OptimizedProfileService.getCurrentUserProfile instead');
    return OptimizedProfileService.getCurrentUserProfile();
  }
}

export default OptimizedProfileService;
