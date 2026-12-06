import React, { useState } from 'react';
import { Card, CardBody, CardHeader, Button, Alert, Spinner } from 'react-bootstrap';
import EnhancedProfileService from '@/services/EnhancedProfileService';

const TestNewProfileCreation: React.FC = () => {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
    console.log(message);
  };

  const simulateDeleteAndRecreate = async () => {
    setLoading(true);
    setResult(null);
    try {
      addLog('🧪 SIMULATION: What happens if you delete DB and recreate profile');
      
      // Step 1: Show current Cognito IDs
      addLog('📋 Step 1: Getting your Cognito IDs...');
      const cognitoIds = await EnhancedProfileService.getCurrentUserCognitoIds();
      
      addLog('✅ Your Cognito IDs that would be used:');
      addLog(`   - cognitoUserSub: ${cognitoIds.cognitoUserSub}`);
      addLog(`   - cognitoIdentityId: ${cognitoIds.cognitoIdentityId}`);
      addLog(`   - cognitoUserId: ${cognitoIds.cognitoUserId}`);
      addLog(`   - email: ${cognitoIds.email}`);
      
      // Step 2: Create a new profile (simulating post-deletion recreation)
      addLog('');
      addLog('📋 Step 2: Creating NEW profile (simulating recreation after deletion)...');
      
      const newProfileData = {
        firstName: 'Fresh',
        lastName: 'User',
        bio: 'This is a newly created profile with Cognito IDs properly populated from the start',
        phone: '+1-555-0123',
        profession: 'Software Developer',
        location: 'Test City'
      };
      
      const newProfile = await EnhancedProfileService.createUserProfileWithCognitoIds(newProfileData);
      
      addLog('✅ NEW profile created successfully!');
      addLog('');
      addLog('🔍 Step 3: Analyzing the new profile structure...');
      
      // Step 3: Analyze what we got
      const profileData = newProfile.data;
      if (profileData) {
        addLog('✅ Profile contains ALL new fields:');
        addLog(`   - ID: ${profileData.id}`);
        addLog(`   - Email: ${profileData.email}`);
        addLog(`   - Cognito User Sub: ${profileData.cognitoUserSub || 'NULL'}`);
        addLog(`   - Cognito Identity ID: ${profileData.cognitoIdentityId || 'NULL'}`);
        addLog(`   - Cognito User ID: ${profileData.cognitoUserId || 'NULL'}`);
        addLog(`   - Display Name: ${profileData.displayName || 'NULL'}`);
        addLog(`   - Last Active: ${profileData.lastActiveAt || 'NULL'}`);
        addLog(`   - Is Active: ${profileData.isActive}`);
        
        // Check if Cognito IDs are properly populated
        const hasAllCognitoIds = !!(
          profileData.cognitoUserSub && 
          profileData.cognitoIdentityId && 
          profileData.cognitoUserId
        );
        
        if (hasAllCognitoIds) {
          addLog('');
          addLog('🎉 SUCCESS: All Cognito ID fields are properly populated!');
          addLog('✅ This profile can be queried efficiently by UUID');
          addLog('✅ No email-based lookup issues');
          addLog('✅ Future-proof for performance');
        } else {
          addLog('');
          addLog('⚠️  WARNING: Some Cognito ID fields are missing');
        }
      }
      
      setResult({ 
        type: 'newProfile', 
        data: {
          cognitoIds,
          newProfile: profileData,
          analysis: {
            hasAllRequiredFields: !!(profileData?.cognitoUserSub && profileData?.cognitoIdentityId && profileData?.cognitoUserId),
            fieldCount: Object.keys(profileData || {}).length,
            cognitoFieldsPopulated: [
              profileData?.cognitoUserSub ? 'cognitoUserSub ✅' : 'cognitoUserSub ❌',
              profileData?.cognitoIdentityId ? 'cognitoIdentityId ✅' : 'cognitoIdentityId ❌',
              profileData?.cognitoUserId ? 'cognitoUserId ✅' : 'cognitoUserId ❌',
            ]
          }
        }
      });
      
    } catch (error: any) {
      addLog(`❌ Error: ${error.message}`);
      setResult({ type: 'error', data: error.message });
    } finally {
      setLoading(false);
    }
  };

  const showWhatWouldBeLost = async () => {
    setLoading(true);
    try {
      addLog('⚠️  ANALYSIS: What you would LOSE if you delete database...');
      
      // Try to get current profile
      const currentProfile = await EnhancedProfileService.getCurrentUserProfileWithCognitoIds();
      
      if (currentProfile) {
        addLog('📊 Current profile data that would be LOST:');
        addLog(`   - Profile ID: ${currentProfile.id}`);
        addLog(`   - Name: ${currentProfile.firstName} ${currentProfile.lastName}`);
        addLog(`   - Email: ${currentProfile.email}`);
        addLog(`   - Bio: ${currentProfile.bio || 'Not set'}`);
        addLog(`   - Phone: ${currentProfile.phone || 'Not set'}`);
        addLog(`   - Join Date: ${currentProfile.joinDate || 'Not set'}`);
        addLog(`   - Profile Photo: ${currentProfile.profilePhotoUrl ? 'Yes' : 'No'}`);
        addLog(`   - Cover Photo: ${currentProfile.coverPhotoUrl ? 'Yes' : 'No'}`);
        
        setResult({ type: 'currentProfile', data: currentProfile });
      } else {
        addLog('ℹ️  No current profile found - nothing would be lost');
        setResult({ type: 'noProfile', data: 'No existing profile' });
      }
      
      addLog('');
      addLog('💡 Additional data that would be lost:');
      addLog('   - All your posts and content');
      addLog('   - All comments you made');
      addLog('   - All friend connections');
      addLog('   - All pending friend invitations');
      addLog('   - Activity history and timestamps');
      
    } catch (error: any) {
      addLog(`❌ Error analyzing current data: ${error.message}`);
      setResult({ type: 'error', data: error.message });
    } finally {
      setLoading(false);
    }
  };

  const clearLogs = () => {
    setLogs([]);
    setResult(null);
  };

  return (
    <div className="container-fluid px-3 py-4">
      <div className="row">
        <div className="col-12">
          <Card>
            <CardHeader>
              <h4 className="mb-0">🧪 Test: Delete DB & Recreate Profile</h4>
              <small className="text-muted">Simulate what happens when you delete database data and recreate profile</small>
            </CardHeader>
            <CardBody>
              <Alert variant="warning" className="mb-4">
                <h6>⚠️  Important: This is a SIMULATION</h6>
                <p className="mb-2">
                  This test will <strong>create a NEW profile</strong> to show you what the result would look like 
                  after deleting and recreating. It won't actually delete your existing data.
                </p>
                <p className="mb-0">
                  <strong>Use this to decide</strong> if you want to proceed with actual deletion.
                </p>
              </Alert>

              <div className="row">
                <div className="col-md-6">
                  <h6>Test Actions:</h6>
                  <div className="d-flex flex-column gap-3">
                    
                    <Button 
                      variant="info" 
                      onClick={showWhatWouldBeLost}
                      disabled={loading}
                    >
                      {loading ? <Spinner as="span" animation="border" size="sm" className="me-2" /> : '📊 '}
                      1. Show What Would Be LOST
                    </Button>
                    
                    <Button 
                      variant="success" 
                      onClick={simulateDeleteAndRecreate}
                      disabled={loading}
                    >
                      {loading ? <Spinner as="span" animation="border" size="sm" className="me-2" /> : '🧪 '}
                      2. Simulate Delete & Recreate
                    </Button>
                    
                    <hr />
                    
                    <Button 
                      variant="outline-secondary" 
                      onClick={clearLogs}
                      disabled={loading}
                    >
                      Clear Results
                    </Button>
                  </div>

                  <Alert variant="light" className="mt-4">
                    <h6>🎯 Expected Results After Deletion + Recreation:</h6>
                    <ul className="mb-0 small">
                      <li>✅ All Cognito ID fields properly populated</li>
                      <li>✅ Fast UUID-based queries work immediately</li>
                      <li>✅ No email mismatch issues</li>
                      <li>✅ Clean, optimized database structure</li>
                      <li>❌ All previous data lost</li>
                    </ul>
                  </Alert>
                </div>

                <div className="col-md-6">
                  {/* Results */}
                  {result && (
                    <Card className="mb-3">
                      <CardHeader>
                        <h6 className="mb-0">
                          📊 Result: {result.type}
                          {result.type === 'newProfile' && ' 🆕'}
                          {result.type === 'currentProfile' && ' 📋'}
                          {result.type === 'noProfile' && ' 📭'}
                          {result.type === 'error' && ' ❌'}
                        </h6>
                      </CardHeader>
                      <CardBody>
                        <pre style={{ 
                          fontSize: '10px', 
                          maxHeight: '400px', 
                          overflowY: 'auto',
                          backgroundColor: '#f8f9fa',
                          padding: '10px',
                          borderRadius: '4px'
                        }}>
                          {JSON.stringify(result.data, null, 2)}
                        </pre>
                      </CardBody>
                    </Card>
                  )}

                  {/* Logs */}
                  <Card>
                    <CardHeader>
                      <h6 className="mb-0">📝 Test Logs</h6>
                    </CardHeader>
                    <CardBody>
                      <div 
                        style={{ 
                          maxHeight: '300px', 
                          overflowY: 'auto',
                          backgroundColor: '#f8f9fa',
                          padding: '10px',
                          borderRadius: '4px',
                          fontSize: '11px',
                          fontFamily: 'monospace'
                        }}
                      >
                        {logs.length === 0 ? (
                          <div className="text-muted">Click a test button to see simulation results...</div>
                        ) : (
                          logs.map((log, index) => (
                            <div key={index} className="mb-1">
                              {log}
                            </div>
                          ))
                        )}
                      </div>
                    </CardBody>
                  </Card>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>

      {/* Decision Helper */}
      <div className="row mt-4">
        <div className="col-12">
          <Alert variant="info">
            <h6>🤔 Should You Delete & Recreate?</h6>
            <div className="row">
              <div className="col-md-6">
                <h6 className="text-success">✅ Pros of Deleting & Recreating:</h6>
                <ul className="small mb-0">
                  <li>Clean database with all Cognito IDs populated</li>
                  <li>No legacy data compatibility issues</li>
                  <li>Optimal performance from day one</li>
                  <li>No need to backfill existing records</li>
                </ul>
              </div>
              <div className="col-md-6">
                <h6 className="text-danger">❌ Cons of Deleting & Recreating:</h6>
                <ul className="small mb-0">
                  <li>Lose all existing posts and content</li>
                  <li>Lose all friend connections</li>
                  <li>Lose all pending invitations</li>
                  <li>Users need to rebuild their network</li>
                </ul>
              </div>
            </div>
          </Alert>
        </div>
      </div>
    </div>
  );
};

export default TestNewProfileCreation;
