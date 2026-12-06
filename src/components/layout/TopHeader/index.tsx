import { Link } from 'react-router-dom'
import { BiMessageRounded } from 'react-icons/bi'
import { LuUserPlus, LuSettings } from 'react-icons/lu'

import LogoBox from '@/components/LogoBox'
import CollapseMenu from './CollapseMenu'
import MobileMenuToggle from './MobileMenuToggle'
import NotificationDropdown from './NotificationDropdown'
import ProfileDropdown from './ProfileDropdown'
import StyledHeader from './StyledHeader'

const TopHeader = () => {
  return (
    <StyledHeader>
      <div className="container">
        <LogoBox />

        <MobileMenuToggle />

        <CollapseMenu isSearch />

        <ul className="nav flex-nowrap align-items-center ms-sm-3 list-unstyled">
          <li className="nav-item ms-2">
            <Link 
              className="nav-link icon-md btn btn-light rounded-circle shadow-sm border-0 d-flex align-items-center justify-content-center" 
              to="/messaging" 
              title="Messages"
              style={{ 
                width: '44px', 
                height: '44px',
                transition: 'all 0.3s ease',
                backgroundColor: '#f8f9fa'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#e9ecef'
                e.currentTarget.style.transform = 'translateY(-2px)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#f8f9fa'
                e.currentTarget.style.transform = 'translateY(0)'
              }}
            >
              <BiMessageRounded size={20} className="text-primary" />
            </Link>
          </li>

          <li className="nav-item ms-2">
            <Link 
              className="nav-link icon-md btn btn-light rounded-circle shadow-sm border-0 d-flex align-items-center justify-content-center" 
              to="/profile/connections" 
              title="Invite Friends"
              style={{ 
                width: '44px', 
                height: '44px',
                transition: 'all 0.3s ease',
                backgroundColor: '#f8f9fa'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#d1ecf1'
                e.currentTarget.style.transform = 'translateY(-2px)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#f8f9fa'
                e.currentTarget.style.transform = 'translateY(0)'
              }}
            >
              <LuUserPlus size={20} className="text-success" />
            </Link>
          </li>

          <li className="nav-item ms-2">
            <Link 
              className="nav-link icon-md btn btn-light rounded-circle shadow-sm border-0 d-flex align-items-center justify-content-center" 
              to="/settings/account" 
              title="Settings"
              style={{ 
                width: '44px', 
                height: '44px',
                transition: 'all 0.3s ease',
                backgroundColor: '#f8f9fa'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#e2e3e5'
                e.currentTarget.style.transform = 'translateY(-2px)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#f8f9fa'
                e.currentTarget.style.transform = 'translateY(0)'
              }}
            >
              <LuSettings size={20} className="text-secondary" />
            </Link>
          </li>

          <NotificationDropdown />

          <ProfileDropdown />
        </ul>
      </div>
    </StyledHeader>
  )
}

export default TopHeader
