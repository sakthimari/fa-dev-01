import { getAllUserConnections } from '@/helpers/data'
import clsx from 'clsx'

import { Button, Card, CardBody, CardHeader, CardTitle } from 'react-bootstrap'
import LoadMoreButton from './components/LoadMoreButton'
import { Link } from 'react-router-dom'
import PageMetaData from '@/components/PageMetaData'
import { useFetchData } from '@/hooks/useFetchData'

// Helper function for avatar generation with fallback
const getProfilePhotoWithFallback = (profilePhotoUrl: string | null, userName: string): string => {
  if (profilePhotoUrl && profilePhotoUrl.trim() !== '') {
    return profilePhotoUrl
  }

  // Generate initials-based avatar URL using a service like UI Avatars
  const initials = userName
    .split(' ')
    .map(name => name.charAt(0).toUpperCase())
    .join('')
    .substring(0, 2)

  // Using UI Avatars service for consistent avatar generation
  const backgroundColor = '007bff' // Bootstrap primary color
  const textColor = 'ffffff'
  const size = 200

  return `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&size=${size}&background=${backgroundColor}&color=${textColor}&bold=true&format=png`
}

interface Friend {
  id: string
  friendId: string
  inviterId: string
  createdAt: string | null
  profile?: {
    firstName?: string
    lastName?: string
    profilePhotoUrl?: string
    profession?: string
    email?: string
  }
}

interface ConnectionsGridProps {
  onFriendSelect?: (friendId: string) => void
  showActions?: boolean
}

const ConnectionsGrid: React.FC<ConnectionsGridProps> = ({ 
  onFriendSelect, 
  showActions = true 
}) => {
  const { user } = useAuth()
  const [connections, setConnections] = useState<Friend[]>([])
  const [profiles, setProfiles] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [mutualConnections, setMutualConnections] = useState<Record<string, number>>({})

  useEffect(() => {
    loadConnections()
  }, [user])

  const calculateMutualConnections = async (friendId: string): Promise<number> => {
    try {
      if (!user?.userId) return 0
      
      // Get current user's connections
      const userConnections = await getConnections(user.userId)
      const userFriendIds = userConnections.map(conn => conn.friendId)
      
      // Get friend's connections
      const friendConnections = await getConnections(friendId)
      const friendFriendIds = friendConnections.map(conn => conn.friendId)
      
      // Find mutual connections (excluding the current user and the friend themselves)
      const mutualFriends = userFriendIds.filter(id => 
        friendFriendIds.includes(id) && 
        id !== user.userId && 
        id !== friendId
      )
      
      return mutualFriends.length
    } catch (error) {
      console.error('Error calculating mutual connections:', error)
      return 0
    }
  }

  const loadConnections = async () => {
    if (!user?.userId) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)
      
      console.log('Loading connections for user:', user.userId)
      
      // Get connections using the same method as ProfileLayout
      const conns = await getConnections(user.userId)
      console.log('Raw connections from service:', conns)
      
      // Filter out self-connections
      const validConnections = conns.filter(conn => conn.friendId !== user.userId)
      console.log('Valid connections:', validConnections)
      
      setConnections(validConnections)

      // Fetch profiles for all friends (same approach as ProfileLayout)
      const profilePromises = validConnections.map(async (conn: any) => {
        console.log('Fetching profile for friend ID:', conn.friendId)

        // Try getProfileById first
        let friendProfile = await ProfileService.getProfileById(conn.friendId)
        
        if (!friendProfile) {
          console.log('Profile not found by ID, trying to find by owner...')
          // Fallback: try to find profile where owner matches the friendId
          try {
            const userProfile = await ProfileService.getProfileByUserId(conn.friendId)
            if (userProfile) {
              friendProfile = userProfile as any
            }
          } catch (error) {
            console.error('Error finding profile by owner:', error)
          }
          
          // Final fallback: create a basic profile
          if (!friendProfile) {
            friendProfile = {
              id: conn.friendId,
              firstName: 'Friend',
              lastName: '',
              email: '',
              profilePhotoUrl: '',
              coverPhotoUrl: '',
            } as any
          }
        }

        console.log('Final friend profile for', conn.friendId, ':', friendProfile)
        return friendProfile
      })

      const profileResults = await Promise.all(profilePromises)
      console.log('Profile results:', profileResults)
      
      const profileMap: Record<string, any> = {}
      profileResults.forEach((friendProfile: any, index) => {
        if (friendProfile) {
          const conn = validConnections[index]
          profileMap[conn.friendId] = friendProfile
          console.log('Added profile to map:', conn.friendId, friendProfile)
        }
      })
      setProfiles(profileMap)
      console.log('Final profile map:', profileMap)

      // Calculate mutual connections for each friend
      const mutualConnectionsMap: Record<string, number> = {}
      for (const conn of validConnections) {
        const mutualCount = await calculateMutualConnections(conn.friendId)
        mutualConnectionsMap[conn.friendId] = mutualCount
      }
      setMutualConnections(mutualConnectionsMap)
      console.log('Mutual connections map:', mutualConnectionsMap)
      
    } catch (err) {
      console.error('Error loading connections:', err)
      setError('Failed to load connections')
    } finally {
      setLoading(false)
    }
  }

  const handleFriendClick = (friend: Friend) => {
    if (onFriendSelect) {
      onFriendSelect(friend.friendId)
    }
  }

  const getDisplayName = (friend: Friend) => {
    const friendProfile = profiles[friend.friendId]
    if (!friendProfile) return 'Unknown User'
    
    const { firstName, lastName, email } = friendProfile
    
    if (firstName && lastName) {
      return `${firstName} ${lastName}`
    }
    if (firstName) return firstName
    if (lastName) return lastName
    if (email) return email.split('@')[0]
    return 'Unknown User'
  }

  const getAvatarUrl = (friend: Friend) => {
    const friendProfile = profiles[friend.friendId]
    return getProfilePhotoWithFallback(
      friendProfile?.profilePhotoUrl || '',
      getDisplayName(friend)
    )
  }

  const getProfession = (friend: Friend) => {
    const friendProfile = profiles[friend.friendId]
    return friendProfile?.profession || friendProfile?.bio || ''
  }

  const handleRemoveFriend = (friendId: string, friendName: string) => {
    // TODO: Implement remove friend functionality
    console.log('Remove friend:', friendId, friendName)
  }

  const handleMessageFriend = (friendId: string, friendName: string) => {
    // TODO: Implement message friend functionality
    console.log('Message friend:', friendId, friendName)
  }

  if (loading) {
    return (
      <div className="text-center p-4">
        <div className="spinner-border spinner-border-sm" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <div className="mt-2">Loading connections...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="alert alert-danger m-3">
        {error}
        <Button 
          variant="outline-danger" 
          size="sm" 
          className="ms-2"
          onClick={loadConnections}
        >
          Retry
        </Button>
      </div>
    )
  }

  if (connections.length === 0) {
    return (
      <div className="text-center p-4 text-muted">
        <i className="bi bi-people fs-1 mb-3 d-block"></i>
        <h6>No connections yet</h6>
        <p className="small">Connect with people to see them here</p>
      </div>
    )
  }

  return (
    <div className="connections-list">
      {connections.map((connection) => {
        const friendProfile = profiles[connection.friendId]
        if (!friendProfile) {
          return (
            <div key={connection.id} className="d-flex align-items-center p-3 border-bottom">
              <div className="text-muted">Loading profile...</div>
            </div>
          )
        }

        return (
          <div key={connection.id} className="d-flex align-items-center p-4 border-bottom bg-white hover-bg-light">
            {/* Profile Photo */}
            <div className="me-3">
              <img
                src={getAvatarUrl(connection)}
                alt={getDisplayName(connection)}
                className="rounded-circle border"
                width="60"
                height="60"
                style={{ objectFit: 'cover', cursor: 'pointer' }}
                onClick={() => handleFriendClick(connection)}
                onError={(e) => {
                  const target = e.target as HTMLImageElement
                  target.src = getProfilePhotoWithFallback(
                    '',
                    getDisplayName(connection)
                  )
                }}
              />
            </div>

            {/* Name, Title, and Shared Connections */}
            <div className="flex-grow-1">
              <div className="d-flex align-items-center mb-1">
                <h6 className="mb-0 fw-semibold me-2" style={{ cursor: 'pointer' }} onClick={() => handleFriendClick(connection)}>
                  {getDisplayName(connection)}
                </h6>
                {getProfession(connection) && (
                  <span className="text-muted small">
                    {getProfession(connection)}
                  </span>
                )}
              </div>
              
              {/* Shared Connections */}
              <div className="d-flex align-items-center text-muted small">
                {mutualConnections[connection.friendId] > 0 && (
                  <div className="d-flex me-2" style={{ marginLeft: '-4px' }}>
                    {Array.from({ length: Math.min(3, mutualConnections[connection.friendId] || 0) }).map((_, index) => (
                      <div 
                        key={index}
                        className="rounded-circle bg-primary d-flex align-items-center justify-content-center border border-white"
                        style={{ 
                          width: '20px', 
                          height: '20px', 
                          fontSize: '8px', 
                          color: 'white',
                          marginLeft: index > 0 ? '-4px' : '0',
                          zIndex: 3 - index
                        }}
                      >
                        <i className="bi bi-person-fill"></i>
                      </div>
                    ))}
                  </div>
                )}
                <span className="text-primary">
                  {mutualConnections[connection.friendId] > 0 ? (
                    <>
                      {mutualConnections[connection.friendId] === 1 ? (
                        '1 shared connection'
                      ) : (
                        `${mutualConnections[connection.friendId]} shared connections`
                      )}
                    </>
                  ) : (
                    <span className="text-muted">No shared connections</span>
                  )}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            {showActions && (
              <div className="d-flex gap-2 ms-3">
                <Button 
                  variant="outline-danger" 
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleRemoveFriend(connection.friendId, getDisplayName(connection))
                  }}
                >
                  Remove
                </Button>
                <Button 
                  variant="primary" 
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleMessageFriend(connection.friendId, getDisplayName(connection))
                  }}
                >
                  Message
                </Button>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

const Connections =  () => {
  const [sentRequests, setSentRequests] = useState<PendingInvitation[]>([])
  const [searchParams] = useSearchParams()
  const [isCurrentUserProfile, setIsCurrentUserProfile] = useState(true)
  const [loadingActions, setLoadingActions] = useState<{ [key: string]: 'cancel' | 'resend' | null }>({})
  const [actionMessages, setActionMessages] = useState<{ [key: string]: { type: 'success' | 'error', text: string } }>({})

  // Check if this is the current user's profile or another user's profile
  useEffect(() => {
    const checkUserProfile = async () => {
      try {
        const currentUser = await getCurrentUser()
        const profileUserId = searchParams.get('userId') || searchParams.get('user')
        
        console.log('Current user:', currentUser.username)
        console.log('Profile userId from params:', profileUserId)
        console.log('Search params:', searchParams.toString())
        
        if (profileUserId && profileUserId !== currentUser.username) {
          console.log('Viewing another user profile - hiding email invitations')
          setIsCurrentUserProfile(false)
        } else {
          console.log('Viewing current user profile - showing email invitations')
          setIsCurrentUserProfile(true)
        }
      } catch (error) {
        console.error('Error checking user profile:', error)
        // If there's an auth error, assume it's not current user's profile
        setIsCurrentUserProfile(false)
      }
    }
    
    checkUserProfile()
  }, [searchParams])

  // Load pending invitations on component mount and set up refresh interval
  // Only for current user's profile
  useEffect(() => {
    if (!isCurrentUserProfile) return

    const loadPendingInvitations = () => {
      const pendingInvitations = EmailInvitationService.getPendingInvitations()
      console.log('Loaded pending invitations:', pendingInvitations)
      setSentRequests(pendingInvitations)
    }

    // Load initially
    loadPendingInvitations()

    // Set up interval to check for new invitations every 2 seconds
    const interval = setInterval(loadPendingInvitations, 2000)

    // Cleanup interval on unmount
    return () => clearInterval(interval)
  }, [isCurrentUserProfile])

  const handleCancelRequest = async (requestId: string, userName: string) => {
    setLoadingActions(prev => ({ ...prev, [requestId]: 'cancel' }))
    setActionMessages(prev => ({ ...prev, [requestId]: { type: 'success', text: '' } }))

    try {
      const result = await EmailInvitationService.cancelInvitation(requestId)
      
      if (result.success) {
        // Update local state immediately
        setSentRequests(prevRequests => 
          prevRequests.filter(request => request.id !== requestId)
        )
        setActionMessages(prev => ({ 
          ...prev, 
          [requestId]: { type: 'success', text: `Cancelled invitation to ${userName}` }
        }))
        console.log(`Cancelled invitation to ${userName}`)
      } else {
        setActionMessages(prev => ({ 
          ...prev, 
          [requestId]: { type: 'error', text: result.error || 'Failed to cancel invitation' }
        }))
      }
    } catch (error) {
      console.error('Error cancelling invitation:', error)
      setActionMessages(prev => ({ 
        ...prev, 
        [requestId]: { type: 'error', text: 'An unexpected error occurred' }
      }))
    } finally {
      setLoadingActions(prev => ({ ...prev, [requestId]: null }))
      
      // Clear messages after 3 seconds
      setTimeout(() => {
        setActionMessages(prev => {
          const newMessages = { ...prev }
          delete newMessages[requestId]
          return newMessages
        })
      }, 3000)
    }
  }

  const handleResendRequest = async (requestId: string, userName: string) => {
    setLoadingActions(prev => ({ ...prev, [requestId]: 'resend' }))
    setActionMessages(prev => ({ ...prev, [requestId]: { type: 'success', text: '' } }))

    try {
      const result = await EmailInvitationService.resendInvitation(requestId)
      
      if (result.success) {
        // Refresh the invitations list
        const updatedInvitations = EmailInvitationService.getPendingInvitations()
        setSentRequests(updatedInvitations)
        
        setActionMessages(prev => ({ 
          ...prev, 
          [requestId]: { type: 'success', text: `Invitation resent to ${userName}` }
        }))
        console.log(`Resent invitation to ${userName}`)
      } else {
        setActionMessages(prev => ({ 
          ...prev, 
          [requestId]: { type: 'error', text: result.error || 'Failed to resend invitation' }
        }))
      }
    } catch (error) {
      console.error('Error resending invitation:', error)
      setActionMessages(prev => ({ 
        ...prev, 
        [requestId]: { type: 'error', text: 'An unexpected error occurred' }
      }))
    } finally {
      setLoadingActions(prev => ({ ...prev, [requestId]: null }))
      
      // Clear messages after 3 seconds
      setTimeout(() => {
        setActionMessages(prev => {
          const newMessages = { ...prev }
          delete newMessages[requestId]
          return newMessages
        })
      }, 3000)
    }
  }

  const formatTimeAgo = (dateString: string) => {
    const now = new Date()
    const sent = new Date(dateString)
    const diffInMinutes = Math.floor((now.getTime() - sent.getTime()) / (1000 * 60))
    
    if (diffInMinutes < 60) {
      return `${diffInMinutes} minutes ago`
    } else if (diffInMinutes < 1440) {
      const hours = Math.floor(diffInMinutes / 60)
      return `${hours} hour${hours > 1 ? 's' : ''} ago`
    } else {
      const days = Math.floor(diffInMinutes / 1440)
      return `${days} day${days > 1 ? 's' : ''} ago`
    }
  }

  // Manual refresh function
  const refreshInvitations = () => {
    const pendingInvitations = EmailInvitationService.getPendingInvitations()
    setSentRequests(pendingInvitations)
  }
  const getLetterAvatar = (name: string, email: string) => {
    const displayName = name || email.split('@')[0]
    const initials = displayName
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2)
    
    // Generate a consistent color based on the email
    const colors = [
      '#007bff', '#6610f2', '#6f42c1', '#e83e8c', '#dc3545',
      '#fd7e14', '#ffc107', '#28a745', '#20c997', '#17a2b8'
    ]
    const colorIndex = email.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % colors.length
    
    return {
      initials,
      backgroundColor: colors[colorIndex]
    }
  }
  return (
    <>
    <PageMetaData title='Connections'/>
    
    {/* Sent Friend Requests Section - Only show for current user's profile */}
    {isCurrentUserProfile && (
      <Card>
        <CardHeader className="border-0 pb-0">
          <div className="d-flex justify-content-between align-items-center">
            <CardTitle className="mb-0">
              Email Invitations 
              {sentRequests.length > 0 && (
                <span className="badge bg-primary ms-2">{sentRequests.length}</span>
              )}
            </CardTitle>
            <Button 
              variant="outline-primary" 
              size="sm" 
              onClick={refreshInvitations}
              className="d-flex align-items-center"
            >
              <i className="fas fa-sync-alt me-1"></i>
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardBody>
          {sentRequests.length > 0 ? (
            sentRequests.map((request) => {
              const letterAvatar = getLetterAvatar(request.recipientName || '', request.recipientEmail)
              return (
                <div className="d-md-flex align-items-center mb-4" key={request.id}>
                  <div className="avatar me-3 mb-3 mb-md-0">
                    <span role="button">
                      <div 
                        className="avatar-img rounded-circle d-flex align-items-center justify-content-center text-white fw-bold"
                        style={{
                          backgroundColor: letterAvatar.backgroundColor,
                          width: '40px',
                          height: '40px',
                          fontSize: '16px'
                        }}
                      >
                        {letterAvatar.initials}
                      </div>
                    </span>
                  </div>
                  <div className="w-100">
                    <div className="d-sm-flex align-items-start">
                      <h6 className="mb-0">
                        <span>{request.recipientName || request.recipientEmail}</span>
                      </h6>
                      <p className="small ms-sm-2 mb-0">Email Invitation</p>
                    </div>
                    <div className="d-flex align-items-center mt-1">
                      <span className="badge bg-warning text-dark me-2">
                        <i className="fas fa-clock me-1"></i>
                        Pending Registration
                      </span>
                      <small className="text-muted">Sent {formatTimeAgo(request.sentAt)}</small>
                    </div>
                    {/* Note: Invite message feature can be added later */}
                    {actionMessages[request.id] && (
                      <div className={`alert alert-${actionMessages[request.id].type === 'success' ? 'success' : 'danger'} alert-dismissible mt-2 py-2`}>
                        <small>{actionMessages[request.id].text}</small>
                      </div>
                    )}
                  </div>
                  <div className="ms-md-auto d-flex">
                    <Button 
                      variant="danger-soft" 
                      size="sm" 
                      className="mb-0 me-2"
                      onClick={() => handleCancelRequest(request.id, request.recipientName || request.recipientEmail)}
                      disabled={loadingActions[request.id] === 'cancel'}
                    >
                      {loadingActions[request.id] === 'cancel' ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>
                          Cancelling...
                        </>
                      ) : (
                        'Cancel'
                      )}
                    </Button>
                    <Button 
                      variant="primary-soft" 
                      size="sm" 
                      className="mb-0"
                      onClick={() => handleResendRequest(request.id, request.recipientName || request.recipientEmail)}
                      disabled={loadingActions[request.id] === 'resend'}
                    >
                      {loadingActions[request.id] === 'resend' ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>
                          Resending...
                        </>
                      ) : (
                        'Resend'
                      )}
                    </Button>
                  </div>
                </div>
              )
            })
          ) : (
            <div className="text-center py-4">
              <div className="mb-3">
                <i className="fas fa-envelope fa-3x text-muted"></i>
              </div>
              <p className="text-muted mb-1">No pending email invitations</p>
              <small className="text-muted">Email invitations you've sent will appear here until recipients register</small>
            </div>
          )}
        </CardBody>
      </Card>
    )}

    {/* Friends/Connections Section */}
    <Card className={isCurrentUserProfile ? "mt-4" : ""}>
      <CardHeader className="border-0 pb-0">
        <div className="d-flex justify-content-between align-items-center">
          <CardTitle className="mb-0">
            <i className="bi bi-people me-2"></i>
            Connections
          </CardTitle>
          {isCurrentUserProfile && <InviteFriendsEmail />}
        </div>
      </CardHeader>
      <CardBody>
        <ConnectionsGrid 
          showActions={isCurrentUserProfile}
          onFriendSelect={(friendId) => {
            // Navigate to friend's profile or handle friend selection
            console.log('Selected friend:', friendId)
          }}
        />
      </CardBody>
    </Card>
    </>
  )
}
export default Connections
