import React, { useState } from 'react';
import { Card, CardBody, CardHeader, Button, Alert } from 'react-bootstrap';
import CognitoUserProfileService from '@/services/CognitoUserProfileService';

const CognitoIdTestPage: React.FC = () => {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const testGetCognitoIds = async () => {
    setLoading(true);
    try {
      addLog('Getting current user Cognito IDs...');
      const ids = await CognitoUserProfileService.getCurrentUserCognitoIds();
      setResult({ type: 'cognitoIds', data: ids });
      addLog('✅ Successfully retrieved Cognito IDs');
    } catch (error: any) {
      addLog(`❌ Error: ${error.message}`);
      setResult({ type: 'error', data: error.message });
    } finally {
      setLoading(false);
    }
  };

  const testQueryByCognitoSub = async () => {
    setLoading(true);
    try {
      addLog('Getting current user Cognito IDs first...');
      const ids = await CognitoUserProfileService.getCurrentUserCognitoIds();
      
      addLog(`Querying UserProfile by cognitoUserSub: ${ids.cognitoUserSub}`);
      const profile = await CognitoUserProfileService.getUserProfileByCognitoSub(ids.cognitoUserSub!);
      
      setResult({ type: 'profileBySub', data: profile });
      if (profile) {
        addLog('✅ Found profile by cognitoUserSub');
      } else {
        addLog('⚠️ No profile found by cognitoUserSub');
      }
    } catch (error: any) {
      addLog(`❌ Error: ${error.message}`);
      setResult({ type: 'error', data: error.message });
    } finally {
      setLoading(false);
    }
  };

  const testQueryByUserId = async () => {
    setLoading(true);
    try {
      addLog('Getting current user Cognito IDs first...');
      const ids = await CognitoUserProfileService.getCurrentUserCognitoIds();
      
      addLog(`Querying UserProfile by cognitoUserId: ${ids.cognitoUserId}`);
      const profile = await CognitoUserProfileService.getUserProfileByCognitoUserId(ids.cognitoUserId);
      
      setResult({ type: 'profileByUserId', data: profile });
      if (profile) {
        addLog('✅ Found profile by cognitoUserId');
      } else {
        addLog('⚠️ No profile found by cognitoUserId');
      }
    } catch (error: any) {
      addLog(`❌ Error: ${error.message}`);
      setResult({ type: 'error', data: error.message });
    } finally {
      setLoading(false);
    }
  };

  const testCreateProfileWithCognitoIds = async () => {
    setLoading(true);
    try {
      addLog('Creating UserProfile with Cognito IDs...');
      const profileData = {
        firstName: 'Test',
        lastName: 'User',
        bio: 'Created with Cognito IDs for testing',
      };
      
      const result = await CognitoUserProfileService.createOrUpdateUserProfileWithCognitoIds(profileData);
      setResult({ type: 'createProfile', data: result });
      addLog('✅ Successfully created profile with Cognito IDs');
    } catch (error: any) {
      addLog(`❌ Error: ${error.message}`);
      setResult({ type: 'error', data: error.message });
    } finally {
      setLoading(false);
    }
  };

  const testGetCurrentProfile = async () => {
    setLoading(true);
    try {
      addLog('Getting current user profile (smart fallback)...');
      const profile = await CognitoUserProfileService.getCurrentUserProfile();
      setResult({ type: 'currentProfile', data: profile });
      if (profile) {
        addLog('✅ Found current user profile');
      } else {
        addLog('⚠️ No profile found for current user');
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
              <h4 className="mb-0">🆔 Cognito ID Query Test</h4>
              <small className="text-muted">Test querying UserProfile by Cognito IDs instead of email</small>
            </CardHeader>
            <CardBody>
              <div className="row">
                <div className="col-md-6">
                  <h6>Test Actions:</h6>
                  <div className="d-flex flex-column gap-2">
                    <Button 
                      variant="primary" 
                      onClick={testGetCognitoIds}
                      disabled={loading}
                    >
                      1. Get Current User Cognito IDs
                    </Button>
                    
                    <Button 
                      variant="info" 
                      onClick={testQueryByCognitoSub}
                      disabled={loading}
                    >
                      2. Query by Cognito User Sub
                    </Button>
                    
                    <Button 
                      variant="info" 
                      onClick={testQueryByUserId}
                      disabled={loading}
                    >
                      3. Query by Cognito User ID
                    </Button>
                    
                    <Button 
                      variant="success" 
                      onClick={testCreateProfileWithCognitoIds}
                      disabled={loading}
                    >
                      4. Create Profile with Cognito IDs
                    </Button>
                    
                    <Button 
                      variant="warning" 
                      onClick={testGetCurrentProfile}
                      disabled={loading}
                    >
                      5. Get Current Profile (Smart Fallback)
                    </Button>
                    
                    <Button 
                      variant="outline-secondary" 
                      onClick={clearLogs}
                      disabled={loading}
                    >
                      Clear Logs
                    </Button>
                  </div>
                </div>

                <div className="col-md-6">
                  {/* Results */}
                  {result && (
                    <Card className="mb-3">
                      <CardHeader>
                        <h6 className="mb-0">📊 Result: {result.type}</h6>
                      </CardHeader>
                      <CardBody>
                        <pre style={{ fontSize: '12px', maxHeight: '300px', overflowY: 'auto' }}>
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
                          maxHeight: '200px', 
                          overflowY: 'auto',
                          backgroundColor: '#f8f9fa',
                          padding: '10px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          fontFamily: 'monospace'
                        }}
                      >
                        {logs.length === 0 ? (
                          <div className="text-muted">No activity yet...</div>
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

      {/* Information Panel */}
      <div className="row mt-4">
        <div className="col-12">
          <Alert variant="info">
            <h6>💡 About Cognito ID Querying:</h6>
            <ul className="mb-0">
              <li><strong>cognitoUserSub</strong>: The UUID from Cognito console (best for queries)</li>
              <li><strong>cognitoUserId</strong>: Full federated ID (what Amplify uses as owner)</li>
              <li><strong>cognitoIdentityId</strong>: Identity Pool identifier</li>
              <li><strong>Performance</strong>: UUID queries are faster than email queries</li>
              <li><strong>Reliability</strong>: Cognito IDs never change, emails can</li>
            </ul>
          </Alert>
        </div>
      </div>
    </div>
  );
};

export default CognitoIdTestPage;
