import { useEffect, useState } from 'react'
import { Button, Container } from 'react-bootstrap'
import { BsPersonPlus } from 'react-icons/bs'
import { Link } from 'react-router-dom'
import PageMetaData from '@/components/PageMetaData'
import { useAuth } from '@/context/AuthProvider'
import { useProfile } from '@/hooks/useProfile'
import { getConnections } from '@/services/ConnectionService'
import { ProfileService } from '@/services/ProfileService'

interface FamilyMember {
  id: string
  name: string
  subtitle: string
  avatar?: string
}

const initialsOf = (name: string) =>
  name
    .split(' ')
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase() || '?'

const OrgNode = ({ name, subtitle, avatar, isRoot }: { name: string; subtitle: string; avatar?: string; isRoot?: boolean }) => (
  <div className={`org-card${isRoot ? ' org-card-root' : ''}`}>
    <div className="org-card-avatar">
      {avatar ? <img src={avatar} alt={name} /> : <span>{initialsOf(name)}</span>}
    </div>
    <div className="org-card-name">{name}</div>
    <div className="org-card-subtitle">{subtitle}</div>
  </div>
)

const Organization = () => {
  const { user } = useAuth()
  const { profile } = useProfile()
  const [members, setMembers] = useState<FamilyMember[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadFamily = async () => {
      if (!user?.userId) {
        setLoading(false)
        return
      }
      try {
        setLoading(true)
        const connections = await getConnections(user.userId)
        const resolved = await Promise.all(
          connections.map(async (connection) => {
            try {
              const memberProfile = await ProfileService.getProfileByUserId(connection.friendId)
              const name = (memberProfile?.firstName || memberProfile?.lastName)
                ? `${memberProfile?.firstName || ''} ${memberProfile?.lastName || ''}`.trim()
                : 'Family member'
              return {
                id: connection.id,
                name,
                subtitle: memberProfile?.profession || memberProfile?.bio || 'Family member',
                avatar: memberProfile?.profilePhotoUrl,
              }
            } catch {
              return null
            }
          })
        )
        setMembers(resolved.filter((m): m is FamilyMember => m !== null))
      } catch (error) {
        console.error('Error loading family groups:', error)
        setMembers([])
      } finally {
        setLoading(false)
      }
    }

    loadFamily()
  }, [user?.userId])

  const rootName = (profile?.firstName || profile?.lastName)
    ? `${profile?.firstName || ''} ${profile?.lastName || ''}`.trim()
    : 'You'

  return (
    <>
      <PageMetaData title="Family Groups" />
      <Container className="py-4">
        <div className="text-center mb-5">
          <h4 className="fw-bold text-dark mb-2">Family Groups</h4>
          <p className="text-muted mb-0">Your family, organized at a glance</p>
        </div>

        {loading ? (
          <p className="text-muted text-center">Loading your family groups...</p>
        ) : (
          <ul className="org-tree">
            <li>
              <OrgNode name={rootName} subtitle={profile?.profession || 'You'} avatar={profile?.profilePhotoUrl} isRoot />
              {members.length > 0 && (
                <ul>
                  {members.map((member) => (
                    <li key={member.id}>
                      <OrgNode name={member.name} subtitle={member.subtitle} avatar={member.avatar} />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          </ul>
        )}

        {!loading && members.length === 0 && (
          <div className="text-center mt-4">
            <p className="text-muted mb-3">No family connected yet. Invite family to build your group.</p>
            <Link to="/profile/connections">
              <Button variant="primary-soft">
                <BsPersonPlus className="me-1" /> Invite Family
              </Button>
            </Link>
          </div>
        )}
      </Container>

      <style>{`
        .org-tree, .org-tree ul {
          display: flex;
          justify-content: center;
          list-style: none;
          margin: 0;
          padding: 0;
        }
        .org-tree ul {
          position: relative;
          padding-top: 40px;
        }
        .org-tree li {
          position: relative;
          padding: 0 16px;
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        .org-tree > li {
          padding: 0;
        }
        .org-tree ul li {
          padding-top: 40px;
        }
        .org-tree ul li::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          width: 50%;
          height: 20px;
          border-top: 2px solid #D8DEE4;
          border-left: 2px solid #D8DEE4;
          border-top-left-radius: 8px;
        }
        .org-tree ul li::after {
          content: '';
          position: absolute;
          top: 0;
          right: 0;
          width: 50%;
          height: 20px;
          border-top: 2px solid #D8DEE4;
          border-right: 2px solid #D8DEE4;
          border-top-right-radius: 8px;
        }
        .org-tree ul li:first-child::before {
          border: none;
        }
        .org-tree ul li:last-child::after {
          border: none;
        }
        .org-tree ul li:only-child {
          padding-top: 40px;
        }
        .org-tree ul li:only-child::before,
        .org-tree ul li:only-child::after {
          display: none;
        }
        .org-tree > li > ul::before {
          content: '';
          position: absolute;
          top: 0;
          left: 50%;
          width: 2px;
          height: 20px;
          background: #D8DEE4;
          transform: translateX(-50%);
        }

        .org-card {
          width: 160px;
          background: #FFFFFF;
          border: 1px solid #E7EAEE;
          border-radius: 12px;
          padding: 16px 12px;
          text-align: center;
          box-shadow: 0 1px 3px rgba(16, 24, 40, 0.06);
          transition: box-shadow 0.2s ease, transform 0.2s ease;
        }
        .org-card:hover {
          box-shadow: 0 8px 20px rgba(16, 24, 40, 0.1);
          transform: translateY(-2px);
        }
        .org-card-root {
          width: 180px;
          border-color: #2F6690;
          box-shadow: 0 4px 16px rgba(47, 102, 144, 0.18);
        }
        .org-card-avatar {
          width: 56px;
          height: 56px;
          margin: 0 auto 10px;
          border-radius: 50%;
          background: linear-gradient(135deg, #2F6690 0%, #4F8FC0 100%);
          color: #FFFFFF;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 18px;
          overflow: hidden;
        }
        .org-card-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .org-card-name {
          font-weight: 600;
          font-size: 14px;
          color: #122C3B;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .org-card-subtitle {
          font-size: 12px;
          color: #64748B;
          margin-top: 2px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
      `}</style>
    </>
  )
}

export default Organization
