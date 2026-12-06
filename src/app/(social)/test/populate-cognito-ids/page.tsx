import React, { useState } from 'react';
import { Card, CardBody, CardHeader, Button, Alert, Spinner } from 'react-bootstrap';
import EnhancedProfileService from '@/services/EnhancedProfileService';

const PopulateCognitoIdsPage: React.FC = () => {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
    console.log(message);
  };

  const testGetCognitoIds = async () => {
    setLoading(true);
    setResult(null);
    try {
      addLog('🆔 Getting current user Cognito IDs...');
      const ids = await EnhancedProfileService.getCurrentUserCognitoIds();
      
      addLog('✅ Retrieved Cognito IDs successfully');
      setResult({ type: 'cognitoIds', data: ids });
      
    } catch (error: any) {
      addLog(`❌ Error: ${error.message}`);
      setResult({ type: 'error', data: error.message });
    } finally {
      setLoading(false);
    }
  };

  const backfillCognitoIds = async () => {
    setLoading(true);
    setResult(null);
    try {
      addLog('🔄 Backfilling Cognito IDs for current user...');
      const result = await EnhancedProfileService.backfillCognitoIdsForCurrentUser();
      
      if (result) {
        addLog('✅ Successfully backfilled Cognito IDs');
        setResult({ type: 'backfill', data: result });
      } else {
        addLog('⚠️ No existing profile found to backfill');
        setResult({ type: 'warning', data: 'No existing profile found' });
      }
      
    } catch (error: any) {
      addLog(`❌ Error: ${error.message}`);
      setResult({ type: 'error', data: error.message });
    } finally {
      setLoading(false);
    }
  };

  const createNewProfileWithCognitoIds = async () => {
    setLoading(true);
    setResult(null);
    try {
      addLog('📝 Creating new UserProfile with Cognito IDs...');
      
      const profileData = {
        firstName: 'Test',
        lastName: 'User',
        bio: 'Profile created with Cognito IDs populated',
        phone: '+1234567890'
      };
      
      const result = await EnhancedProfileService.createUserProfileWithCognitoIds(profileData);
      
      addLog('✅ Successfully created profile with Cognito IDs');
      setResult({ type: 'create', data: result });
      
    } catch (error: any) {
      addLog(`❌ Error: ${error.message}`);
      setResult({ type: 'error', data: error.message });
    } finally {
      setLoading(false);
    }
  };

  const getCurrentProfile = async () => {
    setLoading(true);
    setResult(null);
    try {
      addLog('🔍 Getting current user profile with auto-backfill...');
      const profile = await EnhancedProfileService.getCurrentUserProfileWithCognitoIds();
      
      if (profile) {
        addLog('✅ Found user profile');
        
        // Check if Cognito IDs are populated
        const hasCognitoIds = !!(profile.cognitoUserSub || profile.cognitoIdentityId || profile.cognitoUserId);
        if (hasCognitoIds) {
          addLog('✅ Profile has Cognito IDs populated');
        } else {
          addLog('⚠️ Profile missing Cognito IDs');
        }
        
        setResult({ type: 'profile', data: profile });
      } else {
        addLog('❌ No profile found for current user');
        setResult({ type: 'warning', data: 'No profile found' });
      }
      
    } catch (error: any) {
      addLog(`❌ Error: ${error.message}`);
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
              <h4 className="mb-0">🔧 Populate Cognito IDs in UserProfile</h4>
              <small className="text-muted">Fix missing cognitoUserSub, cognitoIdentityId, cognitoUserId fields</small>
            </CardHeader>
            <CardBody>
              <Alert variant="info" className="mb-4">
                <h6>🚨 Issue: New Cognito ID fields are empty in database</h6>
                <p className="mb-2">
                  Your schema was deployed with new fields (<code>cognitoUserSub</code>, <code>cognitoIdentityId</code>, <code>cognitoUserId</code>), 
                  but existing UserProfile records don't have these values populated.
                </p>
                <p className="mb-0">
                  <strong>Solution:</strong> Use the buttons below to populate these fields automatically.
                </p>
              </Alert>

              <div className="row">
                <div className="col-md-6">
                  <h6>Actions:</h6>
                  <div className="d-flex flex-column gap-3">
                    <Button 
                      variant="info" 
                      onClick={testGetCognitoIds}
                      disabled={loading}
                    >
                      {loading ? <Spinner as="span" animation="border" size="sm" className="me-2" /> : '🆔 '}
                      1. Show My Cognito IDs
                    </Button>
                    
                    <Button 
                      variant="primary" 
                      onClick={getCurrentProfile}
                      disabled={loading}
                    >
                      {loading ? <Spinner as="span" animation="border" size="sm" className="me-2" /> : '🔍 '}
                      2. Get Current Profile (Check if populated)
                    </Button>
                    
                    <Button 
                      variant="warning" 
                      onClick={backfillCognitoIds}
                      disabled={loading}
                    >
                      {loading ? <Spinner as="span" animation="border" size="sm" className="me-2" /> : '🔄 '}
                      3. Backfill Existing Profile
                    </Button>
                    
                    <Button 
                      variant="success" 
                      onClick={createNewProfileWithCognitoIds}
                      disabled={loading}
                    >
                      {loading ? <Spinner as="span" animation="border" size="sm" className="me-2" /> : '📝 '}
                      4. Create New Profile (with IDs)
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
                </div>

                <div className="col-md-6">
                  {/* Results */}
                  {result && (
                    <Card className="mb-3">
                      <CardHeader>
                        <h6 className="mb-0">
                          📊 Result: {result.type}
                          {result.type === 'cognitoIds' && ' 🆔'}
                          {result.type === 'profile' && ' 👤'}
                          {result.type === 'backfill' && ' 🔄'}
                          {result.type === 'create' && ' ✨'}
                          {result.type === 'error' && ' ❌'}
                        </h6>
                      </CardHeader>
                      <CardBody>
                        <pre style={{ 
                          fontSize: '11px', 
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
                      <h6 className="mb-0">📝 Activity Logs</h6>
                    </CardHeader>
                    <CardBody>
                      <div 
                        style={{ 
                          maxHeight: '300px', 
                          overflowY: 'auto',
                          backgroundColor: '#f8f9fa',
                          padding: '10px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          fontFamily: 'monospace'
                        }}
                      >
                        {logs.length === 0 ? (
                          <div className="text-muted">No activity yet. Click a button above to start.</div>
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

      {/* Instructions */}
      <div className="row mt-4">
        <div className="col-12">
          <Alert variant="light">
            <h6>📋 Step-by-Step Instructions:</h6>
            <ol className="mb-0">
              <li><strong>Step 1:</strong> Click "Show My Cognito IDs" to see what values will be populated</li>
              <li><strong>Step 2:</strong> Click "Get Current Profile" to check if your profile already exists</li>
              <li><strong>Step 3:</strong> If profile exists but missing Cognito IDs, click "Backfill Existing Profile"</li>
              <li><strong>Step 4:</strong> If no profile exists, click "Create New Profile"</li>
              <li><strong>Verification:</strong> After updating, the database should show populated cognitoUserSub, cognitoIdentityId, and cognitoUserId fields</li>
            </ol>
          </Alert>
        </div>
      </div>
    </div>
  );
};

export default PopulateCognitoIdsPage;
