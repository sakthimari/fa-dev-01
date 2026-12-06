import { ProfilePhotoService } from '@/services/ProfilePhotoService';

/**
 * Test utility to verify avatar generation
 */
export class AvatarTestUtils {
  /**
   * Test avatar generation for different users
   */
  static testAvatarGeneration() {
    console.group('🧪 Avatar Generation Test');
    
    const testUsers = [
      { id: 'user1', name: 'John Doe' },
      { id: 'user2', name: 'Jane Smith' },
      { id: 'user3', name: 'Michael Johnson' },
      { id: 'user4', name: 'Sarah Wilson' },
      { id: 'user5', name: 'A' }, // Single letter name
      { id: 'user6', name: 'AB CD EF' }, // Multiple words
    ];

    testUsers.forEach(user => {
      const avatar = ProfilePhotoService.getProfilePhotoWithFallback(
        user.id,
        user.name,
        null
      );
      console.log(`${user.name} (${user.id}):`, avatar);
    });

    console.groupEnd();
  }

  /**
   * Test avatar consistency (same user should get same avatar)
   */
  static testAvatarConsistency() {
    console.group('🔄 Avatar Consistency Test');
    
    const userId = 'test-user-123';
    const userName = 'Test User';
    
    const avatar1 = ProfilePhotoService.getProfilePhotoWithFallback(userId, userName, null);
    const avatar2 = ProfilePhotoService.getProfilePhotoWithFallback(userId, userName, null);
    const avatar3 = ProfilePhotoService.getProfilePhotoWithFallback(userId, userName, null);
    
    console.log('Avatar 1:', avatar1);
    console.log('Avatar 2:', avatar2);
    console.log('Avatar 3:', avatar3);
    console.log('All same?', avatar1 === avatar2 && avatar2 === avatar3);
    
    console.groupEnd();
  }

  /**
   * Test avatar with existing photo URL
   */
  static testAvatarWithExistingPhoto() {
    console.group('📸 Avatar with Existing Photo Test');
    
    const userId = 'test-user-456';
    const userName = 'Photo User';
    const existingUrl = 'https://example.com/photo.jpg';
    
    const avatar = ProfilePhotoService.getProfilePhotoWithFallback(userId, userName, existingUrl);
    console.log('Should return existing URL:', avatar);
    console.log('Matches existing URL?', avatar === existingUrl);
    
    console.groupEnd();
  }

  /**
   * Run all avatar tests
   */
  static runAllTests() {
    console.group('🚀 Avatar System Tests');
    this.testAvatarGeneration();
    this.testAvatarConsistency();
    this.testAvatarWithExistingPhoto();
    console.groupEnd();
  }
}

// Auto-run tests in development
if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
  // Run tests after a short delay to ensure everything is loaded
  setTimeout(() => {
    AvatarTestUtils.runAllTests();
  }, 2000);
}

export default AvatarTestUtils;
