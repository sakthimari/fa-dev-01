import { getCurrentUser } from 'aws-amplify/auth';
import { fetchAuthSession } from 'aws-amplify/auth';

export const debugOwnerIdCreation = async () => {
  try {
    console.log('=== OWNER ID DEBUG ===');
    
    // Get current user
    const currentUser = await getCurrentUser();
    console.log('1. getCurrentUser().userId (used as owner):', currentUser.userId);
    
    // Get auth session
    const session = await fetchAuthSession();
    console.log('2. session.userSub:', session.userSub);
    console.log('3. session.identityId:', session.identityId);
    
    // Check format
    const userId = currentUser.userId;
    const hasDoubleColon = userId.includes('::');
    console.log('4. Contains "::" (federated format):', hasDoubleColon);
    
    if (hasDoubleColon) {
      const parts = userId.split('::');
      console.log('5. Split parts:', parts);
      console.log('   - Part 1:', parts[0]);
      console.log('   - Part 2:', parts[1]);
    }
    
    // Show what Amplify will use as owner
    console.log('6. When you create a record with allow.owner():');
    console.log('   - Amplify automatically sets owner =', userId);
    console.log('   - This is what you see in DynamoDB as the owner field');
    
    return userId;
  } catch (error) {
    console.error('Error debugging owner ID:', error);
  }
};

// Make available globally
(window as any).debugOwnerIdCreation = debugOwnerIdCreation;
