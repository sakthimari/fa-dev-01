import { generateClient } from "aws-amplify/data";
import type { Schema } from "../../amplify/data/resource";
import { getImageUrl } from "@/utils/imageUtils";
import { getCurrentUser, fetchUserAttributes, fetchAuthSession } from 'aws-amplify/auth';

const client = generateClient<Schema>();

/**
 * Retry a request once after a short delay. Amplify occasionally throws a
 * transient "NoSignedUser" error when several GraphQL requests race right
 * after a page load, even though the user is signed in.
 */
async function withRetry<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    console.warn('Request failed, retrying once:', error);
    await new Promise((resolve) => setTimeout(resolve, 500));
    try {
      return await fn();
    } catch (retryError) {
      console.error('Request failed again after retry:', retryError);
      return fallback;
    }
  }
}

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

/**
 * Get both the Cognito username (used as `owner`) and sub (userId).
 * With username_attributes: ["email"], owner = cognito:username = email.
 * fetchUserAttributes is the most reliable way to get the email.
 */
async function getCurrentUserInfo() {
  const user = await getCurrentUser();
  let email = user.signInDetails?.loginId || '';

  try {
    const attrs = await fetchUserAttributes();
    email = attrs.email || email;
  } catch {
    // fallback to signInDetails if fetchUserAttributes fails
  }

  return {
    userId: user.userId,           // Cognito sub UUID
    username: user.username,       // Cognito username (= email with email-based auth)
    email,
  };
}

export class ProfileService {

  static async getCognitoIds() {
    try {
      const user = await getCurrentUser();
      const session = await fetchAuthSession();
      return {
        cognitoUserSub: user.userId || '',
        cognitoIdentityId: session.identityId || '',
        cognitoUserId: user.userId || '',
      };
    } catch {
      return { cognitoUserSub: '', cognitoIdentityId: '', cognitoUserId: '' };
    }
  }

  /**
   * Find the current user's profile record.
   * `owner` field = cognito:username = email address (with email-based Cognito auth)
   */
  private static async findCurrentUserProfile() {
    const { userId, username, email } = await getCurrentUserInfo();

    const { data: allProfiles, errors } = await withRetry(
      () => client.models.UserProfile.list({ limit: 200 }),
      { data: [], errors: undefined }
    );

    if (errors?.length) {
      console.error('List profiles errors:', errors);
    }

    const match = (allProfiles || []).find(p => {
      const owner = p.owner || '';
      // owner = cognito:username claim = email address
      return (
        owner === username ||   // email address (primary match)
        owner === email ||      // fallback
        owner === userId ||     // sub UUID (some configs)
        owner.startsWith(username + '::') ||
        owner.startsWith(userId + '::')
      );
    });

    return { profile: match || null, userId, username, email };
  }

  /** Get the current user's profile enriched with fresh S3 URLs */
  static async getProfile() {
    try {
      const { profile, email } = await this.findCurrentUserProfile();
      if (!profile) {
        // New users don't have a UserProfile record until they save one —
        // fall back to the name they entered at sign-up (stored as Cognito
        // given_name/family_name) instead of showing a generic placeholder.
        let firstName = '';
        let lastName = '';
        try {
          const attrs = await fetchUserAttributes();
          firstName = attrs.given_name || '';
          lastName = attrs.family_name || '';
        } catch {
          // ignore — fall through with empty names
        }
        if (!firstName && !lastName) return null;
        return {
          firstName,
          lastName,
          email,
          phone: '',
          birthday: '',
          gender: 'Male',
          bio: '',
          location: '',
          website: '',
          profession: '',
          company: '',
          coverPhotoUrl: '',
          profilePhotoUrl: '',
          coverPhotoKey: '',
          profilePhotoKey: '',
        };
      }
      return await this._enrichProfile(profile);
    } catch (error) {
      console.error('Error fetching profile:', error);
      throw error;
    }
  }

  /** Create or update the current user's profile */
  static async saveProfile(profileData: UserProfileData) {
    try {
      const { profile: existingProfile, userId, username, email: cognitoEmail } = await this.findCurrentUserProfile();

      // Use the form's email, fallback to Cognito email
      const email = profileData.email?.trim() || cognitoEmail;
      if (!email) {
        throw new Error('Email address is required. Please fill in your email.');
      }

      // DynamoDB rejects empty strings on indexed fields — use null instead
      const displayName = `${profileData.firstName || ''} ${profileData.lastName || ''}`.trim() || null;

      const payload: Record<string, any> = {
        firstName: profileData.firstName?.trim() || null,
        lastName: profileData.lastName?.trim() || null,
        email,                                          // required, never null
        phone: profileData.phone?.trim() || null,
        birthday: profileData.birthday || null,
        gender: profileData.gender || 'Male',
        bio: profileData.bio?.trim() || null,
        location: profileData.location?.trim() || null,
        website: profileData.website?.trim() || null,
        profession: profileData.profession?.trim() || null,
        company: profileData.company?.trim() || null,
        coverPhotoUrl: profileData.coverPhotoUrl || null,
        profilePhotoUrl: profileData.profilePhotoUrl || null,
        coverPhotoKey: profileData.coverPhotoKey || null,
        profilePhotoKey: profileData.profilePhotoKey || null,
        displayName,                                    // indexed — null if empty
        cognitoUserId: userId || null,                  // indexed — null if empty
        cognitoUserSub: userId || null,                 // indexed — null if empty
      };

      if (existingProfile) {
        console.log('Updating profile:', existingProfile.id);
        const response = await (client.models.UserProfile.update as any)({
          id: existingProfile.id,
          ...payload,
        });
        if (response.errors?.length) {
          throw new Error(response.errors[0]?.message || 'Update failed');
        }
        return response.data;
      } else {
        console.log('Creating new profile for:', username || userId);
        const createPayload = {
          ...payload,
          joinDate: profileData.joinDate || new Date().toISOString(),
        };
        // Right after sign-up confirmation, Amplify's session can momentarily
        // not be ready for an authenticated GraphQL call yet — retry once
        // rather than silently losing the brand-new user's profile.
        let response: any;
        try {
          response = await (client.models.UserProfile.create as any)(createPayload);
        } catch (createError) {
          console.warn('Profile create failed, retrying once:', createError);
          await new Promise((resolve) => setTimeout(resolve, 1000));
          response = await (client.models.UserProfile.create as any)(createPayload);
        }
        if (response.errors?.length) {
          throw new Error(response.errors[0]?.message || 'Create failed');
        }
        return response.data;
      }
    } catch (error) {
      console.error('Error saving profile:', error);
      throw error;
    }
  }

  static async deleteProfile() {
    try {
      const { profile } = await this.findCurrentUserProfile();
      if (profile) {
        await client.models.UserProfile.delete({ id: profile.id });
      }
    } catch (error) {
      console.error('Error deleting profile:', error);
      throw error;
    }
  }

  static async getProfileById(profileId: string) {
    try {
      const { data: profile } = await client.models.UserProfile.get({ id: profileId });
      if (!profile) return null;
      return await this._enrichProfile(profile);
    } catch (error) {
      console.error('Error getting profile by ID:', error);
      return null;
    }
  }

  static async getProfileByUserId(userId: string) {
    try {
      const { data: allProfiles } = await client.models.UserProfile.list({ limit: 200 });
      const profile = (allProfiles || []).find(p =>
        (p as any).cognitoUserId === userId ||
        p.owner === userId ||
        p.owner?.startsWith(userId + '::') ||
        p.owner?.endsWith('::' + userId)  // matches "email::sub" Cognito owner format
      );
      return profile ? await this._enrichProfile(profile) : null;
    } catch (error) {
      console.error('Error getting profile by userId:', error);
      return null;
    }
  }

  static async getProfileByCognitoUserId(userId: string) {
    return this.getProfileByUserId(userId);
  }

  private static async _enrichProfile(profile: any) {
    let profilePhotoUrl = profile.profilePhotoUrl || '';
    let coverPhotoUrl = profile.coverPhotoUrl || '';

    if (profile.profilePhotoKey) {
      const url = await getImageUrl(profile.profilePhotoKey);
      if (url) profilePhotoUrl = url;
    }
    if (profile.coverPhotoKey) {
      const url = await getImageUrl(profile.coverPhotoKey);
      if (url) coverPhotoUrl = url;
    }

    return { ...profile, profilePhotoUrl, coverPhotoUrl };
  }
}

export default ProfileService;
