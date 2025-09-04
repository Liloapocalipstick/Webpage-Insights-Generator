import React from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import HomePage from './HomePage'

function AdvancedReader() {
  return (
    <ProtectedRoute>
      <HomePage />
    </ProtectedRoute>
  )
}

export default AdvancedReader