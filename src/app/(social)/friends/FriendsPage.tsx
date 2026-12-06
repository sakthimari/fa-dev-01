import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { 
  Card, 
  CardBody, 
  CardHeader, 
  Button, 
  Row, 
  Col, 
  Container,
  Form,
  FormControl,
  InputGroup
} from 'react-bootstrap'
import { BsSearch, BsPersonPlus } from 'react-icons/bs'
import { useAuth } from '@/context/AuthProvider'
import { ConnectionService } from '@/services/ConnectionService'
import { ProfileService } from '@/services/ProfileService'
import SafeImage from '@/components/SafeImage'
import FallbackLoading from '@/components/FallbackLoading'

interface FriendProfile {
  id: string
  name: string
  firstName?: string
  lastName?: string
  profilePhoto?: string
  occupation?: string
  location?: string
  mutualFriends?: number
}

const FriendsPage = () => {
  const { user } = useAuth()
  const [friends, setFriends] = useState<FriendProfile[]>([])
  const [filteredFriends, setFilteredFriends] = useState<FriendProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')

  // Load user's friends
  useEffect(() => {
    const loadFriends = async () => {
      if (!user?.userId) return

      try {
        setLoading(true)
        
        // Get user's connections
        const connections = await ConnectionService.getConnections(user.userId)
        console.log('User connections:', connections)

        // Get profiles for all connected friends
        const friendProfiles: FriendProfile[] = []
        
        for (const connection of connections) {
          const friendId = connection.friendId
          
          try {
            const profile = await ProfileService.getProfile(friendId)
            if (profile) {
              friendProfiles.push({
                id: friendId,
                name: profile.name || `${profile.firstName || ''} ${profile.lastName || ''}`.trim(),
                firstName: profile.firstName,
                lastName: profile.lastName,
                profilePhoto: profile.profilePhoto,
                occupation: profile.occupation,
                location: profile.location,
                mutualFriends: 0 // Could calculate mutual friends if needed
              })
            }
          } catch (error) {
            console.warn(`Failed to load profile for friend ${friendId}:`, error)
          }
        }

        console.log('Loaded friend profiles:', friendProfiles)
        setFriends(friendProfiles)
        setFilteredFriends(friendProfiles)
        
      } catch (error) {
        console.error('Error loading friends:', error)
      } finally {
        setLoading(false)
      }
    }

    loadFriends()
  }, [user?.userId])

  // Filter friends based on search term
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredFriends(friends)
    } else {
      const filtered = friends.filter(friend =>
        friend.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        friend.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        friend.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        friend.occupation?.toLowerCase().includes(searchTerm.toLowerCase())
      )
      setFilteredFriends(filtered)
    }
  }, [searchTerm, friends])

  if (loading) {
    return <FallbackLoading />
  }

  return (
    <Container>
      <Row className="g-4">
        <Col xs={12}>
          <Card>
            <CardHeader className="d-flex justify-content-between align-items-center">
              <div>
                <h4 className="card-title mb-0">My Friends</h4>
                <p className="small mb-0">{friends.length} friends</p>
              </div>
              <Link to="/profile/connections" className="btn btn-primary-soft btn-sm">
                <BsPersonPlus className="me-1" />
                Find Friends
              </Link>
            </CardHeader>
            <CardBody>
              {/* Search Bar */}
              <Row className="mb-4">
                <Col md={6}>
                  <InputGroup>
                    <InputGroup.Text>
                      <BsSearch />
                    </InputGroup.Text>
                    <FormControl
                      type="text"
                      placeholder="Search friends..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </InputGroup>
                </Col>
              </Row>

              {/* Friends Grid */}
              {filteredFriends.length === 0 ? (
                <div className="text-center py-5">
                  <h5>No friends found</h5>
                  <p className="text-muted">
                    {friends.length === 0 
                      ? "You haven't connected with anyone yet." 
                      : "No friends match your search criteria."
                    }
                  </p>
                  {friends.length === 0 && (
                    <Link to="/profile/connections" className="btn btn-primary">
                      <BsPersonPlus className="me-1" />
                      Find Friends
                    </Link>
                  )}
                </div>
              ) : (
                <Row className="g-4">
                  {filteredFriends.map((friend) => (
                    <Col sm={6} lg={4} xl={3} key={friend.id}>
                      <Card className="text-center h-100">
                        <CardBody>
                          <div className="avatar avatar-xl mx-auto mb-3">
                            <SafeImage
                              src={friend.profilePhoto}
                              alt={friend.name}
                              className="avatar-img rounded-circle"
                              fallbackSrc="https://via.placeholder.com/80x80/6c757d/ffffff?text=?"
                            />
                          </div>
                          <h6 className="card-title mb-1">
                            <Link 
                              to={`/profile/${friend.id}`} 
                              className="text-decoration-none"
                            >
                              {friend.name}
                            </Link>
                          </h6>
                          {friend.occupation && (
                            <p className="small text-muted mb-2">{friend.occupation}</p>
                          )}
                          {friend.location && (
                            <p className="small text-muted mb-2">{friend.location}</p>
                          )}
                          <div className="d-grid gap-2">
                            <Link 
                              to={`/profile/${friend.id}`}
                              className="btn btn-primary-soft btn-sm"
                            >
                              View Profile
                            </Link>
                            <Link 
                              to={`/messaging?user=${friend.id}`}
                              className="btn btn-outline-secondary btn-sm"
                            >
                              Message
                            </Link>
                          </div>
                        </CardBody>
                      </Card>
                    </Col>
                  ))}
                </Row>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>
    </Container>
  )
}

export default FriendsPage
