import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row } from 'react-bootstrap'
import {
  BsArrowLeft,
  BsBriefcase,
  BsCalendar2Plus,
  BsCalendarDate,
  BsChatLeftText,
  BsEnvelope,
  BsGeoAlt,
  BsHeart,
} from 'react-icons/bs'
import { ProfileService } from '@/services/ProfileService'
import { PostService, type PostData } from '@/services/PostService'
import { getConnections } from '@/services/ConnectionService'
import RealPostCard from '@/app/(social)/feed/(container)/home/components/RealPostCard'
import GlightBox from '@/components/GlightBox'
import PageMetaData from '@/components/PageMetaData'
import background5 from '@/assets/images/bg/05.jpg'

const ACCENT = '#2F6690'

type Tab = 'feed' | 'about' | 'connections' | 'media'

interface MemberProfile {
  firstName?: string
  lastName?: string
  profession?: string
  company?: string
  location?: string
  bio?: string
  birthday?: string
  gender?: string
  email?: string
  joinDate?: string
  profilePhotoUrl?: string
  coverPhotoUrl?: string
}

const formatJoinDate = (joinDate: string | undefined) => {
  if (!joinDate) return 'Joined recently'
  try {
    return `Joined on ${new Date(joinDate).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })}`
  } catch {
    return 'Joined recently'
  }
}

const FamilyMemberProfile = () => {
  const { memberId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const stateProfile = (location.state as { friendProfile?: MemberProfile } | null)?.friendProfile

  const [profile, setProfile] = useState<MemberProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [tab, setTab] = useState<Tab>('feed')

  const [posts, setPosts] = useState<PostData[]>([])
  const [postsLoading, setPostsLoading] = useState(true)

  const [connections, setConnections] = useState<Array<{ friendId: string; profile: MemberProfile | null }>>([])
  const [connectionsLoading, setConnectionsLoading] = useState(true)

  const [photos, setPhotos] = useState<string[]>([])
  const [photosLoading, setPhotosLoading] = useState(true)

  useEffect(() => {
    if (!memberId) return

    setLoading(true)
    setNotFound(false)

    if (stateProfile) {
      setProfile(stateProfile)
      setLoading(false)
    } else {
      ;(async () => {
        try {
          const data = await ProfileService.getProfileByUserId(memberId)
          if (data) {
            setProfile(data)
          } else {
            setNotFound(true)
          }
        } catch (error) {
          console.error('Error loading family member profile:', error)
          setNotFound(true)
        } finally {
          setLoading(false)
        }
      })()
    }

    setPostsLoading(true)
    PostService.getPostsByAuthor(memberId)
      .then(setPosts)
      .catch((error) => console.error('Error loading family member posts:', error))
      .finally(() => setPostsLoading(false))

    setPhotosLoading(true)
    PostService.getUserPhotos(memberId)
      .then(setPhotos)
      .catch((error) => console.error('Error loading family member photos:', error))
      .finally(() => setPhotosLoading(false))

    setConnectionsLoading(true)
    ;(async () => {
      try {
        const conns = await getConnections(memberId)
        const withProfiles = await Promise.all(
          conns
            .filter((conn) => conn.friendId !== memberId)
            .map(async (conn) => ({
              friendId: conn.friendId,
              profile: await ProfileService.getProfileByUserId(conn.friendId),
            }))
        )
        setConnections(withProfiles)
      } catch (error) {
        console.error('Error loading family member connections:', error)
      } finally {
        setConnectionsLoading(false)
      }
    })()
  }, [memberId, stateProfile])

  const displayName = useMemo(() => {
    return profile?.firstName && profile?.lastName
      ? `${profile.firstName} ${profile.lastName}`
      : profile?.firstName || 'Family Member'
  }, [profile])

  const fallbackAvatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=2F6690&color=ffffff&bold=true`

  const handleDeletePost = async (postId: string) => {
    try {
      await PostService.deletePost(postId)
      setPosts((prev) => prev.filter((post) => post.id !== postId))
    } catch (error) {
      console.error('Error deleting post:', error)
    }
  }

  const handleLikePost = async (postId: string) => {
    try {
      const nowLiked = await PostService.toggleLike(postId)
      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId ? { ...post, likes: Math.max(0, post.likes + (nowLiked ? 1 : -1)) } : post
        )
      )
    } catch (error) {
      console.error('Error liking post:', error)
    }
  }

  const handleHidePost = (postId: string) => {
    setPosts((prev) => prev.filter((post) => post.id !== postId))
  }

  const handleMuteAuthor = (authorId: string) => {
    setPosts((prev) => prev.filter((post) => post.authorId !== authorId))
  }

  if (loading) {
    return (
      <Col md={8} lg={8} className="vstack gap-4">
        <Card>
          <CardBody className="text-center py-5">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="text-muted mt-3 mb-0">Loading profile...</p>
          </CardBody>
        </Card>
      </Col>
    )
  }

  if (notFound) {
    return (
      <Col md={8} lg={8} className="vstack gap-4">
        <Card>
          <CardBody className="text-center py-5">
            <p className="text-muted mb-3">This family member's profile couldn't be found.</p>
            <Button variant="primary-soft" onClick={() => navigate(-1)}>
              <BsArrowLeft className="me-1" /> Go back
            </Button>
          </CardBody>
        </Card>
      </Col>
    )
  }

  const TABS: { key: Tab; label: string }[] = [
    { key: 'feed', label: 'Feed' },
    { key: 'about', label: 'About' },
    { key: 'connections', label: `Connections${connections.length ? ` ${connections.length}` : ''}` },
    { key: 'media', label: 'Media' },
  ]

  return (
    <>
      <PageMetaData title={displayName} />
      <Col lg={8} className="vstack gap-4">
        <Card>
          <div
            className="h-200px rounded-top"
            style={{
              backgroundImage: `url(${profile?.coverPhotoUrl || background5})`,
              backgroundPosition: 'center',
              backgroundSize: 'cover',
              backgroundRepeat: 'no-repeat',
            }}
          />
          <CardBody className="py-0">
            <Link
              to="#"
              onClick={(e) => {
                e.preventDefault()
                navigate(-1)
              }}
              className="text-decoration-none small d-inline-flex align-items-center mt-3"
              style={{ color: ACCENT }}
            >
              <BsArrowLeft className="me-1" /> Back
            </Link>

            <div className="d-sm-flex align-items-start text-center text-sm-start">
              <div>
                <div className="avatar avatar-xxl mt-n5 mb-3">
                  <img
                    className="avatar-img rounded-circle border border-white border-3"
                    src={profile?.profilePhotoUrl || fallbackAvatarUrl}
                    alt={displayName}
                  />
                </div>
              </div>
              <div className="ms-sm-4 mt-sm-3">
                <h1 className="mb-0 h5">{displayName}</h1>
                <p>{profile?.email}</p>
              </div>
              <div className="d-flex mt-3 justify-content-center ms-sm-auto">
                <Button variant="primary" as="a" href="/messaging">
                  <BsChatLeftText className="me-2" />
                  Send Message
                </Button>
              </div>
            </div>

            <ul className="list-inline mb-0 text-center text-sm-start mt-3 mt-sm-0">
              {profile?.profession && (
                <li className="list-inline-item">
                  <BsBriefcase className="me-1" /> {profile.profession}
                  {profile.company ? ` at ${profile.company}` : ''}
                </li>
              )}
              {profile?.location && (
                <li className="list-inline-item">
                  <BsGeoAlt className="me-1" /> {profile.location}
                </li>
              )}
              <li className="list-inline-item">
                <BsCalendar2Plus className="me-1" /> {formatJoinDate(profile?.joinDate)}
              </li>
            </ul>
          </CardBody>
          <CardFooter className="card-footer mt-3 pt-2 pb-0">
            <ul className="nav nav-bottom-line align-items-center justify-content-center justify-content-md-start mb-0 border-0">
              {TABS.map((item) => (
                <li className="nav-item" key={item.key}>
                  <button
                    type="button"
                    className={`nav-link bg-transparent border-0${tab === item.key ? ' active' : ''}`}
                    onClick={() => setTab(item.key)}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </CardFooter>
        </Card>

        {tab === 'feed' && (
          <>
            {postsLoading ? (
              <Card>
                <CardBody className="text-center py-5">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading posts...</span>
                  </div>
                </CardBody>
              </Card>
            ) : posts.length === 0 ? (
              <Card>
                <CardBody className="text-center py-5 text-muted">
                  {displayName} hasn't posted anything yet.
                </CardBody>
              </Card>
            ) : (
              posts.map((post) => (
                <RealPostCard
                  key={post.id}
                  post={post}
                  onDelete={handleDeletePost}
                  onLike={handleLikePost}
                  onHide={handleHidePost}
                  onMuteAuthor={handleMuteAuthor}
                />
              ))
            )}
          </>
        )}

        {tab === 'about' && (
          <Card>
            <CardHeader className="border-0 pb-0">
              <CardTitle>About</CardTitle>
            </CardHeader>
            <CardBody className="position-relative pt-0">
              <p>{profile?.bio || 'No bio yet.'}</p>
              <ul className="list-unstyled mt-3 mb-0">
                {profile?.birthday && (
                  <li className="mb-2">
                    <BsCalendarDate size={18} className="fa-fw pe-1" /> Born: <strong> {profile.birthday} </strong>
                  </li>
                )}
                {profile?.gender && (
                  <li className="mb-2">
                    <BsHeart size={18} className="fa-fw pe-1" /> Gender: <strong> {profile.gender} </strong>
                  </li>
                )}
                {profile?.email && (
                  <li className="mb-2">
                    <BsEnvelope size={18} className="fa-fw pe-1" /> Email: <strong> {profile.email} </strong>
                  </li>
                )}
                <li>
                  <BsCalendar2Plus size={18} className="fa-fw pe-1" /> {formatJoinDate(profile?.joinDate)}
                </li>
              </ul>
            </CardBody>
          </Card>
        )}

        {tab === 'connections' && (
          <Card>
            <CardHeader className="border-0 pb-0">
              <CardTitle>
                Family connections {connections.length > 0 && <span className="badge bg-secondary ms-2">{connections.length}</span>}
              </CardTitle>
            </CardHeader>
            <CardBody className="position-relative pt-0">
              {connectionsLoading ? (
                <p className="text-muted">Loading connections...</p>
              ) : connections.length === 0 ? (
                <p className="text-muted">No connections yet.</p>
              ) : (
                <Row className="g-3">
                  {connections.map(({ friendId, profile: friendProfile }) => {
                    const fullName =
                      [friendProfile?.firstName, friendProfile?.lastName].filter(Boolean).join(' ') || 'Family member'
                    return (
                      <Col xs={6} md={4} key={friendId}>
                        <Card className="text-center h-100">
                          <CardBody className="p-3">
                            <Link to={`/feed/family/${friendId}`} className="text-decoration-none text-reset">
                              <div className="avatar avatar-md mx-auto mb-2">
                                <img
                                  className="avatar-img rounded-circle"
                                  src={
                                    friendProfile?.profilePhotoUrl ||
                                    `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=2F6690&color=ffffff&bold=true`
                                  }
                                  alt={fullName}
                                  style={{ width: '56px', height: '56px', objectFit: 'cover' }}
                                />
                              </div>
                              <h6 className="card-title mb-0">{fullName}</h6>
                            </Link>
                          </CardBody>
                        </Card>
                      </Col>
                    )
                  })}
                </Row>
              )}
            </CardBody>
          </Card>
        )}

        {tab === 'media' && (
          <Card>
            <CardHeader className="border-0 pb-0">
              <CardTitle>Media</CardTitle>
            </CardHeader>
            <CardBody className="position-relative pt-0">
              {photosLoading ? (
                <p className="text-muted">Loading photos...</p>
              ) : photos.length === 0 ? (
                <p className="text-muted">No photos uploaded yet.</p>
              ) : (
                <Row className="g-2">
                  {photos.map((photoUrl, index) => (
                    <Col xs={4} key={`photo-${index}`}>
                      <GlightBox href={photoUrl} data-gallery="family-member-photos">
                        <img
                          className="rounded img-fluid"
                          src={photoUrl}
                          alt={`${displayName} photo ${index + 1}`}
                          style={{ width: '100%', height: '100px', objectFit: 'cover' }}
                        />
                      </GlightBox>
                    </Col>
                  ))}
                </Row>
              )}
            </CardBody>
          </Card>
        )}
      </Col>
    </>
  )
}

export default FamilyMemberProfile
