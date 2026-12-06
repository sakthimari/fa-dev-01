import { useState } from 'react';
import { CommentData, CommentService } from '../../../../../../services/CommentService';
import { useAuth } from '../../../../../../context/AuthProvider';
import { formatDistanceToNow } from 'date-fns';

interface CommentCardProps {
  comment: CommentData;
  onCommentDeleted: () => void;
}

const CommentCard = ({ comment, onCommentDeleted }: CommentCardProps) => {
  const { user } = useAuth();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!comment.id || isDeleting) return;

    if (window.confirm('Are you sure you want to delete this comment?')) {
      setIsDeleting(true);
      try {
        const success = await CommentService.deleteComment(comment.id, comment.postId);
        if (success) {
          onCommentDeleted();
        } else {
          // alert('Failed to delete comment. Please try again.');
        }
      } catch (error) {
        console.error('Error deleting comment:', error);
        // alert('Error deleting comment. Please try again.');
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const getTimeAgo = (dateString: string) => {
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true });
    } catch (error) {
      return 'recently';
    }
  };

  const getProfilePhotoUrl = () => {
    if (comment.authorProfilePhoto) {
      return comment.authorProfilePhoto;
    }
    // Fallback to generated avatar with consistent colors
    const initials = comment.authorName
      .split(' ')
      .map((name: string) => name.charAt(0))
      .join('')
      .substring(0, 2)
      .toUpperCase();

    // Generate a consistent color based on authorId
    const colors = [
      '6366f1', 'ef4444', '10b981', 'f59e0b', '8b5cf6', 
      'ec4899', '06b6d4', '84cc16', 'f97316', '6b7280'
    ];
    
    const colorIndex = (comment.authorId || '').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % colors.length;
    const backgroundColor = colors[colorIndex];

    return `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&background=${backgroundColor}&color=fff&size=40&font-size=0.6`;
  };

  const isOwner = (user as any)?.userId === comment.authorId;

  return (
    <div className="d-flex mb-3">
      {/* Profile Picture */}
      <div className="flex-shrink-0 me-2">
        <img
          src={getProfilePhotoUrl()}
          alt={comment.authorName}
          className="rounded-circle"
          style={{ width: '40px', height: '40px', objectFit: 'cover' }}
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            const initials = comment.authorName
              .split(' ')
              .map((name: string) => name.charAt(0))
              .join('')
              .substring(0, 2)
              .toUpperCase();

            const colors = [
              '6366f1', 'ef4444', '10b981', 'f59e0b', '8b5cf6', 
              'ec4899', '06b6d4', '84cc16', 'f97316', '6b7280'
            ];
            
            const colorIndex = (comment.authorId || '').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % colors.length;
            const backgroundColor = colors[colorIndex];

            target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&background=${backgroundColor}&color=fff&size=40&font-size=0.6`;
          }}
        />
      </div>

      {/* Comment Content */}
      <div className="flex-grow-1">
        <div className="bg-light rounded-3 p-3 position-relative">
          {/* Author Name and Time */}
          <div className="d-flex justify-content-between align-items-start mb-1">
            <h6 className="mb-0 fw-bold text-primary">{comment.authorName}</h6>
            <div className="d-flex align-items-center">
              <small className="text-muted me-2">{getTimeAgo(comment.createdAt)}</small>
              {isOwner && (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger"
                  onClick={handleDelete}
                  disabled={isDeleting}
                  title="Delete comment"
                >
                  {isDeleting ? (
                    <div className="spinner-border spinner-border-sm" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                  ) : (
                    <i className="bi bi-trash"></i>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Comment Text */}
          <p className="mb-0 text-dark">{comment.content}</p>
        </div>
      </div>
    </div>
  );
};

export default CommentCard;
