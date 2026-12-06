import {
  Card,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  Alert,
} from 'react-bootstrap'
import {
  BsCalendar2EventFill,
  BsCameraReelsFill,
  BsEmojiSmileFill,
  BsImageFill,
  BsImages,
} from 'react-icons/bs'
import useToggle from '@/hooks/useToggle'
import DropzoneFormInput from '../form/DropzoneFormInput'
import { PostService } from '@/services/PostService'
import { useState } from 'react'
import { useProfile } from '@/hooks/useProfile'

import avatar3 from '@/assets/images/avatar/03.jpg'
import { Link } from 'react-router-dom'

const FEELING_OPTIONS = [
  { emoji: '😊', label: 'Happy' },
  { emoji: '😢', label: 'Sad' },
  { emoji: '😍', label: 'Loved' },
  { emoji: '😴', label: 'Tired' },
  { emoji: '🎉', label: 'Celebrating' },
  { emoji: '🙏', label: 'Grateful' },
  { emoji: '😋', label: 'Hungry' },
  { emoji: '💪', label: 'Motivated' },
]

const CreatePostCard = () => {
  const { isTrue: isOpenPhoto, toggle: togglePhotoModel } = useToggle()
  const { isTrue: isOpenVideo, toggle: toggleVideoModel } = useToggle()
  const { isTrue: isOpenFeeling, toggle: toggleFeelingModel } = useToggle()

  // Shared post creation status
  const [isCreatingPost, setIsCreatingPost] = useState(false)
  const [postError, setPostError] = useState<string | null>(null)
  const [postSuccess, setPostSuccess] = useState(false)

  // Photo modal state
  const [postContent, setPostContent] = useState('')
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])

  // Video modal state
  const [videoContent, setVideoContent] = useState('')
  const [selectedVideoFiles, setSelectedVideoFiles] = useState<File[]>([])

  // Feeling/Activity modal state
  const [feelingContent, setFeelingContent] = useState('')
  const [selectedFeeling, setSelectedFeeling] = useState<string | null>(null)

  const { profile } = useProfile()

  const onPostCreated = (closeModal: () => void) => {
    setPostSuccess(true)
    closeModal()
    window.dispatchEvent(new CustomEvent('postCreated'))
    setTimeout(() => setPostSuccess(false), 3000)
  }

  // Handle photo post creation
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

      setPostContent('')
      setSelectedFiles([])
      onPostCreated(togglePhotoModel)
    } catch (error) {
      console.error('Error creating post:', error)
      setPostError(error instanceof Error ? error.message : 'Failed to create post. Please try again.')
    } finally {
      setIsCreatingPost(false)
    }
  }

  // Handle video post creation
  const handleCreateVideoPost = async () => {
    if (selectedVideoFiles.length === 0) {
      setPostError('Please select a video to post.')
      return
    }

    setIsCreatingPost(true)
    setPostError(null)

    try {
      await PostService.createPost({
        content: videoContent.trim(),
        videos: selectedVideoFiles
      })

      setVideoContent('')
      setSelectedVideoFiles([])
      onPostCreated(toggleVideoModel)
    } catch (error) {
      console.error('Error creating video post:', error)
      setPostError(error instanceof Error ? error.message : 'Failed to create post. Please try again.')
    } finally {
      setIsCreatingPost(false)
    }
  }

  // Handle feeling/activity post creation
  const handleCreateFeelingPost = async () => {
    if (!feelingContent.trim() && !selectedFeeling) {
      setPostError('Please add some content or pick a feeling.')
      return
    }

    setIsCreatingPost(true)
    setPostError(null)

    try {
      await PostService.createPost({
        content: feelingContent.trim(),
        feeling: selectedFeeling || undefined
      })

      setFeelingContent('')
      setSelectedFeeling(null)
      onPostCreated(toggleFeelingModel)
    } catch (error) {
      console.error('Error creating feeling post:', error)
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
            <a className="nav-link bg-light py-1 px-2 mb-0" onClick={toggleVideoModel} role="button">
              <BsCameraReelsFill size={20} className="text-info pe-2" />
              Video
            </a>
          </li>
          <li className="nav-item">
            <Link className="nav-link bg-light py-1 px-2 mb-0" to="/profile/events">
              <BsCalendar2EventFill size={20} className="text-danger pe-2" />
              Event
            </Link>
          </li>
          <li className="nav-item">
            <a className="nav-link bg-light py-1 px-2 mb-0" onClick={toggleFeelingModel} role="button">
              <BsEmojiSmileFill size={20} className="text-warning pe-2" />
              Feeling /Activity
            </a>
          </li>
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
              onFileUpload={setSelectedFiles}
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

      {/* video */}
      <Modal
        show={isOpenVideo}
        onHide={toggleVideoModel}
        centered
        className="fade"
        id="feedActionVideo"
        tabIndex={-1}
        aria-labelledby="feedActionVideoLabel"
        aria-hidden="true">
        <ModalHeader closeButton>
          <h5 className="modal-title" id="feedActionVideoLabel">
            Add post video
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
                rows={2}
                placeholder="Share your thoughts..."
                value={videoContent}
                onChange={(e) => setVideoContent(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="form-label">Upload video</label>
            <DropzoneFormInput
              icon={BsCameraReelsFill}
              showPreview
              text="Drag here or click to upload video."
              onFileUpload={setSelectedVideoFiles}
            />
          </div>
        </ModalBody>
        <ModalFooter>
          <button
            type="button"
            className="btn btn-danger-soft me-2"
            onClick={toggleVideoModel}
            disabled={isCreatingPost}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-success-soft"
            onClick={handleCreateVideoPost}
            disabled={isCreatingPost || selectedVideoFiles.length === 0}
          >
            {isCreatingPost ? 'Posting...' : 'Post'}
          </button>
        </ModalFooter>
      </Modal>

      {/* feeling/activity */}
      <Modal
        show={isOpenFeeling}
        onHide={toggleFeelingModel}
        className="fade"
        centered
        id="modalCreateFeed"
        tabIndex={-1}
        aria-labelledby="modalLabelCreateFeed">
        <ModalHeader closeButton>
          <h5 className="modal-title" id="modalLabelCreateFeed">
            How are you feeling?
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
                value={feelingContent}
                onChange={(e) => setFeelingContent(e.target.value)}
              />
            </div>
          </div>

          <label className="form-label">Pick a feeling or activity</label>
          <div className="d-flex flex-wrap gap-2">
            {FEELING_OPTIONS.map((option) => {
              const value = `${option.emoji} ${option.label}`
              const isSelected = selectedFeeling === value
              return (
                <button
                  key={option.label}
                  type="button"
                  className={`btn btn-sm ${isSelected ? 'btn-warning' : 'btn-light'}`}
                  onClick={() => setSelectedFeeling(isSelected ? null : value)}
                >
                  {option.emoji} {option.label}
                </button>
              )
            })}
          </div>
        </ModalBody>
        <ModalFooter>
          <button
            type="button"
            className="btn btn-danger-soft me-2"
            onClick={toggleFeelingModel}
            disabled={isCreatingPost}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-success-soft"
            onClick={handleCreateFeelingPost}
            disabled={isCreatingPost || (!feelingContent.trim() && !selectedFeeling)}
          >
            {isCreatingPost ? 'Posting...' : 'Post'}
          </button>
        </ModalFooter>
      </Modal>
    </>
  )
}
export default CreatePostCard
