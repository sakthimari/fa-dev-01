import React, { useState } from 'react';
import { Button, Card, Alert } from 'react-bootstrap';
import { ProfileService } from '@/services/ProfileService';

const QuickProfileTest: React.FC = () => {
  const [result, setResult] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const testBasicProfile = async () => {
    setLoading(true);
    setResult('Testing...');

    try {
      // Try creating a profile with minimal data first
      const minimalData = {
        firstName: 'Test',
        lastName: 'User', 
        email: 'test@example.com',
        phone: '',
        birthday: '',
        gender: '',
        bio: '',
        location: '',
        website: '',
        profession: '',
        company: ''
      };

      console.log('Creating minimal profile...');
      const result = await ProfileService.saveProfile(minimalData);
      console.log('Profile save result:', result);
      
      if (result.errors) {
        setResult(`❌ Error: ${result.errors.map(e => e.message).join(', ')}`);
      } else {
        setResult(`✅ Success: Profile saved with ID ${result.data?.id}`);
      }

    } catch (error: any) {
      console.error('Profile save error:', error);
      setResult(`❌ Exception: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const testCognitoIds = async () => {
    setLoading(true);
    setResult('Getting Cognito IDs...');

    try {
      const cognitoIds = await ProfileService.getCognitoIds();
      console.log('Cognito IDs:', cognitoIds);
      setResult(`✅ Cognito IDs retrieved: ${JSON.stringify(cognitoIds, null, 2)}`);
    } catch (error: any) {
      console.error('Cognito ID error:', error);
      setResult(`❌ Cognito ID Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-4">
      <Card>
        <Card.Header>
          <h4>Quick Profile Test</h4>
        </Card.Header>
        <Card.Body>
          <div className="d-flex gap-2 mb-3">
            <Button onClick={testCognitoIds} disabled={loading} variant="info">
              Test Cognito IDs
            </Button>
            <Button onClick={testBasicProfile} disabled={loading} variant="primary">
              Test Profile Save
            </Button>
          </div>

          <Alert variant={result.includes('❌') ? 'danger' : result.includes('✅') ? 'success' : 'info'}>
            <pre style={{ whiteSpace: 'pre-wrap' }}>{result}</pre>
          </Alert>
        </Card.Body>
      </Card>
    </div>
  );
};

export default QuickProfileTest;
