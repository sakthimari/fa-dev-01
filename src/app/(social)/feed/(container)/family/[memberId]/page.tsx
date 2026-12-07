import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Button, Card, CardBody, Col } from 'react-bootstrap'
import { BsArrowLeft, BsBriefcase, BsChatLeftText, BsGeoAlt } from 'react-icons/bs'
import { ProfileService } from '@/services/ProfileService'
import PageMetaData from '@/components/PageMetaData'

const ACCENT = '#2F6690'

interface MemberProfile {
  firstName?: string
  lastName?: string
  profession?: string
  company?: string
  location?: string
  bio?: string
  profilePhotoUrl?: string
}

const FamilyMemberProfile = () => {
  const { memberId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const stateProfile = (location.state as { friendProfile?: MemberProfile } | null)?.friendProfile
  const [profile, setProfile] = useState<MemberProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    // Navigating from the Family members widget already carries the
    // resolved profile (including invitation-based fallbacks), so only
    // hit the service when the page is opened directly (e.g. a refresh)
    // or when a different member is navigated to without a full remount.
    if (stateProfile) {
      setProfile(stateProfile)
      setNotFound(false)
      setLoading(false)
      return
    }

    setLoading(true)
    setNotFound(false);

    (async () => {
      if (!memberId) return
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
  }, [memberId, stateProfile])

  const displayName = profile?.firstName && profile?.lastName
    ? `${profile.firstName} ${profile.lastName}`
    : profile?.firstName || 'Family Member'

  const fallbackAvatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=2F6690&color=ffffff&bold=true`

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

  return (
    <>
      <PageMetaData title={displayName} />
      <Col md={8} lg={8} className="vstack gap-4">
        <Card>
          <CardBody>
            <Link to="#" onClick={(e) => { e.preventDefault(); navigate(-1) }} className="text-decoration-none small d-inline-flex align-items-center mb-3" style={{ color: ACCENT }}>
              <BsArrowLeft className="me-1" /> Back
            </Link>

            <div className="text-center">
              <div className="avatar avatar-xl mb-3">
                <img
                  className="avatar-img rounded-circle border border-white border-3"
                  src={profile?.profilePhotoUrl || fallbackAvatarUrl}
                  alt={displayName}
                  style={{ width: '96px', height: '96px', objectFit: 'cover' }}
                />
              </div>
              <h4 className="mb-1">{displayName}</h4>
              {profile?.profession && (
                <p className="text-muted mb-1">
                  <BsBriefcase className="me-1" />
                  {profile.profession}{profile.company ? ` at ${profile.company}` : ''}
                </p>
              )}
              {profile?.location && (
                <p className="text-muted mb-3">
                  <BsGeoAlt className="me-1" />
                  {profile.location}
                </p>
              )}
              {profile?.bio && <p className="mt-2">{profile.bio}</p>}

              <div className="mt-3">
                <Button as="a" href="/messaging" variant="primary">
                  <BsChatLeftText className="me-2" />
                  Send Message
                </Button>
              </div>
            </div>
          </CardBody>
        </Card>
      </Col>
    </>
  )
}

export default FamilyMemberProfile
