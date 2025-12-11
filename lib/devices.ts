export type Device = {
  id: string
  name?: string
  label?: string
  lat: number
  lng: number
  location?: string
  status?: string
  battery?: string
  ownerEmail?: string
}

export const MAP_CENTER = { lat: 12.773804, lng: 121.475170 }
export const MAP_ZOOM = 15

export const MSU_MARKER = { id: 'MSU-Bongabong', lat: 12.773804, lng: 121.475170, label: 'Mindoro State University - Bongabong' }

export const devices: Device[] = [
  { id: 'F-001', name: 'Sensor 1', label: 'Sensor 1', lat: 12.7739, lng: 121.4752, location: 'Field A', status: 'online', battery: '82%', ownerEmail: 'farmer1@example.com' },
  { id: 'F-002', name: 'Sensor 2', label: 'Sensor 2', lat: 12.7745, lng: 121.4760, location: 'Field B', status: 'online', battery: '74%', ownerEmail: 'farmer2@example.com' },
  { id: 'F-003', name: 'Shared Sensor', label: 'Shared Sensor', lat: 12.7750, lng: 121.4765, location: 'Field C', status: 'online', battery: '90%' },
]

export function getVisibleDevices(role?: string | null, email?: string | null) {
  // Admin sees all devices
  if (role === 'admin') return devices

  // Farmer sees devices assigned to their email (authToken cookie stores email)
  if (role === 'farmer' && email) {
    const normalized = email.toLowerCase()
    return devices.filter(d => (d.ownerEmail || '').toLowerCase() === normalized)
  }

  // Default: show only unassigned/shared devices
  return devices.filter(d => !d.ownerEmail)
}

export function toMarkers(list: Device[]) {
  return list.map(d => ({ id: d.id, lat: d.lat, lng: d.lng, label: d.label || d.name || d.id }))
}

export default devices
