import React, { useState } from 'react';
import { Button, Card, Alert } from 'react-bootstrap';
import { ProfileService } from '@/services/ProfileService';

const TestCognitoProfileCreation: React.FC = () => {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const testCreateProfile = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      console.log('Testing profile creation with Cognito IDs...');
      
      // First delete existing profile to test fresh creation
      await ProfileService.deleteProfile();
      console.log('Deleted existing profile');

      // Create a test profile
      const testProfileData = {
        firstName: 'Test',
        lastName: 'User',
        email: 'test@example.com',
        phone: '123-456-7890',
        birthday: '1990-01-01',
        gender: 'Other',
        bio: 'Test profile for Cognito ID verification',
        location: 'Test City',
        website: 'https://test.com',
        profession: 'Tester',
        company: 'Test Inc'
      };

      console.log('Creating profile with data:', testProfileData);
      const createdProfile = await ProfileService.saveProfile(testProfileData);
      console.log('Profile creation result:', createdProfile);

      // Fetch the created profile to verify Cognito IDs
      const fetchedProfile = await ProfileService.getProfile();
      console.log('Fetched profile to verify:', fetchedProfile);

      setResult({
        creation: createdProfile,
        fetched: fetchedProfile,
        cognitoIds: {
          cognitoUserSub: fetchedProfile?.cognitoUserSub || 'NOT SET',
          cognitoIdentityId: fetchedProfile?.cognitoIdentityId || 'NOT SET', 
          cognitoUserId: fetchedProfile?.cognitoUserId || 'NOT SET'
        }
      });

    } catch (err: any) {
      console.error('Error testing profile creation:', err);
      setError(err.message || 'Unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  const testGetCognitoIds = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      console.log('Testing Cognito ID retrieval...');
      const cognitoIds = await ProfileService.getCognitoIds();
      console.log('Retrieved Cognito IDs:', cognitoIds);
      
      setResult({
        cognitoIds: cognitoIds,
        message: 'Successfully retrieved Cognito IDs'
      });

    } catch (err: any) {
      console.error('Error getting Cognito IDs:', err);
      setError(err.message || 'Unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-4">
      <Card>
        <Card.Header>
          <h4>Test Cognito Profile Creation</h4>
          <p className="mb-0 text-muted">Test that new profiles are created with Cognito ID fields populated</p>
        </Card.Header>
        <Card.Body>
          <div className="d-flex gap-2 mb-3">
            <Button 
              variant="primary" 
              onClick={testGetCognitoIds}
              disabled={loading}
            >
              {loading ? 'Testing...' : 'Test Get Cognito IDs'}
            </Button>
            <Button 
              variant="success" 
              onClick={testCreateProfile}
              disabled={loading}
            >
              {loading ? 'Creating...' : 'Test Create Profile with Cognito IDs'}
            </Button>
          </div>

          {error && (
            <Alert variant="danger">
              <strong>Error:</strong> {error}
            </Alert>
          )}

          {result && (
            <Alert variant="success">
              <h6>Test Results:</h6>
              <pre style={{ fontSize: '12px', maxHeight: '400px', overflow: 'auto' }}>
                {JSON.stringify(result, null, 2)}
              </pre>
              
              {result.cognitoIds && (
                <div className="mt-3">
                  <h6>Cognito ID Status:</h6>
                  <ul>
                    <li><strong>cognitoUserSub:</strong> {result.cognitoIds.cognitoUserSub === 'NOT SET' ? '❌ Not Set' : '✅ ' + result.cognitoIds.cognitoUserSub}</li>
                    <li><strong>cognitoIdentityId:</strong> {result.cognitoIds.cognitoIdentityId === 'NOT SET' ? '❌ Not Set' : '✅ ' + result.cognitoIds.cognitoIdentityId}</li>
                    <li><strong>cognitoUserId:</strong> {result.cognitoIds.cognitoUserId === 'NOT SET' ? '❌ Not Set' : '✅ ' + result.cognitoIds.cognitoUserId}</li>
                  </ul>
                </div>
              )}
            </Alert>
          )}
        </Card.Body>
      </Card>
    </div>
  );
};

export default TestCognitoProfileCreation;
