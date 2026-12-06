import { getCurrentUser, fetchAuthSession } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '@/amplify/data/resource';

const client = generateClient<Schema>();

export class CognitoUserProfileService {
  
  /**
   * Get current user's Cognito identifiers
   */
  static async getCurrentUserCognitoIds() {
    try {
      const currentUser = await getCurrentUser();
      const session = await fetchAuthSession();
      
      return {
        cognitoUserSub: session.userSub, // UUID from Cognito console
        cognitoIdentityId: session.identityId, // Identity Pool ID
        cognitoUserId: currentUser.userId, // Full federated ID (owner field)
        email: currentUser.signInDetails?.loginId || '',
      };
    } catch (error) {
      console.error('Error getting Cognito IDs:', error);
      throw error;
    }
  }
  
  /**
   * Create or update UserProfile with Cognito ID fields populated
   */
  static async createOrUpdateUserProfileWithCognitoIds(profileData: any) {
    try {
      const cognitoIds = await this.getCurrentUserCognitoIds();
      
      const profileWithCognitoIds = {
        ...profileData,
        email: cognitoIds.email,
        cognitoUserSub: cognitoIds.cognitoUserSub,
        cognitoIdentityId: cognitoIds.cognitoIdentityId,
        cognitoUserId: cognitoIds.cognitoUserId,
      };
      
      console.log('Creating UserProfile with Cognito IDs:', profileWithCognitoIds);
      
      // Try to create new profile
      const result = await client.models.UserProfile.create(profileWithCognitoIds);
      return result;
      
    } catch (error) {
      console.error('Error creating UserProfile with Cognito IDs:', error);
      throw error;
    }
  }
  
  /**
   * Query UserProfile by Cognito User Pool Sub (most efficient)
   */
  static async getUserProfileByCognitoSub(cognitoUserSub: string) {
    try {
      console.log('Querying UserProfile by cognitoUserSub:', cognitoUserSub);
      
      const response = await client.models.UserProfile.list({
        filter: { 
          cognitoUserSub: { eq: cognitoUserSub }
        },
        limit: 1
      });
      
      console.log('UserProfile query by cognitoUserSub result:', response);
      return response.data?.[0] || null;
      
    } catch (error) {
      console.error('Error querying by cognitoUserSub:', error);
      throw error;
    }
  }
  
  /**
   * Query UserProfile by Identity Pool Identity ID
   */
  static async getUserProfileByIdentityId(cognitoIdentityId: string) {
    try {
      console.log('Querying UserProfile by cognitoIdentityId:', cognitoIdentityId);
      
      const response = await client.models.UserProfile.list({
        filter: { 
          cognitoIdentityId: { eq: cognitoIdentityId }
        },
        limit: 1
      });
      
      console.log('UserProfile query by cognitoIdentityId result:', response);
      return response.data?.[0] || null;
      
    } catch (error) {
      console.error('Error querying by cognitoIdentityId:', error);
      throw error;
    }
  }
  
  /**
   * Query UserProfile by full Cognito User ID (owner field)
   */
  static async getUserProfileByCognitoUserId(cognitoUserId: string) {
    try {
      console.log('Querying UserProfile by cognitoUserId:', cognitoUserId);
      
      const response = await client.models.UserProfile.list({
        filter: { 
          cognitoUserId: { eq: cognitoUserId }
        },
        limit: 1
      });
      
      console.log('UserProfile query by cognitoUserId result:', response);
      return response.data?.[0] || null;
      
    } catch (error) {
      console.error('Error querying by cognitoUserId:', error);
      throw error;
    }
  }
  
  /**
   * Get current user's profile using the most efficient method
   */
  static async getCurrentUserProfile() {
    try {
      const cognitoIds = await this.getCurrentUserCognitoIds();
      
      // Try by cognitoUserSub first (most efficient, indexed)
      let profile = await this.getUserProfileByCognitoSub(cognitoIds.cognitoUserSub!);
      
      if (!profile) {
        // Fallback to cognitoUserId (owner field)
        profile = await this.getUserProfileByCognitoUserId(cognitoIds.cognitoUserId);
      }
      
      if (!profile) {
        // Fallback to email (existing method)
        const response = await client.models.UserProfile.list({
          filter: { 
            email: { eq: cognitoIds.email }
          },
          limit: 1
        });
        profile = response.data?.[0] || null;
      }
      
      return profile;
      
    } catch (error) {
      console.error('Error getting current user profile:', error);
      throw error;
    }
  }
  
  /**
   * Enhanced invitation service that uses Cognito IDs instead of email
   */
  static async getInviterProfileByCognitoId(inviterId: string) {
    try {
      console.log('Getting inviter profile by Cognito ID:', inviterId);
      
      // First try by cognitoUserId (this is what's usually passed as inviterId)
      let profile = await this.getUserProfileByCognitoUserId(inviterId);
      
      if (!profile) {
        // Try by cognitoUserSub (if inviterId is the User Pool Sub)
        profile = await this.getUserProfileByCognitoSub(inviterId);
      }
      
      if (!profile) {
        // Try by owner field (existing method)
        const response = await client.models.UserProfile.list({
          filter: { 
            owner: { eq: inviterId }
          },
          limit: 1
        });
        profile = response.data?.[0] || null;
      }
      
      console.log('Inviter profile found:', profile);
      return profile;
      
    } catch (error) {
      console.error('Error getting inviter profile by Cognito ID:', error);
      throw error;
    }
  }
}

export default CognitoUserProfileService;
