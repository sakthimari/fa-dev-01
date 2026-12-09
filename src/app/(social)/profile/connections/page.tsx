import { Alert, Button, Card, CardBody, CardHeader, CardTitle } from 'react-bootstrap'
import { Link, useNavigate } from 'react-router-dom'
import PageMetaData from '@/components/PageMetaData'
import { getConnections, removeConnection, blockUser } from '@/services/ConnectionService'
import { ProfileService } from '@/services/ProfileService'
import { useAuth } from '@/context/AuthProvider'
import { useState, useEffect } from 'react'
import InviteFriendsEmail from './components/InviteFriendsEmail'
import { EmailInvitationService } from '@/services/EmailInvitationService'

interface RealConnection {
  id: string
  friendId: string
  user?: {
    id: string
    name: string
    avatar?: string | null
    jobTitle?: string
  }
}

interface PendingInvitation {
  id: string
  recipientEmail: string
  status: string | null
  createdAt: string
  sentAt: string | null
  inviterId: string
  inviterName: string
  inviterAvatar: string | null
}

const Connections = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [realConnections, setRealConnections] = useState<RealConnection[]>([])
  const [pendingInvitations, setPendingInvitations] = useState<PendingInvitation[]>([])
  const [loading, setLoading] = useState(true)
  const [actionError, setActionError] = useState('')
  const [removingId, setRemovingId] = useState<string | null>(null)
  const [blockingId, setBlockingId] = useState<string | null>(null)
  const [cancellingId, setCancellingId] = useState<string | null>(null)

  const fetchConnectionsAndInvitations = async () => {
    if (!user?.userId) return

    try {
      setLoading(true)

      // Fetch both connections and pending invitations in parallel
      const [connections, invitations] = await Promise.all([
        getConnections(user.userId),
        EmailInvitationService.listInvitedFriends(user.userId)
      ])

      // Get profile details for each friend
      const connectionsWithProfiles = await Promise.all(
        connections.map(async (connection) => {
          try {
            const friendProfile = await ProfileService.getProfileByUserId(connection.friendId)
            return {
              id: connection.id,
              friendId: connection.friendId,
              user: {
                id: connection.friendId,
                name: (friendProfile?.firstName && friendProfile?.lastName)
                  ? `${friendProfile.firstName} ${friendProfile.lastName}`
                  : friendProfile?.firstName || 'Unknown User',
                avatar: friendProfile?.profilePhotoUrl,
                jobTitle: friendProfile?.bio || 'User'
              }
            }
          } catch (error) {
            console.error('Error fetching friend profile:', error)
            return {
              id: connection.id,
              friendId: connection.friendId,
              user: {
                id: connection.friendId,
                name: 'Unknown User',
                jobTitle: 'User'
              }
            }
          }
        })
      )

      setRealConnections(connectionsWithProfiles)
      setPendingInvitations(invitations)
    } catch (error) {
      console.error('Error fetching connections:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchConnectionsAndInvitations()
  }, [user?.userId])

  const handleRemoveConnection = async (connection: RealConnection) => {
    if (!user?.userId) return
    setActionError('')
    setRemovingId(connection.id)
    try {
      const result = await removeConnection(user.userId, connection.friendId)
      if (result.success) {
        setRealConnections(prev => prev.filter(c => c.id !== connection.id))
      } else {
        setActionError(result.error || 'Failed to remove connection. Please try again.')
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Failed to remove connection. Please try again.')
    } finally {
      setRemovingId(null)
    }
  }

  const handleBlockConnection = async (connection: RealConnection) => {
    if (!user?.userId) return
    if (!window.confirm(`Block ${connection.user?.name || 'this person'}? They will be removed from your connections.`)) return
    setActionError('')
    setBlockingId(connection.id)
    try {
      const result = await blockUser(user.userId, connection.friendId)
      if (result.success) {
        setRealConnections(prev => prev.filter(c => c.id !== connection.id))
      } else {
        setActionError(result.error || 'Failed to block user. Please try again.')
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Failed to block user. Please try again.')
    } finally {
      setBlockingId(null)
    }
  }

  const handleCancelInvitation = async (invitation: PendingInvitation) => {
    setActionError('')
    setCancellingId(invitation.id)
    try {
      const result = await EmailInvitationService.cancelInvitation(invitation.id)
      if (result.success) {
        setPendingInvitations(prev => prev.filter(inv => inv.id !== invitation.id))
      } else {
        setActionError(result.message || 'Failed to cancel invitation. Please try again.')
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Failed to cancel invitation. Please try again.')
    } finally {
      setCancellingId(null)
    }
  }

  if (loading) {
    return (
      <>
        <PageMetaData title='Connections'/>
        <Card>
          <CardBody>
            <div className="text-center">Loading your connections...</div>
          </CardBody>
        </Card>
      </>
    )
  }
  return (
    <>
      <PageMetaData title='Connections'/>
      <Card>
        <CardHeader className="border-0 pb-0 d-flex justify-content-between align-items-center">
          <CardTitle className="mb-0">Connections</CardTitle>
          <InviteFriendsEmail />
        </CardHeader>
        <CardBody>
          {actionError && (
            <Alert variant="danger" dismissible onClose={() => setActionError('')} className="mb-3">
              {actionError}
            </Alert>
          )}

          {/* Pending Invitations Section */}
          {pendingInvitations.length > 0 && (
            <div className="mb-4">
              <h6 className="text-muted mb-3">Pending Invitations ({pendingInvitations.length})</h6>
              {pendingInvitations.map((invitation) => (
                <div className="d-md-flex align-items-center mb-3 p-3 bg-light rounded" key={invitation.id}>
                  <div className="avatar me-3 mb-3 mb-md-0">
                    <div className="avatar-img rounded-circle bg-warning d-flex align-items-center justify-content-center">
                      <span className="text-white fw-bold">
                        {invitation.recipientEmail?.charAt(0)?.toUpperCase() || '?'}
                      </span>
                    </div>
                  </div>
                  <div className="w-100">
                    <div className="d-sm-flex align-items-start">
                      <h6 className="mb-0">
                        {invitation.recipientEmail.split('@')[0] || invitation.recipientEmail}
                      </h6>
                      <span className="badge bg-warning text-dark ms-sm-2 mb-0">
                        {invitation.status || 'Pending'}
                      </span>
                    </div>
                    <p className="small text-muted mt-1 mb-0">
                      Email: {invitation.recipientEmail}
                    </p>
                    <p className="small text-muted mt-1 mb-0">
                      Invited {new Date(invitation.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="ms-md-auto d-flex">
                    <Button 
                      variant="outline-primary" 
                      size="sm" 
                      className="mb-0 me-2"
                      onClick={async () => {
                        try {
                          // Resend invitation
                          await EmailInvitationService.sendInvitation({
                            recipientEmail: invitation.recipientEmail,
                            recipientName: invitation.recipientEmail.split('@')[0],
                            inviteMessage: 'Join our family circle on Family Connect!'
                          })
                          // alert('Invitation resent successfully!')
                        } catch (error) {
                          console.error('Error resending invitation:', error)
                          // alert('Failed to resend invitation')
                        }
                      }}
                    >
                      Resend
                    </Button>
                    <Button
                      variant="outline-danger"
                      size="sm"
                      className="mb-0"
                      disabled={cancellingId === invitation.id}
                      onClick={() => handleCancelInvitation(invitation)}
                    >
                      {cancellingId === invitation.id ? 'Cancelling...' : 'Cancel'}
                    </Button>
                  </div>
                </div>
              ))}
              <hr className="my-4" />
            </div>
          )}

          {/* Connections Section */}
          {realConnections.length === 0 ? (
            <div className="text-center py-4">
              <p>You don't have any connections yet.</p>
              <Link to="/feed/home" className="btn btn-primary">
                Find Family
              </Link>
            </div>
          ) : (
            realConnections.map((connection) => (
              <div className="d-md-flex align-items-center mb-4" key={connection.id}>
                <div className="avatar me-3 mb-3 mb-md-0">
                  <Link to={`/feed/family/${connection.friendId}`}>
                    {connection.user?.avatar ? (
                      <img className="avatar-img rounded-circle" src={connection.user.avatar} alt="" />
                    ) : (
                      <div className="avatar-img rounded-circle bg-primary d-flex align-items-center justify-content-center">
                        <span className="text-white fw-bold">
                          {connection.user?.name?.charAt(0) || 'U'}
                        </span>
                      </div>
                    )}
                  </Link>
                </div>
                <div className="w-100">
                  <div className="d-sm-flex align-items-start">
                    <h6 className="mb-0">
                      <Link to={`/feed/family/${connection.friendId}`}>
                        {connection.user?.name || 'Unknown User'}
                      </Link>
                    </h6>
                    {connection.user?.jobTitle && (
                      <p className="small ms-sm-2 mb-0">{connection.user.jobTitle}</p>
                    )}
                  </div>
                  <p className="small text-muted mt-1">Connected family</p>
                </div>
                <div className="ms-md-auto d-flex">
                  <Button
                    variant="danger-soft"
                    size="sm"
                    className="mb-0 me-2"
                    disabled={removingId === connection.id}
                    onClick={() => handleRemoveConnection(connection)}
                  >
                    {removingId === connection.id ? 'Removing...' : 'Remove'}
                  </Button>
                  <Button
                    variant="outline-danger"
                    size="sm"
                    className="mb-0 me-2"
                    disabled={blockingId === connection.id}
                    onClick={() => handleBlockConnection(connection)}
                  >
                    {blockingId === connection.id ? 'Blocking...' : 'Block'}
                  </Button>
                  <Button
                    variant="primary-soft"
                    size="sm"
                    className="mb-0"
                    onClick={() => navigate('/messaging')}
                  >
                    Message
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardBody>
      </Card>
    </>
  )
}

export default Connections
