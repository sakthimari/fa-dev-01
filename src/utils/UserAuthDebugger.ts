import { getCurrentUser } from 'aws-amplify/auth';
import { fetchAuthSession } from 'aws-amplify/auth';

/**
 * Debug utility to understand the user authentication structure
 */
export class UserAuthDebugger {
  
  /**
   * Get comprehensive user authentication information
   */
  static async debugUserAuth(): Promise<void> {
    try {
      console.log('=== USER AUTHENTICATION DEBUG ===');
      
      // Get current user
      const currentUser = await getCurrentUser();
      console.log('🔍 getCurrentUser() result:', {
        userId: currentUser.userId,
        username: currentUser.username,
        signInDetails: currentUser.signInDetails,
        fullUser: currentUser
      });
      
      // Get auth session
      const session = await fetchAuthSession();
      console.log('🔍 fetchAuthSession() result:', {
        identityId: session.identityId,
        userSub: session.userSub,
        tokens: session.tokens ? {
          accessToken: session.tokens.accessToken ? 'present' : 'missing',
          idToken: session.tokens.idToken ? 'present' : 'missing'
        } : 'missing',
        credentials: session.credentials ? 'present' : 'missing'
      });
      
      // Extract token claims if available
      if (session.tokens?.idToken) {
        const payload = session.tokens.idToken.payload;
        console.log('🔍 ID Token payload:', {
          sub: payload.sub,
          email: payload.email,
          email_verified: payload.email_verified,
          'cognito:username': payload['cognito:username'],
          aud: payload.aud,
          iss: payload.iss
        });
      }
      
      // Analysis
      console.log('=== ANALYSIS ===');
      console.log('📊 User ID formats:');
      console.log('  - currentUser.userId:', currentUser.userId);
      console.log('  - session.identityId:', session.identityId);
      console.log('  - session.userSub:', session.userSub);
      
      const hasColonColon = currentUser.userId.includes('::');
      console.log('  - Contains "::" (federated format):', hasColonColon);
      
      if (hasColonColon) {
        const parts = currentUser.userId.split('::');
        console.log('  - Split parts:', parts);
        console.log('  - Part 1 (Identity Pool region:identity):', parts[0]);
        console.log('  - Part 2 (actual identity):', parts[1]);
      }
      
      // Recommendation
      console.log('=== RECOMMENDATION ===');
      if (hasColonColon) {
        console.log('💡 Your userId contains "::" which suggests:');
        console.log('   - You might be using Identity Pools (federated identities)');
        console.log('   - The format is: regionId:identityId::userPoolId');
        console.log('   - For DynamoDB owner queries, use the full userId as-is');
        console.log('   - For user identification, consider using session.userSub instead');
      } else {
        console.log('✅ Standard Cognito User Pool ID format detected');
      }
      
      console.log('=== END DEBUG ===');
      
    } catch (error) {
      console.error('❌ Error debugging user auth:', error);
    }
  }
  
  /**
   * Compare what getCurrentUser().userId vs session.userSub returns
   */
  static async compareUserIds(): Promise<void> {
    try {
      const currentUser = await getCurrentUser();
      const session = await fetchAuthSession();
      
      console.log('🆔 USER ID COMPARISON:');
      console.log('getCurrentUser().userId:', currentUser.userId);
      console.log('fetchAuthSession().userSub:', session.userSub);
      console.log('fetchAuthSession().identityId:', session.identityId);
      console.log('Are they the same?', currentUser.userId === session.userSub);
      
    } catch (error) {
      console.error('Error comparing user IDs:', error);
    }
  }
}

// Make it available globally for browser console testing
declare global {
  interface Window {
    debugUserAuth: () => Promise<void>;
    compareUserIds: () => Promise<void>;
  }
}

window.debugUserAuth = UserAuthDebugger.debugUserAuth;
window.compareUserIds = UserAuthDebugger.compareUserIds;

export default UserAuthDebugger;
