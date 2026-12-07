import { useState, useEffect } from 'react'
import {
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Dropdown,
  DropdownDivider,
  DropdownItem,
  DropdownMenu,
  DropdownToggle,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from 'react-bootstrap'
import {
  BsBookmark,
  BsBookmarkCheck,
  BsChatFill,
  BsFlag,
  BsHeart,
  BsHeartFill,
  BsPencilSquare,
  BsPersonX,
  BsShare,
  BsSlashCircle,
  BsThreeDots,
  BsTrash,
  BsXCircle,
} from 'react-icons/bs'
import { PostService, PostData } from '@/services/PostService'
import { getCurrentUser } from 'aws-amplify/auth'
import { useProfile } from '@/hooks/useProfile'
import CommentSection from './CommentSection'
import { Link } from 'react-router-dom'

interface RealPostCardProps {
  post: PostData
  onDelete: (postId: string) => void
  onLike: (postId: string) => void
  onHide: (postId: string) => void
  onMuteAuthor: (authorId: string) => void
}

const RealPostCard = ({ post, onDelete, onLike, onHide, onMuteAuthor }: RealPostCardProps) => {
  const [liked, setLiked] = useState(false)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const { profile } = useProfile()

  // Get current user ID
  useEffect(() => {
    const getCurrentUserId = async () => {
      try {
        const user = await getCurrentUser()
        setCurrentUserId(user.userId)
      } catch (error) {
        console.error('Error getting current user:', error)
      }
    }
    getCurrentUserId()
  }, [])

  // Restore this post's real liked/saved state for the current user
  useEffect(() => {
    PostService.isLikedByCurrentUser(post.id).then(setLiked)
    PostService.isSavedByCurrentUser(post.id).then(setSaved)
  }, [post.id])

  // Determine which profile photo to use
  const getProfilePhotoUrl = () => {
    // If this is the current user's post, use their fresh profile photo
    if (currentUserId === post.authorId && profile?.profilePhotoUrl) {
      return profile.profilePhotoUrl
    }

    // Otherwise use the post's stored author photo
    if (post.authorProfilePhoto) {
      return post.authorProfilePhoto
    }

    // Fallback to generated avatar with consistent colors
    const initials = post.authorName
      .split(' ')
      .map(name => name.charAt(0))
      .join('')
      .substring(0, 2)
      .toUpperCase();

    // Generate a consistent color based on authorId
    const colors = [
      '6366f1', 'ef4444', '10b981', 'f59e0b', '8b5cf6',
      'ec4899', '06b6d4', '84cc16', 'f97316', '6b7280'
    ];

    const colorIndex = (post.authorId || '').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % colors.length;
    const backgroundColor = colors[colorIndex];

    return `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&background=${backgroundColor}&color=fff&size=64&font-size=0.6`
  }
  const [saved, setSaved] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showBlockModal, setShowBlockModal] = useState(false)
  const [isOwnPost, setIsOwnPost] = useState(false)
  const [commentCount, setCommentCount] = useState(post.comments || 0)
  const [linkCopied, setLinkCopied] = useState(false)

  useEffect(() => {
    const checkOwnership = async () => {
      try {
        const user = await getCurrentUser()
        setIsOwnPost(user.userId === post.authorId)
      } catch (error) {
        console.error('Error checking post ownership:', error)
      }
    }
    checkOwnership()
  }, [post.authorId])

  const handleLike = () => {
    setLiked(!liked)
    onLike(post.id)
  }

  const handleSave = async () => {
    const nowSaved = await PostService.toggleSavePost(post.id)
    setSaved(nowSaved)
  }

  const handleDelete = () => {
    onDelete(post.id)
    setShowDeleteModal(false)
  }

  const handleShare = async () => {
    const url = `${window.location.origin}/feed/home#post-${post.id}`
    try {
      await navigator.clipboard.writeText(url)
      setLinkCopied(true)
      setTimeout(() => setLinkCopied(false), 2500)
    } catch (error) {
      console.error('Error copying link:', error)
    }
  }

  const handleHide = async () => {
    await PostService.hidePost(post.id)
    onHide(post.id)
  }

  const handleUnfollow = async () => {
    await PostService.muteAuthor(post.authorId)
    onMuteAuthor(post.authorId)
  }

  const handleReport = async () => {
    await PostService.hidePost(post.id)
    onHide(post.id)
  }

  const handleBlock = async () => {
    try {
      const { getCurrentUser } = await import('aws-amplify/auth')
      const { removeConnection } = await import('@/services/ConnectionService')
      const user = await getCurrentUser()
      await removeConnection(user.userId, post.authorId)
      await PostService.muteAuthor(post.authorId)
      onMuteAuthor(post.authorId)
    } catch (error) {
      console.error('Error blocking author:', error)
    } finally {
      setShowBlockModal(false)
    }
  }

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))

    if (diffInMinutes < 1) return 'Just now'
    if (diffInMinutes < 60) return `${diffInMinutes}m`
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h`
    if (diffInMinutes < 10080) return `${Math.floor(diffInMinutes / 1440)}d`
    return date.toLocaleDateString()
  }

  const authorProfileLink = isOwnPost ? '/profile/feed' : `/feed/family/${post.authorId}`
  const authorLinkState = isOwnPost ? undefined : {
    friendProfile: { firstName: post.authorName, profilePhotoUrl: getProfilePhotoUrl() },
  }

  return (
    <>
      <Card id={`post-${post.id}`}>
        <CardHeader className="border-0 pb-0">
          <div className="d-flex align-items-center justify-content-between">
            <div className="d-flex align-items-center">
              <Link to={authorProfileLink} state={authorLinkState} className="avatar avatar-story me-2">
                <img
                  className="avatar-img rounded-circle"
                  src={getProfilePhotoUrl()}
                  alt={post.authorName}
                  onError={(e) => {
                    // Fallback to generated avatar if image fails to load
                    const target = e.target as HTMLImageElement

                    const initials = post.authorName
                      .split(' ')
                      .map(name => name.charAt(0))
                      .join('')
                      .substring(0, 2)
                      .toUpperCase();

                    const colors = [
                      '6366f1', 'ef4444', '10b981', 'f59e0b', '8b5cf6',
                      'ec4899', '06b6d4', '84cc16', 'f97316', '6b7280'
                    ];

                    const colorIndex = (post.authorId || '').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % colors.length;
                    const backgroundColor = colors[colorIndex];

                    const generatedAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&background=${backgroundColor}&color=fff&size=64&font-size=0.6`

                    if (target.src !== generatedAvatar) {
                      target.src = generatedAvatar
                    }
                  }}
                />
              </Link>
              <div>
                <div className="nav nav-divider">
                  <h6 className="nav-item card-title mb-0">
                    <Link to={authorProfileLink} state={authorLinkState} className="text-reset text-decoration-none">
                      {post.authorName}
                    </Link>
                    {post.feeling && <span className="fw-normal text-muted"> — feeling {post.feeling}</span>}
                  </h6>
                  <span className="nav-item small">{formatTimeAgo(post.createdAt)}</span>
                </div>
              </div>
            </div>
            <Dropdown className="ms-auto">
              <DropdownToggle
                as="a"
                className="text-secondary btn btn-secondary-soft-hover py-1 px-2 cursor-pointer"
                id="cardFeedAction"
                data-bs-toggle="dropdown"
                aria-expanded="false">
                <BsThreeDots />
              </DropdownToggle>
              <DropdownMenu className="dropdown-menu-end" aria-labelledby="cardFeedAction">
                {isOwnPost && (
                  <>
                    <DropdownItem onClick={() => setShowDeleteModal(true)}>
                      <BsTrash size={16} className="fa-fw pe-2" />
                      Delete post
                    </DropdownItem>
                    <DropdownDivider />
                  </>
                )}
                <DropdownItem onClick={handleSave}>
                  {saved ? <BsBookmarkCheck size={16} className="fa-fw pe-2" /> : <BsBookmark size={16} className="fa-fw pe-2" />}
                  {saved ? 'Unsave post' : 'Save post'}
                </DropdownItem>
                {!isOwnPost && (
                  <>
                    <DropdownItem onClick={handleUnfollow}>
                      <BsPersonX size={16} className="fa-fw pe-2" />
                      Unfollow {post.authorName.split(' ')[0]}
                    </DropdownItem>
                    <DropdownItem onClick={handleHide}>
                      <BsXCircle size={16} className="fa-fw pe-2" />
                      Hide post
                    </DropdownItem>
                    <DropdownItem onClick={() => setShowBlockModal(true)}>
                      <BsSlashCircle size={16} className="fa-fw pe-2" />
                      Block
                    </DropdownItem>
                    <DropdownDivider />
                    <DropdownItem onClick={handleReport}>
                      <BsFlag size={16} className="fa-fw pe-2" />
                      Report post
                    </DropdownItem>
                  </>
                )}
              </DropdownMenu>
            </Dropdown>
          </div>
        </CardHeader>

        <CardBody>
          {post.content && (
            <p className="mb-3">{post.content}</p>
          )}

          {post.videoUrls && post.videoUrls.length > 0 && (
            <div className="mb-3">
              {post.videoUrls.map((videoUrl, index) => (
                <video
                  key={index}
                  src={videoUrl}
                  controls
                  className="w-100 rounded mb-2"
                  onError={() => console.error('Video failed to load:', videoUrl)}
                />
              ))}
            </div>
          )}

          {post.imageUrls && post.imageUrls.length > 0 && (
            <div className="mb-3">
              {post.imageUrls.length === 1 ? (
                <img
                  src={post.imageUrls[0]}
                  className="card-img rounded"
                  alt="Post image"
                  onError={(e) => {
                    console.error('Image failed to load:', post.imageUrls[0])
                    const target = e.target as HTMLImageElement
                    target.style.display = 'none'
                  }}
                />
              ) : (
                <div className="row g-2">
                  {post.imageUrls.map((imageUrl, index) => (
                    <div key={index} className={`col-${post.imageUrls.length > 2 ? '6' : '12'}`}>
                      <img
                        src={imageUrl}
                        className="img-fluid rounded"
                        alt={`Post image ${index + 1}`}
                        style={{ aspectRatio: '1', objectFit: 'cover', width: '100%' }}
                        onError={(e) => {
                          console.error('Multi-image failed to load:', imageUrl)
                          const target = e.target as HTMLImageElement
                          target.style.display = 'none'
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </CardBody>

        <CardFooter className="py-3">
          <ul className="nav nav-fill nav-stack small">
            <li className="nav-item">
              <a className="nav-link mb-0 active cursor-pointer" onClick={handleLike}>
                {liked ? <BsHeartFill className="text-danger pe-1" /> : <BsHeart className="pe-1" />}
                Liked ({post.likes})
              </a>
            </li>
            <li className="nav-item">
              <a className="nav-link mb-0 cursor-pointer">
                <BsChatFill className="pe-1" />
                Comments ({commentCount})
              </a>
            </li>
            <li className="nav-item dropdown ms-sm-auto">
              <a className="nav-link mb-0 cursor-pointer" onClick={handleSave}>
                {saved ? <BsBookmarkCheck className="text-primary pe-1" /> : <BsBookmark className="pe-1" />}
                {saved ? 'Saved' : 'Save'}
              </a>
            </li>
            <li className="nav-item">
              <a className="nav-link mb-0 cursor-pointer" onClick={handleShare}>
                <BsShare className="pe-1" />
                {linkCopied ? 'Link copied!' : 'Share'}
              </a>
            </li>
          </ul>
        </CardFooter>

        {/* Comments Section */}
        <div className="px-3 pb-3">
          <CommentSection
            postId={post.id}
            initialCommentCount={commentCount}
            onCommentCountChange={setCommentCount}
          />
        </div>
      </Card>

      {/* Delete confirmation modal */}
      <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
        <ModalHeader closeButton>
          <h5 className="modal-title">Delete Post</h5>
        </ModalHeader>
        <ModalBody>
          <p>Are you sure you want to delete this post? This action cannot be undone.</p>
        </ModalBody>
        <ModalFooter>
          <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDelete}>
            Delete Post
          </Button>
        </ModalFooter>
      </Modal>

      {/* Block confirmation modal */}
      <Modal show={showBlockModal} onHide={() => setShowBlockModal(false)} centered>
        <ModalHeader closeButton>
          <h5 className="modal-title">Block {post.authorName.split(' ')[0]}?</h5>
        </ModalHeader>
        <ModalBody>
          <p>This will remove your connection with {post.authorName} and hide their posts from your feed.</p>
        </ModalBody>
        <ModalFooter>
          <Button variant="secondary" onClick={() => setShowBlockModal(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleBlock}>
            Block
          </Button>
        </ModalFooter>
      </Modal>
    </>
  )
}

export default RealPostCard
