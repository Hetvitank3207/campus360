import { useContext } from 'react'
import { CampusDataContext } from '../context/contexts'

export function useCampusData() {
  const ctx = useContext(CampusDataContext)
  if (!ctx) {
    throw new Error('useCampusData must be used within a CampusDataProvider')
  }
  return ctx
}
