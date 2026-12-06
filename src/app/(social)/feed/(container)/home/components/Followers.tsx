import { useEffect, useState } from 'react'

import { Link } from 'react-router-dom'
import { Button, Card, CardBody, CardHeader, CardTitle } from 'react-bootstrap'
import { BsPersonCheckFill } from 'react-icons/bs'
import { FaPlus } from 'react-icons/fa'
import { getConnections } from '@/services/ConnectionService'
import { ProfileService } from '@/services/ProfileService'
import { useAuth } from '@/context/AuthProvider'

interface Friend {
  id: string
  name: string
  avatar?: string
  role?: string
  isConnected: boolean
}

interface Connection {
  id: string
  friendId: string
  inviterId: string
  createdAt: string | null
}

const getFallbackAvatar = (name: string) => {
  const initials = name
    .split(' ')
    .map((part) => part.charAt(0))
    .join('')
    .substring(0, 2)
    .toUpperCase()
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(initials || 'U')}&background=6366f1&color=fff&size=64&font-size=0.6`
}

const Followers = () => {

  const [friends, setFriends] = useState<Friend[]>([])
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()

  useEffect(() => {
    fetchFriends()
  }, [user])

  const fetchFriends = async () => {
    if (!user?.userId) {
      console.log('DEBUG: No user ID available for Who to follow')
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      console.log('DEBUG: Fetching connections for Who to follow, userId:', user.userId)
      
      // Get all connections for the current user
      const connections = await getConnections(user.userId)
      console.log('DEBUG: Fetched connections for Who to follow:', connections)
      console.log('DEBUG: Number of connections:', connections?.length || 0);


      if (!connections || connections.length === 0) {
        
        setFriends([])
        setLoading(false)
        return


      }

      // Get profile details for each connected friend
      const friendProfiles = await Promise.all(

        connections.slice(0, 5).map(async (connection: Connection) => {
          
          
          try {
            // Get the friend's user ID (the one that's not the current user)
            const friendId = connection.inviterId === user.userId ? connection.friendId : connection.inviterId
            console.log('DEBUG: Getting profile for friend ID:', friendId)
            
            // Fetch friend's profile
            const profile = await ProfileService.getProfileByUserId(friendId)
            console.log('DEBUG: Friend profile:', profile)

            const name = `${profile?.firstName || ''} ${profile?.lastName || ''}`.trim() || 'Friend'
            return {
              id: friendId,
              name,
              avatar: profile?.profilePhotoUrl || getFallbackAvatar(name),
              role: profile?.bio || 'User',
              isConnected: true
            }
          } catch (error) {
            console.error('DEBUG: Error fetching friend profile:', error)
            return null
          }
        })
      )

      // Filter out any null results and set the friends
      const validFriends = friendProfiles.filter((friend: any) => friend !== null) as Friend[]
      console.log('DEBUG: Valid friends for Who to follow:', validFriends)
      setFriends(validFriends)
      
    } catch (error) {
      console.error('DEBUG: Error fetching friends for Who to follow:', error)
      setFriends([])
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader className="pb-0 border-0">
          <CardTitle className="mb-0">Who to follow</CardTitle>
        </CardHeader>
        <CardBody>
          <div className="text-center py-3">
            <div className="spinner-border spinner-border-sm" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="mt-2 mb-0 small">Loading friends...</p>
          </div>
        </CardBody>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="pb-0 border-0">
        <CardTitle className="mb-0">Who to follow</CardTitle>
      </CardHeader>

      <CardBody>
        {friends.length === 0 ? (
          <div className="text-center py-3">
            <p className="mb-0 text-muted">No connections yet</p>
            <small>Connect with friends to see them here!</small>
          </div>
        ) : (
          <>
            {friends.map((friend) => (
              <div className="hstack gap-2 mb-3" key={friend.id}>
                <Link to="/profile/feed" className="avatar">
                  <span role="button">
                    <img 
                      className="avatar-img rounded-circle" 
                      src={friend.avatar} 
                      alt={friend.name}
                      onError={(e) => {
                        const fallback = getFallbackAvatar(friend.name)
                        if (e.currentTarget.src !== fallback) {
                          e.currentTarget.src = fallback
                        }
                      }}
                    />
                  </span>
                </Link>

                <div className="overflow-hidden">
                  <Link className="h6 mb-0" to="/profile/feed">
                    {friend.name}
                  </Link>
                  <p className="mb-0 small text-truncate">{friend.role}</p>
                </div>

                <Button 
                  variant={friend.isConnected ? 'success' : 'primary-soft'} 
                  className="rounded-circle icon-md ms-auto flex-centered"
                  disabled={friend.isConnected}
                >
                  <span>{friend.isConnected ? <BsPersonCheckFill /> : <FaPlus />}</span>
                </Button>
              </div>
            ))}

            <div className="d-grid mt-3">
              <Link to="/profile/connections">
                <Button variant="primary-soft" size="sm" className="w-100">
                  View all connections
                </Button>
              </Link>
            </div>
          </>
        )}
      </CardBody>
    </Card>
  )
}

export default Followers
