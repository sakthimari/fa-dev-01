import type { ChildrenType } from '@/types/component'

const ModernAuthLayout = ({ children }: ChildrenType) => {
  return (
    <div
      className="min-vh-100 d-flex align-items-center justify-content-center"
      style={{
        background: '#FFFFFF',
        padding: '32px',
        boxSizing: 'border-box',
        fontFamily: "'Inter', system-ui, sans-serif"
      }}
    >
      <div
        className="w-100"
        style={{
          maxWidth: '420px',
          background: '#FFFFFF',
          borderRadius: '20px',
          padding: '40px 36px',
          boxShadow: '0 24px 60px -20px rgba(18, 44, 59, 0.18)',
          boxSizing: 'border-box'
        }}
      >
        {children}
      </div>
    </div>
  )
}

export default ModernAuthLayout
