import { getCurrentUser, fetchAuthSession } from 'aws-amplify/auth';

export const explainCognitoIds = async () => {
  try {
    console.log('🔍 === COGNITO ID BREAKDOWN ===');
    
    const currentUser = await getCurrentUser();
    const session = await fetchAuthSession();
    
    // 1. USERNAME (what user types to login)
    console.log('1️⃣ USERNAME (login credential):');
    console.log('   - currentUser.username:', currentUser.username);
    console.log('   - signInDetails.loginId:', currentUser.signInDetails?.loginId);
    console.log('   - This is what the user types to login (usually email)');
    console.log('');
    
    // 2. USER POOL ID (unique user identifier in User Pool)
    console.log('2️⃣ USER POOL ID (unique user identifier):');
    console.log('   - session.userSub:', session.userSub);
    console.log('   - This is the permanent unique ID for this user in Cognito User Pool');
    console.log('   - Never changes, even if user changes email/username');
    console.log('');
    
    // 3. IDENTITY ID (from Identity Pool)
    console.log('3️⃣ IDENTITY ID (from Identity Pool):');
    console.log('   - session.identityId:', session.identityId);
    console.log('   - This is the federated identity from Cognito Identity Pool');
    console.log('   - Used for AWS service access (S3, DynamoDB, etc.)');
    console.log('');
    
    // 4. OWNER ID (what Amplify uses)
    console.log('4️⃣ OWNER ID (what Amplify uses for authorization):');
    console.log('   - currentUser.userId:', currentUser.userId);
    
    const userId = currentUser.userId;
    const hasDoubleColon = userId.includes('::');
    
    if (hasDoubleColon) {
      const parts = userId.split('::');
      console.log('   - Format: FEDERATED (contains "::")');
      console.log('   - Full ID:', userId);
      console.log('   - Part 1 (Identity Pool region:id):', parts[0]);
      console.log('   - Part 2 (User Pool ID or similar):', parts[1]);
      console.log('   - This is what goes in DynamoDB "owner" field');
    } else {
      console.log('   - Format: STANDARD User Pool ID');
      console.log('   - Same as session.userSub:', userId === session.userSub);
    }
    console.log('');
    
    // 5. IDENTITY POOL ID (the pool configuration, not user-specific)
    console.log('5️⃣ IDENTITY POOL ID (AWS configuration):');
    console.log('   - This is NOT visible in your user data');
    console.log('   - It\'s in your AWS console/Amplify config');
    console.log('   - Format like: us-east-1:12345678-1234-1234-1234-123456789012');
    console.log('   - Same for ALL users in your app');
    console.log('   - NOT the same as username or any user-specific ID');
    console.log('');
    
    // Summary
    console.log('📋 === SUMMARY ===');
    console.log('❌ Identity Pool ID ≠ Username');
    console.log('❌ Identity Pool ID ≠ User-specific');
    console.log('✅ Identity Pool ID = AWS service configuration');
    console.log('✅ Username = What user types to login');
    console.log('✅ Owner ID = What Amplify uses for record ownership');
    
  } catch (error) {
    console.error('Error explaining Cognito IDs:', error);
  }
};

// Make available globally
(window as any).explainCognitoIds = explainCognitoIds;
