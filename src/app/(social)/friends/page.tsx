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
import { getConnections } from '@/services/ConnectionService'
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
  phoneNumber?: string
  mutualFriends?: number
}

const Friends = () => {
  // Static sample data for now
  const sampleFriends = [
    {
      id: 'sample1',
      name: 'Nicholas Hill',
      occupation: 'CEO',
      phoneNumber: '+456 897 345',
      profilePhoto: 'https://via.placeholder.com/60x60/007bff/ffffff?text=NH'
    },
    {
      id: 'sample2', 
      name: 'Ruby Dowsett',
      occupation: 'Software Engineer',
      phoneNumber: '+789 234 567',
      profilePhoto: 'https://via.placeholder.com/60x60/28a745/ffffff?text=RD'
    },
    {
      id: 'sample3',
      name: 'Claire Foster',
      occupation: 'UX Designer', 
      phoneNumber: '+123 456 789',
      profilePhoto: 'https://via.placeholder.com/60x60/dc3545/ffffff?text=CF'
    },
    {
      id: 'sample4',
      name: 'Harry Maxwell', 
      occupation: 'Product Manager',
      phoneNumber: '+987 654 321',
      profilePhoto: 'https://via.placeholder.com/60x60/ffc107/ffffff?text=HM'
    },
    {
      id: 'sample5',
      name: 'Ronald Mullins',
      occupation: 'Data Scientist',
      phoneNumber: '+555 123 456',
      profilePhoto: 'https://via.placeholder.com/60x60/17a2b8/ffffff?text=RM'
    },
    {
      id: 'sample6',
      name: 'Lawrence Price',
      occupation: 'Product Designer',
      phoneNumber: '+444 789 012',
      profilePhoto: 'https://via.placeholder.com/60x60/6f42c1/ffffff?text=LP'
    },
    {
      id: 'sample7',
      name: 'Vicki Taylor',
      occupation: 'Marketing Manager',
      phoneNumber: '+333 567 890',
      profilePhoto: 'https://via.placeholder.com/60x60/e83e8c/ffffff?text=VT'
    },
    {
      id: 'sample8',
      name: 'Alexandra Norton',
      occupation: 'Sales Director',
      phoneNumber: '+222 345 678',
      profilePhoto: 'https://via.placeholder.com/60x60/fd7e14/ffffff?text=AN'
    }
  ]

  return (
    <Container>
      <Row className="g-4">
        <Col xs={12}>
          <Card>
            <CardHeader className="d-flex justify-content-between align-items-center">
              <div>
                <h4 className="card-title mb-0">My Family</h4>
                <p className="small mb-0">{sampleFriends.length} family members</p>
              </div>
              <Link to="/profile/connections" className="btn btn-primary-soft btn-sm">
                <BsPersonPlus className="me-1" />
                Find Family
              </Link>
            </CardHeader>
            <CardBody>
              <Row className="g-3">
                {sampleFriends.map((friend) => (
                  <Col sm={6} md={4} lg={3} key={friend.id}>
                    <Card className="h-100 shadow-sm border-0">
                      <CardBody className="text-center p-3">
                        <div className="avatar avatar-lg mx-auto mb-2">
                          <img 
                            src={friend.profilePhoto}
                            alt={friend.name}
                            className="avatar-img rounded-circle"
                          />
                        </div>
                        <h6 className="card-title mb-1 text-truncate">
                          <Link
                            to={`/feed/family/${friend.id}`}
                            className="text-decoration-none text-dark"
                          >
                            {friend.name}
                          </Link>
                        </h6>
                        <p className="small text-muted mb-2 text-truncate">{friend.occupation}</p>
                        <p className="small text-primary mb-0">{friend.phoneNumber}</p>
                      </CardBody>
                    </Card>
                  </Col>
                ))}
              </Row>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </Container>
  )
}

export default Friends
