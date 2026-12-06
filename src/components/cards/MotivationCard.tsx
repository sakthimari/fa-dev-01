import { Card, CardBody, CardHeader, CardTitle } from 'react-bootstrap'
import { BsStars } from 'react-icons/bs'
import { useProfile } from '@/hooks/useProfile'
import { getAge, getQuoteOfTheDay } from '@/assets/data/motivationQuotes'

const MotivationCard = () => {
  const { profile } = useProfile()
  const age = getAge(profile?.birthday)
  const quote = getQuoteOfTheDay(age)

  return (
    <Card>
      <CardHeader className="border-0 pb-0">
        <CardTitle>Daily motivation</CardTitle>
      </CardHeader>
      <CardBody className="position-relative pt-0">
        <div className="d-flex">
          <div className="avatar avatar-xs me-3 flex-shrink-0">
            <div
              className="avatar-img rounded-circle d-flex align-items-center justify-content-center"
              style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
            >
              <BsStars className="text-white" size={14} />
            </div>
          </div>
          <div>
            <p className="fst-italic fw-semibold mb-1" style={{ color: '#4C3B8C' }}>
              &ldquo;{quote.text}&rdquo;
            </p>
            <p className="small fw-semibold mb-0" style={{ color: '#6D4FC7' }}>— {quote.author}</p>
          </div>
        </div>
      </CardBody>
    </Card>
  )
}

export default MotivationCard
