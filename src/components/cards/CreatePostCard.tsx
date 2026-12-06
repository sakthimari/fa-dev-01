import {
  Card,
  Dropdown,
  DropdownDivider,
  DropdownItem,
  DropdownMenu,
  DropdownToggle,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  OverlayTrigger,
  Tooltip,
  Alert,
} from 'react-bootstrap'
import {
  BsBookmarkCheck,
  BsCalendar2EventFill,
  BsCameraReelsFill,
  BsEmojiSmileFill,
  BsEnvelope,
  BsImageFill,
  BsImages,
  BsPencilSquare,
  BsThreeDots,
} from 'react-icons/bs'
import useToggle from '@/hooks/useToggle'
import DropzoneFormInput from '../form/DropzoneFormInput'
import { PostService } from '@/services/PostService'
import { useState } from 'react'
import { useProfile } from '@/hooks/useProfile'

import avatar3 from '@/assets/images/avatar/03.jpg'
import { Link } from 'react-router-dom'

const CreatePostCard = () => {
  const { isTrue: isOpenPhoto, toggle: togglePhotoModel } = useToggle()

  // Post creation state
  const [postContent, setPostContent] = useState('')
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [isCreatingPost, setIsCreatingPost] = useState(false)
  const [postError, setPostError] = useState<string | null>(null)
  const [postSuccess, setPostSuccess] = useState(false)

  const { profile } = useProfile()

  // Handle file upload from dropzone
  const handleFileUpload = (files: File[]) => {
    setSelectedFiles(files)
  }

  // Handle post creation
  const handleCreatePost = async () => {
    if (!postContent.trim() && selectedFiles.length === 0) {
      setPostError('Please add some content or select images to post.')
      return
    }

    setIsCreatingPost(true)
    setPostError(null)

    try {
      await PostService.createPost({
        content: postContent.trim(),
        images: selectedFiles
      })

      // Success - reset form and close modal
      setPostContent('')
      setSelectedFiles([])
      setPostSuccess(true)
      togglePhotoModel()

      // Emit event to refresh the feed
      window.dispatchEvent(new CustomEvent('postCreated'))

      // Hide success message after 3 seconds
      setTimeout(() => setPostSuccess(false), 3000)
    } catch (error) {
      console.error('Error creating post:', error)
      setPostError(error instanceof Error ? error.message : 'Failed to create post. Please try again.')
    } finally {
      setIsCreatingPost(false)
    }
  }
  return (
    <>
      <Card className="card-body">
        <div className="d-flex mb-3">
          <div className="avatar avatar-xs me-2">
            <span role="button">
              <img
                className="avatar-img rounded-circle"
                src={profile?.profilePhotoUrl || avatar3}
                alt="Profile"
                onError={(e) => {
                  // Fallback to default avatar if image fails to load
                  const target = e.target as HTMLImageElement
                  if (target.src !== avatar3) {
                    target.src = avatar3
                  }
                }}
              />
            </span>
          </div>

          <form className="w-100">
            <textarea className="form-control pe-4 border-0" rows={2} data-autoresize placeholder="Share your thoughts..." defaultValue={''} />
          </form>
        </div>

        <ul className="nav nav-pills nav-stack small fw-normal">
          <li className="nav-item">
            <a className="nav-link bg-light py-1 px-2 mb-0" onClick={togglePhotoModel} role="button">
              <BsImageFill size={20} className="text-success pe-2" />
              Photo
            </a>
          </li>
          <li className="nav-item">
            <OverlayTrigger overlay={<Tooltip>Video posts are coming soon</Tooltip>}>
              <span className="nav-link bg-light py-1 px-2 mb-0 text-muted" style={{ cursor: 'not-allowed' }}>
                <BsCameraReelsFill size={20} className="pe-2" />
                Video
              </span>
            </OverlayTrigger>
          </li>
          <li className="nav-item">
            <Link className="nav-link bg-light py-1 px-2 mb-0" to="/profile/events">
              <BsCalendar2EventFill size={20} className="text-danger pe-2" />
              Event
            </Link>
          </li>
          <li className="nav-item">
            <OverlayTrigger overlay={<Tooltip>Feeling/Activity posts are coming soon</Tooltip>}>
              <span className="nav-link bg-light py-1 px-2 mb-0 text-muted" style={{ cursor: 'not-allowed' }}>
                <BsEmojiSmileFill size={20} className="pe-2" />
                Feeling /Activity
              </span>
            </OverlayTrigger>
          </li>
          <Dropdown drop="start" className="nav-item ms-lg-auto">
            <DropdownToggle
              as="a"
              className="nav-link bg-light py-1 px-2 mb-0 content-none"
              id="feedActionShare"
              data-bs-toggle="dropdown"
              aria-expanded="false">
              <BsThreeDots />
            </DropdownToggle>

            <DropdownMenu className="dropdown-menu-end" aria-labelledby="feedActionShare">
              <li>
                <DropdownItem>

                  <BsEnvelope size={21} className="fa-fw pe-2" />
                  Create a poll
                </DropdownItem>
              </li>
              <li>
                <DropdownItem>

                  <BsBookmarkCheck size={21} className="fa-fw pe-2" />
                  Ask a question
                </DropdownItem>
              </li>
              <li>
                <DropdownDivider />
              </li>
              <li>
                <DropdownItem>

                  <BsPencilSquare size={21} className="fa-fw pe-2" />
                  Help
                </DropdownItem>
              </li>
            </DropdownMenu>
          </Dropdown>
        </ul>
      </Card>

      {postSuccess && (
        <Alert variant="success" className="mb-3">
          Post created successfully!
        </Alert>
      )}

      {/* photo */}
      <Modal
        show={isOpenPhoto}
        onHide={togglePhotoModel}
        centered
        className="fade"
        id="feedActionPhoto"
        tabIndex={-1}
        aria-labelledby="feedActionPhotoLabel"
        aria-hidden="true">
        <ModalHeader closeButton>
          <h5 className="modal-title" id="feedActionPhotoLabel">
            Add post photo
          </h5>
        </ModalHeader>
        <ModalBody>
          {postError && (
            <Alert variant="danger" dismissible onClose={() => setPostError(null)}>
              {postError}
            </Alert>
          )}

          <div className="d-flex mb-3">
            <div className="avatar avatar-xs me-2">
              <img
                className="avatar-img rounded-circle"
                src={profile?.profilePhotoUrl || avatar3}
                alt="Profile"
              />
            </div>
            <div className="w-100">
              <textarea
                className="form-control pe-4 fs-3 lh-1 border-0"
                rows={3}
                placeholder="Share your thoughts..."
                value={postContent}
                onChange={(e) => setPostContent(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="form-label">Upload attachment</label>
            <DropzoneFormInput
              icon={BsImages}
              showPreview
              text="Drag here or click to upload photo."
              onFileUpload={handleFileUpload}
            />
          </div>
        </ModalBody>
        <ModalFooter>
          <button
            type="button"
            className="btn btn-danger-soft me-2"
            onClick={togglePhotoModel}
            disabled={isCreatingPost}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-success-soft"
            onClick={handleCreatePost}
            disabled={isCreatingPost || (!postContent.trim() && selectedFiles.length === 0)}
          >
            {isCreatingPost ? 'Posting...' : 'Post'}
          </button>
        </ModalFooter>
      </Modal>
    </>
  )
}
export default CreatePostCard
