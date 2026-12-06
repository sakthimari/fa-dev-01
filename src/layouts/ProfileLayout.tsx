import { lazy, Suspense, useEffect, useState } from "react"
import EmailInvitations from '../components/EmailInvitations';
import { ProfileService } from '@/services/ProfileService';
import { PostService } from '@/services/PostService';
import { useAuth } from '@/context/AuthProvider';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '@/../amplify/data/resource';

const client = generateClient<Schema>();

const TopHeader = lazy(() => import("@/components/layout/TopHeader"))
import GlightBox from '@/components/GlightBox'
import { useProfile } from '@/hooks/useProfile'
import { getImageUrl } from '@/utils/imageUtils'
import type { ChildrenType } from '@/types/component'
import clsx from 'clsx'
import {
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  CardTitle,
  Col,
  Container,
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownToggle,
  Row,
} from 'react-bootstrap'
import {
  BsBookmark,
  BsBriefcase,
  BsCalendar2Plus,
  BsCalendarDate,
  BsChatLeftText,
  BsEnvelope,
  BsFileEarmarkPdf,
  BsGear,
  BsGeoAlt,
  BsHeart,
  BsLock,
  BsPatchCheckFill,
  BsPencilFill,
  BsPersonX,
  BsThreeDots,
} from 'react-icons/bs'
import { FaPlus } from 'react-icons/fa6'

import { PROFILE_MENU_ITEMS } from '@/assets/data/menu-items'

import avatar7 from '@/assets/images/avatar/07.jpg'
import background5 from '@/assets/images/bg/05.jpg'

import { experienceData } from "@/assets/data/layout"
import { Link, useLocation } from "react-router-dom"
import FallbackLoading from "@/components/FallbackLoading"
import Preloader from "@/components/Preloader"

const Experience = () => {
  return (
    <Card>
      <CardHeader className="d-flex justify-content-between border-0">
        <h5 className="card-title">Experience</h5>
        <Button variant="primary-soft" size="sm">
          
          <FaPlus />
        </Button>
      </CardHeader>
      <CardBody className="position-relative pt-0">
        {experienceData.map((experience, idx) => (
          <div className="d-flex" key={idx}>
            <div className="avatar me-3">
              <span role="button">
                
                <img className="avatar-img rounded-circle" src={experience.logo} alt="" />
              </span>
            </div>
            <div>
              <h6 className="card-title mb-0">
                <Link to=""> {experience.title} </Link>
              </h6>
              <p className="small">
                {experience.description}
                <Link className="btn btn-primary-soft btn-xs ms-2" to="">
                  Edit
                </Link>
              </p>
            </div>
          </div>
        ))}
      </CardBody>
    </Card>
  )
}

const Photos = () => {
  const [userPhotos, setUserPhotos] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Load user's uploaded photos
  useEffect(() => {
    const loadUserPhotos = async () => {
      try {
        setLoading(true);
        const photos = await PostService.getUserPhotos();
        console.log('Loaded user post photos:', photos);
        setUserPhotos(photos);
      } catch (error) {
        console.error('Error loading user photos:', error);
        setUserPhotos([]);
      } finally {
        setLoading(false);
      }
    };
    
    loadUserPhotos();
  }, []);
  
  // Function to trigger the gallery showing all photos
  const handleSeeAllPhotos = () => {
    // Trigger the first photo which will open the gallery with all photos
    const firstPhotoLink = document.querySelector('[data-gallery="user-photos-popup"]') as HTMLElement;
    if (firstPhotoLink) {
      firstPhotoLink.click();
    }
  };

  // Show loading state
  if (loading) {
    return (
      <Card>
        <CardHeader className="d-sm-flex justify-content-between border-0">
          <CardTitle>Photos</CardTitle>
        </CardHeader>
        <CardBody className="position-relative pt-0">
          <p className="text-muted">Loading photos...</p>
        </CardBody>
      </Card>
    );
  }

  // Show empty state if no photos
  if (userPhotos.length === 0) {
    return (
      <Card>
        <CardHeader className="d-sm-flex justify-content-between border-0">
          <CardTitle>Photos</CardTitle>
        </CardHeader>
        <CardBody className="position-relative pt-0">
          <p className="text-muted">No photos uploaded yet.</p>
        </CardBody>
      </Card>
    );
  }

  // Get photos to display in grid (up to 5 visible photos)
  const displayPhotos = userPhotos.slice(0, 5);
  const remainingPhotos = userPhotos.slice(5);

  return (
    <Card>
      <CardHeader className="d-sm-flex justify-content-between border-0">
        <CardTitle>Photos</CardTitle>
        {userPhotos.length > 0 && (
          <Button variant="primary-soft" size="sm" onClick={handleSeeAllPhotos}>
            See all photos ({userPhotos.length})
          </Button>
        )}
      </CardHeader>
      <CardBody className="position-relative pt-0">
        <Row className="g-2">
          {displayPhotos.map((photoUrl, index) => {
            // Layout pattern: first 2 photos are bigger (col-6), next 3 are smaller (col-4)
            const colSize = index < 2 ? 6 : 4;
            
            return (
              <Col xs={colSize} key={`photo-${index}`}>
                <GlightBox href={photoUrl} data-gallery="user-photos-popup">
                  <img 
                    className="rounded img-fluid" 
                    src={photoUrl} 
                    alt={`User photo ${index + 1}`}
                    style={{ 
                      width: '100%', 
                      height: index < 2 ? '120px' : '80px',
                      objectFit: 'cover' 
                    }}
                  />
                </GlightBox>
              </Col>
            );
          })}
          
          {/* Hidden links for additional photos that aren't displayed in the grid */}
          {/* These will be part of the gallery but not visible in the layout */}
          {remainingPhotos.length > 0 && (
            <div style={{ display: 'none' }}>
              {remainingPhotos.map((photoUrl, index) => (
                <GlightBox key={`hidden-${index}`} href={photoUrl} data-gallery="user-photos-popup">
                  <img src={photoUrl} alt={`Hidden user photo ${index + 6}`} />
                </GlightBox>
              ))}
            </div>
          )}
        </Row>
      </CardBody>
    </Card>
  )
}

const Friends = () => {
  const { user } = useAuth();
  const [connections, setConnections] = useState<any[]>([]);
  const [friendsCount, setFriendsCount] = useState(0);
  const [profiles, setProfiles] = useState<Record<string, any>>({});
  const [mutualConnectionsMap, setMutualConnectionsMap] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  // Function to calculate mutual connections between current user and a friend
  const calculateMutualConnections = async (friendId: string): Promise<number> => {
    try {
      if (!user?.userId) return 0;
      
      const { getConnections } = await import('../services/ConnectionService');
      
      // Get current user's connections
      const userConnections = await getConnections(user.userId);
      const userFriendIds = userConnections.map(conn => conn.friendId);
      
      // Get friend's connections
      const friendConnections = await getConnections(friendId);
      const friendFriendIds = friendConnections.map(conn => conn.friendId);
      
      // Find mutual connections (excluding the current user and the friend themselves)
      const mutualFriends = userFriendIds.filter(id => 
        friendFriendIds.includes(id) && 
        id !== user.userId && 
        id !== friendId
      );
      
      return mutualFriends.length;
    } catch (error) {
      console.error('Error calculating mutual connections:', error);
      return 0;
    }
  };

  useEffect(() => {

    async function fetchConnections() {
      if (!user?.userId) {
        return;
      }
      
      setLoading(true);

      try {
        // PERFORMANCE FIX: Only check for self-connections for current user (not all connections)
        console.log('Checking for user self-connections...');
        const userSelfConnections = await client.models.Connections.list({
          filter: { 
            inviterId: { eq: user.userId },
            friendId: { eq: user.userId }
          }
        });
        
        console.log('User self-connections found:', userSelfConnections.data.length);

        // alert(`User self-connections found: ${userSelfConnections.data.length}`);

        if (userSelfConnections.data.length > 0) {
          console.log('User self-connections:', userSelfConnections.data);
          // Delete them
          for (const selfConn of userSelfConnections.data) {
            try {
              await client.models.Connections.delete({ id: selfConn.id });
              console.log('Deleted self-connection:', selfConn.id);
            } catch (error) {
              console.error('Error deleting self-connection:', error);
            }
          }
        }

        // Import ConnectionService dynamically to avoid circular imports
        const { getConnections } = await import('../services/ConnectionService');
        const rawConnections = await getConnections(user.userId);      
        
        console.log('Current user.userId:', user.userId);
        console.log('Raw connections from service:', rawConnections.length);
        
        // CRITICAL: Double-check filtering with string conversion to handle type mismatches
        const safeFriends = rawConnections.filter(conn => {
          const currentUserId = String(user.userId);
          const friendId = String(conn.friendId);
          const isSafe = friendId !== currentUserId;
          
          if (!isSafe) {
            console.warn('BLOCKED: Found user as their own friend:', {
              currentUserId,
              friendId,
              connection: conn
            });
          }
          
          return isSafe;
        });
        
        console.log('Safe friends after final filter:', safeFriends.length);
        console.log('Safe friends:', safeFriends.map(conn => ({
          id: conn.id,
          friendId: String(conn.friendId),
          currentUser: String(user.userId)
        })));
        
        // Set the filtered connections and count
        setConnections(safeFriends);
        setFriendsCount(safeFriends.length); 
        
        // Fetch profiles for all friends
        const profilePromises = safeFriends.map(async (conn: any) => {
          console.log('Fetching profile for friend ID:', conn.friendId);

          // alert(`Fetching profile for friend ID: ${conn.friendId}`);
          
          // Try getProfileById first
          let friendProfile = await ProfileService.getProfileByCognitoUserId(conn.friendId);

          // alert(`Friend profile found: ${JSON.stringify(friendProfile)}`);

          if (!friendProfile) {


            console.log('Profile not found by ID, trying to find by owner...');

            // Fallback: try to find profile where owner matches the friendId (if it's a Cognito user ID)
            try {


                          const { data: profiles } = await client.models.UserProfile.list({
                            filter: { cognitoUserId: { eq: conn.friendId } }
                          });

                          console.log('Profiles found by owner for', conn.friendId, ':', profiles);

                          if (profiles && profiles.length > 0) {
                            const rawProfile = profiles[0];
                            console.log('Found profile by owner:', rawProfile);


                          
                            
                            // Generate image URLs for the fallback profile (same as ProfileService does)
                            let profilePhotoUrl = rawProfile.profilePhotoUrl || '';
                            let coverPhotoUrl = rawProfile.coverPhotoUrl || '';

                            if (rawProfile.profilePhotoKey) {
                              try {
                                const { getImageUrl } = await import('@/utils/imageUtils');
                                const freshProfileUrl = await getImageUrl(rawProfile.profilePhotoKey);
                                if (freshProfileUrl) {
                                  profilePhotoUrl = freshProfileUrl;
                                }
                              } catch (error) {
                                console.error('Error generating profile photo URL:', error);
                              }
                            }

                            if (rawProfile.coverPhotoKey) {
                              try {
                                const { getImageUrl } = await import('@/utils/imageUtils');
                                const freshCoverUrl = await getImageUrl(rawProfile.coverPhotoKey);
                                if (freshCoverUrl) {
                                  coverPhotoUrl = freshCoverUrl;
                                }
                              } catch (error) {
                                console.error('Error generating cover photo URL:', error);
                              }
                            }

                            friendProfile = {
                              ...rawProfile,
                              profilePhotoUrl,
                              coverPhotoUrl,
                            };
                          } else {
                            // Last fallback: try to find invitation info to get friend details
                            console.log('No profile found by owner either, looking for invitation info...');
                            
                            try {
                              // Try multiple approaches to find invitation info
                              let relatedInvitation = null;
                              
                              // First: try to find invitation where this user was the inviter
                              const { data: sentInvitations } = await client.models.Invitation.list({
                                filter: { 
                                  inviterId: { eq: conn.friendId }
                                }
                              });
                              
                              // Second: try to find invitation where this user was invited (by current user)
                              const { data: receivedInvitations } = await client.models.Invitation.list({
                                filter: { 
                                  inviterId: { eq: user.userId }
                                }
                              });
                              
                              // Try to find the related invitation
                              relatedInvitation = sentInvitations?.[0] || 
                                                receivedInvitations?.find(inv => inv.recipientEmail) ||
                                                null;
                              
                              if (relatedInvitation) {
                                // Use invitation data to create friend profile
                                const inviterName = relatedInvitation.inviterName || 'Friend';
                                const nameParts = inviterName.split(' ');
                                
                                // Handle profile photo URL - try to generate proper URL if it's a key
                                let profilePhotoUrl = '';
                                if (relatedInvitation.inviterAvatar) {
                                  try {
                                    // Check if it's already a URL or if it's a storage key
                                    if (relatedInvitation.inviterAvatar.startsWith('http')) {
                                      profilePhotoUrl = relatedInvitation.inviterAvatar;
                                    } else {
                                      // It might be a storage key, try to generate URL
                                      const { getImageUrl } = await import('@/utils/imageUtils');
                                      const generatedUrl = await getImageUrl(relatedInvitation.inviterAvatar);
                                      profilePhotoUrl = generatedUrl || '';
                                    }
                                  } catch (error) {
                                    console.error('Error processing inviter avatar:', error);
                                    profilePhotoUrl = '';
                                  }
                                }
                                
                                friendProfile = {
                                  id: conn.friendId,
                                  firstName: nameParts[0] || 'Friend',
                                  lastName: nameParts.slice(1).join(' ') || '',
                                  email: relatedInvitation.recipientEmail || '',
                                  profilePhotoUrl: profilePhotoUrl,
                                  coverPhotoUrl: '',
                                  // Add minimal required fields
                                  phone: null,
                                  cognitoUserSub: null,
                                  cognitoIdentityId: null,
                                  cognitoUserId: null,
                                  birthday: null,
                                  gender: null,
                                  bio: null,
                                  location: null,
                                  website: null,
                                  profession: null,
                                  company: null,
                                  profilePhotoKey: relatedInvitation.inviterAvatar || null,
                                  coverPhotoKey: null,
                                  joinDate: null,
                                  lastActiveAt: null,
                                  isActive: true,
                                  displayName: null,
                                  owner: conn.friendId,
                                  createdAt: new Date().toISOString(),
                                  updatedAt: new Date().toISOString(),
                                } as any;
                                console.log('Created profile from invitation:', friendProfile);
                              } else {
                                // Final fallback: create a basic placeholder
                                friendProfile = {
                                  id: conn.friendId,
                                  firstName: 'Friend',
                                  lastName: '',
                                  email: '',
                                  profilePhotoUrl: '',
                                  coverPhotoUrl: '',
                                } as any;
                              }
                            } catch (invError) {
                              console.error('Error fetching invitation info:', invError);
                              // Emergency fallback
                              friendProfile = {
                                id: conn.friendId,
                                firstName: 'Friend',
                                lastName: '',
                                email: '',
                                profilePhotoUrl: '',
                                coverPhotoUrl: '',
                              } as any;
                            }
                          }
                        } catch (error) {
                          console.error('Error finding profile by owner:', error);
                        }
          }
          

          console.log('Final friend profile for', conn.friendId, ':', friendProfile);

          return friendProfile;
        });


        const profileResults = await Promise.all(profilePromises);
        console.log('Profile results:', profileResults);
        
        const profileMap: Record<string, any> = {};
        profileResults.forEach((friendProfile: any, index) => {
          if (friendProfile) {
            const conn = safeFriends[index];
            // Use the connection's friendId as the key, regardless of the actual profile ID
            profileMap[conn.friendId] = friendProfile;
            console.log('Added profile to map:', conn.friendId, friendProfile);
          } else {
            console.log('No profile found for connection:', safeFriends[index]);
          }
        });
        setProfiles(profileMap);
        console.log('Final profile map:', profileMap);
        
        // Calculate mutual connections for each friend
        const mutualConnectionsPromises = safeFriends.map(async (conn) => {
          const mutualCount = await calculateMutualConnections(conn.friendId);
          return { friendId: conn.friendId, mutualCount };
        });
        
        const mutualConnectionsResults = await Promise.all(mutualConnectionsPromises);
        const mutualConnectionsData: Record<string, number> = {};
        mutualConnectionsResults.forEach(result => {
          mutualConnectionsData[result.friendId] = result.mutualCount;
        });
        
        setMutualConnectionsMap(mutualConnectionsData);
        console.log('Mutual connections map:', mutualConnectionsData);
      } catch (error) {
        console.error('Error fetching connections:', error);
      }
      setLoading(false);
    }
    
    fetchConnections();
  }, [user?.userId]);

  return (
    <Card>
      <CardHeader className="d-sm-flex justify-content-between align-items-center border-0">
        <CardTitle>
          Friends {friendsCount > 0 && <span className="badge bg-secondary ms-2">{friendsCount}</span>}
        </CardTitle>
        <Button variant="primary-soft" size="sm">
          See all friends
        </Button>
      </CardHeader>
      <CardBody className="position-relative pt-0">
        {loading ? (
          <p className="text-muted">Loading friends...</p>
        ) : friendsCount === 0 ? (
          <div>
            <p className="text-muted">No friends yet. Invite friends to connect!</p>
          </div>
        ) : (
          <div>
            <p className="small text-muted mb-3">Found {friendsCount} friends</p>
            <Row className="g-3">
              {connections
                .slice(0, 4)
                .map((conn) => {
                const friendProfile = profiles[conn.friendId];
                console.log('Rendering connection:', conn.id, 'Friend profile:', friendProfile);
                
                if (!friendProfile) {
                  return (
                    <Col xs={6} key={conn.id}>
                      <Card className="text-center h-100">
                        <CardBody className="p-3">
                          <p className="text-muted">Profile not found for {conn.friendId}</p>
                        </CardBody>
                      </Card>
                    </Col>
                  );
                }
                
                const fullName = [friendProfile.firstName, friendProfile.lastName]
                  .filter(Boolean).join(' ') || 'Friend';
                const mutualConnections = mutualConnectionsMap[conn.friendId] || 0; // Use actual mutual connections
                
                return (
                  <Col xs={6} key={conn.id}>
                    <Card className="text-center h-100">
                      <CardBody className="p-3">
                        <div className="avatar avatar-lg mx-auto mb-2">
                          <img
                            className="avatar-img rounded-circle"
                            src={friendProfile.profilePhotoUrl || avatar7}
                            alt={fullName}
                            style={{ width: '64px', height: '64px', objectFit: 'cover' }}
                          />
                        </div>
                        <h6 className="card-title mb-1">{fullName}</h6>
                        <p className="small text-muted mb-2">
                          {mutualConnections} mutual connections
                        </p>
                        <div className="d-flex gap-1 justify-content-center">
                          <Button variant="primary-soft" size="sm" className="flex-fill">
                            <BsChatLeftText size={14} />
                          </Button>
                          <Button variant="danger-soft" size="sm" className="flex-fill">
                            <BsPersonX size={14} />
                          </Button>
                        </div>
                      </CardBody>
                    </Card>
                  </Col>
                );
              })}
            </Row>
          </div>
        )}
      </CardBody>
    </Card>
  )
}


const ProfileLayout = ({ children }: ChildrenType) => {
  const { pathname } = useLocation()
  const { profile, refreshProfile } = useProfile()
  const { user } = useAuth()
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null)
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null)
  const [connectionsCount, setConnectionsCount] = useState<number | null>(null)

  // Keep the Connections nav badge in sync with the real connection count
  useEffect(() => {
    if (!user?.userId) return
    let cancelled = false

    const loadConnectionsCount = async () => {
      try {
        const { getConnections } = await import('../services/ConnectionService')
        const connections = await getConnections(user.userId)
        if (!cancelled) setConnectionsCount(connections.length)
      } catch (error) {
        console.error('Error loading connections count:', error)
      }
    }

    loadConnectionsCount()
    return () => {
      cancelled = true
    }
  }, [user?.userId])

  // Refresh profile data when ProfileLayout mounts to ensure latest data
  useEffect(() => {
    refreshProfile()
  }, [refreshProfile])

  // Format join date for display
  const formatJoinDate = (joinDate: string | undefined) => {
    if (!joinDate) return 'Joined recently'
    
    try {
      const date = new Date(joinDate)
      return `Joined on ${date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })}`
    } catch (error) {
      return 'Joined recently'
    }
  }

  // Load image URLs when profile data changes
  useEffect(() => {
    const loadImageUrls = async () => {
      console.log('Loading image URLs...', { 
        profilePhotoKey: profile?.profilePhotoKey, 
        coverPhotoKey: profile?.coverPhotoKey 
      })
      
      if (profile?.profilePhotoKey) {
        const profileUrl = await getImageUrl(profile.profilePhotoKey)
        console.log('Profile image URL:', profileUrl)
        setProfileImageUrl(profileUrl)
      }
      if (profile?.coverPhotoKey) {
        const coverUrl = await getImageUrl(profile.coverPhotoKey)
        console.log('Cover image URL:', coverUrl)
        setCoverImageUrl(coverUrl)
      }
    }
    
    loadImageUrls()
  }, [profile?.profilePhotoKey, profile?.coverPhotoKey])

  return (
    <>
      <Suspense fallback={<Preloader/>}>
        <TopHeader />
      </Suspense>

      <main>
        <Container>
          <Row className="g-4">
            <Col lg={8} className="vstack gap-4">
              <Card>
                <div
                  className="h-200px rounded-top"
                  style={{
                    backgroundImage: `url(${coverImageUrl || background5})`,
                    backgroundPosition: 'center',
                    backgroundSize: 'cover',
                    backgroundRepeat: 'no-repeat',
                  }}
                />
                <CardBody className="py-0">
                  <div className="d-sm-flex align-items-start text-center text-sm-start">
                    <div>
                      <div className="avatar avatar-xxl mt-n5 mb-3">
                        <img 
                          className="avatar-img rounded-circle border border-white border-3" 
                          src={profileImageUrl || avatar7} 
                          alt="avatar" 
                        />
                      </div>
                    </div>
                    <div className="ms-sm-4 mt-sm-3">
                      <h1 className="mb-0 h5">
                        {profile?.firstName && profile?.lastName 
                          ? `${profile.firstName} ${profile.lastName}` 
                          : profile?.firstName || 'User'
                        } <BsPatchCheckFill className="text-success small" />
                      </h1>
                      <p>{profile?.email || '250 connections'}</p>
                    </div>
                    <div className="d-flex mt-3 justify-content-center ms-sm-auto">
                      <Button 
                        variant="danger-soft" 
                        className="me-2" 
                        type="button"
                        as="a"
                        href="/profile/edit"
                      >
                        
                        <BsPencilFill size={19} className="pe-1" /> Edit profile
                      </Button>
                      <Dropdown>
                        <DropdownToggle
                          as="a"
                          className="icon-md btn btn-light content-none"
                          type="button"
                          id="profileAction2"
                          data-bs-toggle="dropdown"
                          aria-expanded="false">
                          <span>
                            
                            <BsThreeDots />
                          </span>
                        </DropdownToggle>
                        <DropdownMenu className="dropdown-menu-end" aria-labelledby="profileAction2">
                          <li>
                            <DropdownItem>
                              
                              <BsBookmark size={22} className="fa-fw pe-2" />
                              Share profile in a message
                            </DropdownItem>
                          </li>
                          <li>
                            <DropdownItem>
                              
                              <BsFileEarmarkPdf size={22} className="fa-fw pe-2" />
                              Save your profile to PDF
                            </DropdownItem>
                          </li>
                          <li>
                            <DropdownItem>
                              
                              <BsLock size={22} className="fa-fw pe-2" />
                              Lock profile
                            </DropdownItem>
                          </li>
                          <li>
                            <hr className="dropdown-divider" />
                          </li>
                          <li>
                            <DropdownItem>
                              
                              <BsGear size={22} className="fa-fw pe-2" />
                              Profile settings
                            </DropdownItem>
                          </li>
                        </DropdownMenu>
                      </Dropdown>
                    </div>
                  </div>
                  <ul className="list-inline mb-0 text-center text-sm-start mt-3 mt-sm-0">
                    {profile?.profession && (
                      <li className="list-inline-item">
                        <BsBriefcase className="me-1" /> {profile.profession}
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
                    {PROFILE_MENU_ITEMS.map((item, idx) => {
                      const badgeText = item.key === 'profile-connections'
                        ? (connectionsCount !== null ? String(connectionsCount) : null)
                        : item.badge?.text

                      return (
                        <li className="nav-item" key={idx}>
                          <Link className={clsx('nav-link', { active: pathname === item.url })} to={item.url ?? ''}>
                            {item.label} {badgeText && <span className="badge bg-success bg-opacity-10 text-success small"> {badgeText}</span>}
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                </CardFooter>
              </Card>
              <Suspense fallback={<FallbackLoading/>}> {children}</Suspense>
            </Col>
            <Col lg={4}>
              <Row className="g-4">
                <Col md={6} lg={12}>
                  <Card>
                    <CardHeader className="border-0 pb-0">
                      <CardTitle>About</CardTitle>
                    </CardHeader>
                    <CardBody className="position-relative pt-0">
                      <p>{profile?.bio || "He moonlights difficult engrossed it, sportsmen. Interested has all Devonshire difficulty gay assistance joy."}</p>
                      <ul className="list-unstyled mt-3 mb-0">
                        {profile?.birthday && (
                          <li className="mb-2">
                            
                            <BsCalendarDate size={18} className="fa-fw pe-1" /> Born: <strong> {profile.birthday} </strong>
                            <Link className="btn btn-primary-soft btn-xs ms-2" to="/profile/edit">
                              Edit
                            </Link>
                          </li>
                        )}
                        {profile?.gender && (
                          <li className="mb-2">
                            
                            <BsHeart size={18} className="fa-fw pe-1" /> Gender: <strong> {profile.gender} </strong>
                            <Link className="btn btn-primary-soft btn-xs ms-2" to="/profile/edit">
                              Edit
                            </Link>
                          </li>
                        )}
                        {profile?.email && (
                          <li className="mb-2">
                            
                            <BsEnvelope size={18} className="fa-fw pe-1" /> Email: <strong> {profile.email} </strong>
                            <Link className="btn btn-primary-soft btn-xs ms-2" to="/profile/edit">
                              Edit
                            </Link>
                          </li>
                        )}
                        {profile?.joinDate && (
                          <li>
                            
                            <BsCalendar2Plus size={18} className="fa-fw pe-1" /> {formatJoinDate(profile.joinDate)}
                          </li>
                        )}
                      </ul>
                    </CardBody>
                  </Card>
                </Col>
                <Col md={6} lg={12}>
                  <Friends />
                </Col>              
                <Col md={6} lg={12}>
                  <Photos />
                </Col>
                  <Col md={6} lg={12}>
                  <Experience />
                </Col>
               
              </Row>
            </Col>
          </Row>
        </Container>
      </main>
    </>
  )
}
export default ProfileLayout