import { getCurrentUser, fetchAuthSession } from 'aws-amplify/auth';

export const matchCognitoConsoleIds = async () => {
  try {
    console.log('🔍 === MATCHING COGNITO CONSOLE IDs ===');
    
    const currentUser = await getCurrentUser();
    const session = await fetchAuthSession();
    
    console.log('From your app:');
    console.log('  - currentUser.userId:', currentUser.userId);
    console.log('  - session.userSub:', session.userSub);
    console.log('  - session.identityId:', session.identityId);
    console.log('');
    
    console.log('From Cognito Console screenshot:');
    console.log('  - User 1: 64d8d4f8-c0c1-70ac-cfff-bbc2e91e71da');
    console.log('  - User 2: 94981498-b081-70df-6c95-152da21d5465 👈 This might be YOU');
    console.log('  - User 3: d4e8c4e8-e051-70d2-628e-03827909f285');
    console.log('');
    
    // Check if your userSub matches any of the console IDs
    const consoleIds = [
      '64d8d4f8-c0c1-70ac-cfff-bbc2e91e71da',
      '94981498-b081-70df-6c95-152da21d5465',
      'd4e8c4e8-e051-70d2-628e-03827909f285'
    ];
    
    console.log('Matching check:');
    consoleIds.forEach((id, index) => {
      const matches = session.userSub === id;
      console.log(`  - Console User ${index + 1} matches your userSub: ${matches ? '✅' : '❌'}`);
      
      if (currentUser.userId.includes(id)) {
        console.log(`  - Console User ${index + 1} appears in your userId: ✅`);
      }
    });
    
    console.log('');
    console.log('💡 These console IDs are:');
    console.log('   - Cognito User Pool "sub" identifiers');
    console.log('   - NOT the email/username users type to login');
    console.log('   - Permanent unique IDs for each user account');
    console.log('   - Used internally by AWS for identification');
    
  } catch (error) {
    console.error('Error matching IDs:', error);
  }
};

// Make available globally
(window as any).matchCognitoConsoleIds = matchCognitoConsoleIds;
