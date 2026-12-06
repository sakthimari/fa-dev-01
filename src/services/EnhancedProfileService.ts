import { getCurrentUser, fetchAuthSession } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

export class EnhancedProfileService {
  
  /**
   * Get current user's Cognito identifiers
   */
  static async getCurrentUserCognitoIds() {
    try {
      const currentUser = await getCurrentUser();
      const session = await fetchAuthSession();
      
      return {
        cognitoUserSub: session.userSub || '', // UUID from Cognito console
        cognitoIdentityId: session.identityId || '', // Identity Pool ID
        cognitoUserId: currentUser.userId || '', // Full federated ID (owner field)
        email: currentUser.signInDetails?.loginId || '',
        username: currentUser.username || '',
      };
    } catch (error) {
      console.error('Error getting Cognito IDs:', error);
      throw error;
    }
  }
  
  /**
   * Create UserProfile with all Cognito ID fields populated automatically
   */
  static async createUserProfileWithCognitoIds(profileData: {
    firstName?: string;
    lastName?: string;
    bio?: string;
    phone?: string;
    [key: string]: any;
  }) {
    try {
      console.log('🆔 Getting current user Cognito IDs...');
      const cognitoIds = await this.getCurrentUserCognitoIds();
      
      console.log('🆔 Cognito IDs retrieved:', {
        cognitoUserSub: cognitoIds.cognitoUserSub,
        cognitoIdentityId: cognitoIds.cognitoIdentityId,
        cognitoUserId: cognitoIds.cognitoUserId,
        email: cognitoIds.email
      });
      
      const profileWithCognitoIds = {
        ...profileData,
        email: cognitoIds.email, // Ensure email is set
        cognitoUserSub: cognitoIds.cognitoUserSub, // ✅ NEW: User Pool Sub ID
        cognitoIdentityId: cognitoIds.cognitoIdentityId, // ✅ NEW: Identity Pool ID  
        cognitoUserId: cognitoIds.cognitoUserId, // ✅ NEW: Full userId (owner)
        displayName: `${profileData.firstName || ''} ${profileData.lastName || ''}`.trim(),
        lastActiveAt: new Date().toISOString(),
        isActive: true,
      };
      
      console.log('📝 Creating UserProfile with Cognito IDs:', profileWithCognitoIds);
      
      const result = await client.models.UserProfile.create(profileWithCognitoIds);
      console.log('✅ UserProfile created successfully:', result);
      
      return result;
      
    } catch (error) {
      console.error('❌ Error creating UserProfile with Cognito IDs:', error);
      throw error;
    }
  }
  
  /**
   * Update existing UserProfile record to add missing Cognito ID fields
   */
  static async backfillCognitoIdsForCurrentUser() {
    try {
      console.log('🔄 Backfilling Cognito IDs for current user...');
      
      // Get Cognito IDs
      const cognitoIds = await this.getCurrentUserCognitoIds();
      
      // Find existing profile by owner (current method)
      console.log('🔍 Looking for existing UserProfile...');
      const existingProfileResponse = await client.models.UserProfile.list({
        filter: { 
          owner: { eq: cognitoIds.cognitoUserId }
        },
        limit: 1
      });
      
      const existingProfile = existingProfileResponse.data?.[0];
      
      if (!existingProfile) {
        console.log('❌ No existing profile found. Use createUserProfileWithCognitoIds instead.');
        return null;
      }
      
      console.log('✅ Found existing profile:', existingProfile.id);
      
      // Check if Cognito IDs are already populated
      const needsUpdate = !existingProfile.cognitoUserSub || 
                         !existingProfile.cognitoIdentityId || 
                         !existingProfile.cognitoUserId;
      
      if (!needsUpdate) {
        console.log('✅ Profile already has Cognito IDs populated');
        return existingProfile;
      }
      
      console.log('🔄 Updating profile with Cognito IDs...');
      
      // Update with Cognito IDs
      const updateData = {
        id: existingProfile.id,
        cognitoUserSub: cognitoIds.cognitoUserSub,
        cognitoIdentityId: cognitoIds.cognitoIdentityId, 
        cognitoUserId: cognitoIds.cognitoUserId,
        email: cognitoIds.email,
        lastActiveAt: new Date().toISOString(),
      };
      
      const result = await client.models.UserProfile.update(updateData);
      console.log('✅ Profile updated with Cognito IDs:', result);
      
      return result;
      
    } catch (error) {
      console.error('❌ Error backfilling Cognito IDs:', error);
      throw error;
    }
  }
  
  /**
   * Get current user profile, with automatic Cognito ID backfill if needed
   */
  static async getCurrentUserProfileWithCognitoIds() {
    try {
      console.log('🔍 Getting current user profile...');
      
      const cognitoIds = await this.getCurrentUserCognitoIds();
      
      // Try to find by cognitoUserSub first (most efficient)
      let profile = null;
      
      if (cognitoIds.cognitoUserSub) {
        console.log('🔍 Searching by cognitoUserSub:', cognitoIds.cognitoUserSub);
        const response = await client.models.UserProfile.list({
          filter: { 
            cognitoUserSub: { eq: cognitoIds.cognitoUserSub }
          },
          limit: 1
        });
        profile = response.data?.[0];
      }
      
      // Fallback to owner field
      if (!profile) {
        console.log('🔍 Fallback: Searching by owner:', cognitoIds.cognitoUserId);
        const response = await client.models.UserProfile.list({
          filter: { 
            owner: { eq: cognitoIds.cognitoUserId }
          },
          limit: 1
        });
        profile = response.data?.[0];
        
        // If found by owner but missing Cognito IDs, backfill them
        if (profile && !profile.cognitoUserSub) {
          console.log('🔄 Profile found but missing Cognito IDs, backfilling...');
          await this.backfillCognitoIdsForCurrentUser();
          // Re-fetch the updated profile
          const refreshResponse = await client.models.UserProfile.list({
            filter: { 
              owner: { eq: cognitoIds.cognitoUserId }
            },
            limit: 1
          });
          profile = refreshResponse.data?.[0] || profile;
        }
      }
      
      if (!profile) {
        console.log('❌ No profile found for current user');
        return null;
      }
      
      console.log('✅ Found user profile:', profile.id);
      return profile;
      
    } catch (error) {
      console.error('❌ Error getting current user profile:', error);
      throw error;
    }
  }
  
  /**
   * Enhanced method to find any user profile by Cognito ID (for invitations)
   */
  static async findUserProfileByCognitoId(searchId: string) {
    try {
      console.log('🔍 Searching for user profile by Cognito ID:', searchId);
      
      // Try cognitoUserSub first
      let response = await client.models.UserProfile.list({
        filter: { 
          cognitoUserSub: { eq: searchId }
        },
        limit: 1
      });
      
      if (response.data?.[0]) {
        console.log('✅ Found by cognitoUserSub');
        return response.data[0];
      }
      
      // Try cognitoUserId
      response = await client.models.UserProfile.list({
        filter: { 
          cognitoUserId: { eq: searchId }
        },
        limit: 1
      });
      
      if (response.data?.[0]) {
        console.log('✅ Found by cognitoUserId');
        return response.data[0];
      }
      
      // Try owner field (fallback)
      response = await client.models.UserProfile.list({
        filter: { 
          owner: { eq: searchId }
        },
        limit: 1
      });
      
      if (response.data?.[0]) {
        console.log('✅ Found by owner (fallback)');
        return response.data[0];
      }
      
      console.log('❌ No profile found for Cognito ID:', searchId);
      return null;
      
    } catch (error) {
      console.error('❌ Error finding user profile by Cognito ID:', error);
      throw error;
    }
  }
}

export default EnhancedProfileService;
