import React from 'react'
import { 
  Card, 
  CardBody, 
  Row, 
  Col, 
  Container,
  Badge
} from 'react-bootstrap'
import { 
  BsPeople, 
  BsPersonHeart,
  BsHeart,
  BsHouse,
  BsChatDots, 
  BsFileEarmark, 
  BsJournalText, 
  BsGrid3X3Gap, 
  BsLink45Deg,
  BsTelephone,
  BsEnvelope,
  BsGeoAlt
} from 'react-icons/bs'

const Organization = () => {
  const features = [
    { icon: BsChatDots, name: "Chat", color: "#667eea" },
    { icon: BsFileEarmark, name: "Files", color: "#f093fb" },
    { icon: BsJournalText, name: "Notes", color: "#4facfe" },
    { icon: BsGrid3X3Gap, name: "Apps", color: "#43e97b" },
    { icon: BsLink45Deg, name: "Connect", color: "#fa709a" }
  ]

  const parents = [
    { 
      name: "Sarah Johnson", 
      role: "Mother",
      icon: BsPersonHeart, 
      gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      phone: "+1 555-0123",
      email: "sarah@family.com"
    },
    { 
      name: "Michael Johnson", 
      role: "Father",
      icon: BsPersonHeart, 
      gradient: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
      phone: "+1 555-0124",
      email: "michael@family.com"
    }
  ]

  const children = [
    { 
      name: "Emma Johnson", 
      age: "10 years", 
      grade: "5th Grade",
      gradient: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
      interests: ["Reading", "Soccer", "Art"]
    },
    { 
      name: "Liam Johnson", 
      age: "8 years", 
      grade: "3rd Grade",
      gradient: "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
      interests: ["Gaming", "Math", "Sports"]
    },
    { 
      name: "Sophia Johnson", 
      age: "5 years", 
      grade: "Kindergarten",
      gradient: "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
      interests: ["Dancing", "Dolls", "Drawing"]
    }
  ]

  const familyMembers = [
    { name: "Eleanor Smith", relation: "Grandmother", color: "#8B5CF6", location: "California" },
    { name: "Robert Johnson", relation: "Grandfather", color: "#06B6D4", location: "Texas" },
    { name: "Thomas Johnson", relation: "Uncle", color: "#10B981", location: "New York" },
    { name: "Lisa Wilson", relation: "Aunt", color: "#F59E0B", location: "Florida" },
    { name: "Max Wilson", relation: "Cousin", color: "#EF4444", location: "Florida" },
    { name: "Buddy", relation: "Family Pet", color: "#8B5CF6", location: "Home" },
    { name: "James Smith", relation: "Uncle", color: "#1ABC9C", location: "Seattle" },
    { name: "Maria Garcia", relation: "Aunt", color: "#E67E22", location: "Phoenix" },
    { name: "Alex Rodriguez", relation: "Cousin", color: "#34495E", location: "Miami" },
    { name: "Sophie Brown", relation: "Cousin", color: "#F1C40F", location: "Boston" },
    { name: "David Lee", relation: "Uncle", color: "#9013FE", location: "Portland" },
    { name: "Anna Taylor", relation: "Aunt", color: "#795548", location: "Denver" }
  ]

  const ConnectionLine = ({ direction, length, thickness = 3, color = "#e2e8f0", style = {} }) => (
    <div 
      style={{
        backgroundColor: color,
        background: direction === 'vertical' 
          ? `linear-gradient(180deg, ${color} 0%, #cbd5e1 100%)`
          : `linear-gradient(90deg, ${color} 0%, #cbd5e1 100%)`,
        width: direction === 'vertical' ? `${thickness}px` : length,
        height: direction === 'horizontal' ? `${thickness}px` : length,
        borderRadius: `${thickness}px`,
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        ...style
      }}
    />
  )

  return (
    <Container fluid className="py-4">
      <Row>
        <Col xs={12}>
          
          {/* Modern Header */}
          <div className="text-center mb-5">
            <h4 className="fw-bold text-dark mb-2">Family Hierarchy Chart</h4>
            <p className="text-muted">Our family organizational structure</p>
          </div>

          {/* Organizational Chart Container */}
          <div className="org-chart-container position-relative">
            
            {/* Top Level - Parents */}
            <div className="d-flex justify-content-center mb-4">
              <div className="d-flex gap-5">
                {parents.map((parent, index) => (
                  <div key={index} className="org-card-wrapper position-relative">
                    <div className="org-card bg-white rounded-3 shadow-sm border p-3 text-center" style={{ width: '140px' }}>
                      <div 
                        className="rounded-circle mx-auto mb-2 d-flex align-items-center justify-content-center"
                        style={{
                          width: '60px',
                          height: '60px',
                          background: parent.gradient,
                        }}
                      >
                        <span className="text-white fw-bold" style={{ fontSize: '18px' }}>
                          {parent.name.charAt(0)}
                        </span>
                      </div>
                      <h6 className="fw-bold text-dark mb-1" style={{ fontSize: '14px' }}>{parent.name}</h6>
                      <p className="text-muted mb-0" style={{ fontSize: '11px' }}>{parent.role}</p>
                    </div>
                    {/* Vertical line down from parents */}
                    {index === 0 && (
                      <div 
                        className="position-absolute"
                        style={{
                          left: '50%',
                          top: '100%',
                          width: '2px',
                          height: '30px',
                          backgroundColor: '#dee2e6',
                          transform: 'translateX(-50%)'
                        }}
                      ></div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Horizontal connecting line for children */}
            <div className="d-flex justify-content-center mb-3">
              <div 
                style={{
                  width: `${children.length * 160}px`,
                  height: '2px',
                  backgroundColor: '#dee2e6',
                  position: 'relative'
                }}
              >
                {/* Vertical lines down to children */}
                {children.map((_, index) => (
                  <div
                    key={index}
                    style={{
                      position: 'absolute',
                      left: `${(index * 160) + 80}px`,
                      top: '0px',
                      width: '2px',
                      height: '30px',
                      backgroundColor: '#dee2e6',
                      transform: 'translateX(-50%)'
                    }}
                  ></div>
                ))}
              </div>
            </div>

            {/* Second Level - Children */}
            <div className="d-flex justify-content-center mb-4">
              <div className="d-flex gap-4">
                {children.map((child, index) => (
                  <div key={index} className="org-card-wrapper position-relative">
                    <div className="org-card bg-white rounded-3 shadow-sm border p-3 text-center" style={{ width: '140px' }}>
                      <div 
                        className="rounded-circle mx-auto mb-2 d-flex align-items-center justify-content-center"
                        style={{
                          width: '50px',
                          height: '50px',
                          background: child.gradient,
                        }}
                      >
                        <span className="text-white fw-bold" style={{ fontSize: '16px' }}>
                          {child.name.charAt(0)}
                        </span>
                      </div>
                      <h6 className="fw-bold text-dark mb-1" style={{ fontSize: '13px' }}>{child.name}</h6>
                      <p className="text-muted mb-0" style={{ fontSize: '10px' }}>{child.age} • {child.grade}</p>
                    </div>
                    {/* Vertical line down from first child */}
                    {index === 1 && (
                      <div 
                        className="position-absolute"
                        style={{
                          left: '50%',
                          top: '100%',
                          width: '2px',
                          height: '30px',
                          backgroundColor: '#dee2e6',
                          transform: 'translateX(-50%)'
                        }}
                      ></div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Horizontal connecting line for extended family */}
            <div className="d-flex justify-content-center mb-3">
              <div 
                style={{
                  width: `${Math.min(familyMembers.length, 6) * 140}px`,
                  height: '2px',
                  backgroundColor: '#dee2e6',
                  position: 'relative'
                }}
              >
                {/* Vertical lines down to extended family */}
                {familyMembers.slice(0, 6).map((_, index) => (
                  <div
                    key={index}
                    style={{
                      position: 'absolute',
                      left: `${(index * 140) + 70}px`,
                      top: '0px',
                      width: '2px',
                      height: '30px',
                      backgroundColor: '#dee2e6',
                      transform: 'translateX(-50%)'
                    }}
                  ></div>
                ))}
              </div>
            </div>

            {/* Third Level - Extended Family */}
            <div className="d-flex justify-content-center flex-wrap gap-3">
              {familyMembers.map((member, index) => (
                <div key={index} className="org-card-wrapper">
                  <div className="org-card bg-white rounded-3 shadow-sm border p-3 text-center" style={{ width: '130px' }}>
                    <div 
                      className="rounded-circle mx-auto mb-2 d-flex align-items-center justify-content-center"
                      style={{
                        width: '45px',
                        height: '45px',
                        background: `linear-gradient(135deg, ${member.color} 0%, ${member.color}CC 100%)`,
                      }}
                    >
                      <span className="text-white fw-bold" style={{ fontSize: '14px' }}>
                        {member.name.charAt(0)}
                      </span>
                    </div>
                    <h6 className="fw-bold text-dark mb-1" style={{ fontSize: '12px' }}>{member.name}</h6>
                    <p className="text-muted mb-1" style={{ fontSize: '9px' }}>{member.relation}</p>
                    <p className="text-muted mb-0" style={{ fontSize: '8px' }}>{member.location}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <style jsx>{`
            .org-chart-container {
              background: #f8f9fa;
              border-radius: 15px;
              padding: 40px 20px;
              margin: 0 auto;
              max-width: 1200px;
            }
            .org-card {
              transition: transform 0.2s ease, box-shadow 0.2s ease;
              border: 1px solid #e9ecef !important;
            }
            .org-card:hover {
              transform: translateY(-3px);
              box-shadow: 0 8px 25px rgba(0,0,0,0.1) !important;
            }
            .org-card-wrapper {
              position: relative;
            }
          `}</style>
        </Col>
      </Row>
    </Container>
  )
}

export default Organization
