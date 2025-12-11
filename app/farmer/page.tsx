"use client"

import * as React from 'react'
import { Button } from '@/components/ui/button'
import Map from '@/components/ui/map'
import { MAP_CENTER, MAP_ZOOM, MSU_MARKER } from '@/lib/devices'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'

// visible devices will be computed per-role/user
function StatCard({ title, value }: { title: string; value: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold">{value}</div>
      </CardContent>
    </Card>
  )
}

export default function FarmerDashboard() {
  const [visibleDevices, setVisibleDevices] = React.useState<any[]>([])
  const [mapMarkers, setMapMarkers] = React.useState<Array<{ id: string; lat: number; lng: number; label?: string }>>([])
  // default to `true` for SSR consistency; read persisted preference on client mount
  const [showLabels, setShowLabels] = React.useState<boolean>(true)
  React.useEffect(() => {
    try {
      const v = localStorage.getItem('mapShowLabels')
      if (v != null) setShowLabels(v === 'true')
    } catch (e) {}
  }, [])
  const devicesOnline = visibleDevices.length
  const alerts = 1
  const avgSoil = 42
  const lastSync = '5m ago'
  const [regLabel, setRegLabel] = React.useState('')
  const [regLat, setRegLat] = React.useState<string>(String(MAP_CENTER.lat))
  const [regLng, setRegLng] = React.useState<string>(String(MAP_CENTER.lng))
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [editLabel, setEditLabel] = React.useState<string>('')
  const [editLat, setEditLat] = React.useState<string>(String(MAP_CENTER.lat))
  const [editLng, setEditLng] = React.useState<string>(String(MAP_CENTER.lng))
  // profile / auth UI state
  const [showProfile, setShowProfile] = React.useState(false)
  const [profileName, setProfileName] = React.useState('')
  const [profileEmail, setProfileEmail] = React.useState('')
  const [profilePassword, setProfilePassword] = React.useState('')
  const [savingProfile, setSavingProfile] = React.useState(false)
  // analytics state
  const [selectedDevice, setSelectedDevice] = React.useState<string | null>(null)
  const [readings, setReadings] = React.useState<Array<{ts: string; temperature: number | null; humidity: number | null; soil_moisture: number | null;}>>([])
  const [aggregated, setAggregated] = React.useState<Array<{ts: string; temperature: number | null; humidity: number | null; soil_moisture: number | null;}>>([])

  // prepared data for charts (timestamps as short labels)
  const chartData = React.useMemo(() => {
    const src = selectedDevice === '__combined__' ? aggregated : readings
    return src.map(r => ({ ts: new Date(r.ts).toLocaleTimeString(), temperature: r.temperature, humidity: r.humidity, soil_moisture: r.soil_moisture }))
  }, [readings, aggregated, selectedDevice])

  React.useEffect(() => { void fetchDevices(); void fetchProfile() }, [])
  React.useEffect(() => { try { localStorage.setItem('mapShowLabels', showLabels ? 'true' : 'false') } catch (e) {} }, [showLabels])

  React.useEffect(() => {
    if (selectedDevice) {
      if (selectedDevice === '__combined__') void fetchAggregated()
      else void fetchReadings(selectedDevice)
    }
  }, [selectedDevice])

  React.useEffect(() => {
    // when visible devices change and combined is selected, refresh aggregated data
    if (selectedDevice === '__combined__') void fetchAggregated()
  }, [visibleDevices])

  // build markers with latest reading summary for map tooltips
  React.useEffect(() => {
    if (!visibleDevices || visibleDevices.length === 0) { setMapMarkers([]); return }
    // initial markers without readings
    const initial = visibleDevices.map(d => ({ id: d.id, lat: d.lat ?? d.latitude, lng: d.lng ?? d.longitude, label: d.label || d.name || d.id }))
    setMapMarkers(initial)

    // fetch aggregated latest readings and map into markers
    void (async () => {
      try {
        const res = await fetch('/api/devices/latest', { credentials: 'same-origin' })
        if (!res.ok) return
        const latest = await res.json().catch(() => [])
        const byId: Record<string, any> = {}
        if (Array.isArray(latest)) latest.forEach((r: any) => { if (r && r.device_id) byId[String(r.device_id)] = r })
        const results = visibleDevices.map(d => {
          const r = byId[d.id]
          const summary = r ? `${(d.label || d.name || d.id)} — ${r.temperature != null ? Number(r.temperature).toFixed(1) + '°C' : '—'} / ${r.humidity != null ? Number(r.humidity).toFixed(0) + '%' : '—'} / ${r.soil_moisture != null ? Number(r.soil_moisture).toFixed(0) + '%' : '—'}` : (d.label || d.name || d.id)
          return { id: d.id, lat: d.lat ?? d.latitude, lng: d.lng ?? d.longitude, label: summary }
        })
        setMapMarkers(results)
      } catch (e) {
        // eslint-disable-next-line no-console
        console.warn('fetch marker readings failed', e)
      }
    })()
  }, [visibleDevices])

  function ProfileMenu() {
    const [open, setOpen] = React.useState(false)
    const profileBtnRef = React.useRef<HTMLButtonElement | null>(null)
    React.useEffect(() => {
      try {
        if (profileBtnRef.current) profileBtnRef.current.setAttribute('aria-expanded', open ? 'true' : 'false')
      } catch (e) {}
    }, [open])

    return (
      <div className="relative">
        <button ref={profileBtnRef} onClick={() => setOpen((s: boolean) => !s)} className="inline-flex items-center gap-2 rounded-md px-2 py-1 border">
          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center font-medium">{(profileName || 'F').charAt(0).toUpperCase()}</div>
          <svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" clipRule="evenodd"/></svg>
        </button>
        {open && (
          <div className="absolute right-0 mt-2 w-72 rounded-md bg-popover p-4 shadow-lg z-50">
            <div className="text-sm font-medium mb-2">Profile</div>
            <div className="grid gap-2">
              <label className="text-xs text-muted-foreground">Email</label>
              <input value={profileEmail} readOnly placeholder="you@example.com" aria-label="email" className="w-full rounded-md border px-2 py-2 bg-muted/10" />
              <label className="text-xs text-muted-foreground">Name</label>
              <input value={profileName} onChange={e => setProfileName(e.target.value)} placeholder="Full name" aria-label="name" className="w-full rounded-md border px-2 py-2" />
              <label className="text-xs text-muted-foreground">New password</label>
              <input type="password" value={profilePassword} onChange={e => setProfilePassword(e.target.value)} placeholder="New password (optional)" aria-label="password" className="w-full rounded-md border px-2 py-2" />
              <div className="flex items-center gap-2 mt-2">
                <button onClick={() => void saveProfile()} className="rounded-md bg-primary px-3 py-1 text-white text-sm">Save</button>
                <button onClick={() => { void handleLogout() }} className="rounded-md border px-3 py-1 text-sm">Logout</button>
                <button onClick={() => setOpen(false)} className="ml-auto text-sm text-muted-foreground">Close</button>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  async function fetchDevices() {
    try {
      const res = await fetch('/api/devices', { credentials: 'same-origin' })
      if (!res.ok) throw new Error((await res.json()).error || res.statusText)
      const data = await res.json()
      setVisibleDevices(data)
      if (!selectedDevice && Array.isArray(data) && data.length > 0) setSelectedDevice(data[0].id)
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('fetchDevices error', err)
    }
  }

  async function fetchReadings(deviceId: string) {
    try {
      const res = await fetch(`/api/devices/${encodeURIComponent(deviceId)}/readings?limit=48`, { credentials: 'same-origin' })
      if (!res.ok) {
        let body = ''
        try { body = await res.text() } catch (e) {}
        throw new Error(`Readings fetch failed: ${res.status} ${res.statusText} ${body}`)
      }
      const j = await res.json()
      setReadings(Array.isArray(j) ? j : [])
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('fetchReadings error', err)
      setReadings([])
    }
  }

  async function fetchAggregated() {
    try {
      const ids = visibleDevices.map(d => d.id).filter(Boolean)
      if (ids.length === 0) { setAggregated([]); return }
      // fetch readings for all devices in parallel
      const results = await Promise.all(ids.map(async (id) => {
        try {
          const r = await fetch(`/api/devices/${encodeURIComponent(id)}/readings?limit=48`, { credentials: 'same-origin' })
          if (!r.ok) {
            let t = ''
            try { t = await r.text() } catch (e) {}
            // eslint-disable-next-line no-console
            console.warn('fetchAggregated: device fetch failed', id, r.status, r.statusText, t)
            return []
          }
          return await r.json().catch(() => [])
        } catch (e) {
          // eslint-disable-next-line no-console
          console.warn('fetchAggregated: network/error fetching device', id, e)
          return []
        }
      }))
      // results is array of arrays
      const buckets: Record<string, Array<{temperature: number | null; humidity: number | null; soil_moisture: number | null;}>> = {}
      for (const arr of results) {
        if (!Array.isArray(arr)) continue
        for (const r of arr) {
          if (!r || !r.ts) continue
          const ts = new Date(r.ts).toISOString()
          buckets[ts] = buckets[ts] || []
          buckets[ts].push({ temperature: r.temperature, humidity: r.humidity, soil_moisture: r.soil_moisture })
        }
      }
      const items = Object.keys(buckets).map(ts => {
        const list = buckets[ts]
        const avg = (k: keyof typeof list[0]) => {
          const vals = list.map(x => x[k] as number | null).filter(v => v != null) as number[]
          return vals.length ? vals.reduce((a,b) => a+b, 0) / vals.length : null
        }
        return { ts, temperature: avg('temperature'), humidity: avg('humidity'), soil_moisture: avg('soil_moisture') }
      }).sort((a,b) => new Date(a.ts).getTime() - new Date(b.ts).getTime())
      // limit to last 48
      const last = items.slice(-48)
      setAggregated(last)
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('fetchAggregated error', err)
      setAggregated([])
    }
  }

  function Sparkline({ values }: { values: (number | null)[] }) {
    const w = 120
    const h = 28
    const vals = values.map(v => (v == null ? NaN : v))
    const valid = vals.filter(v => !Number.isNaN(v)) as number[]
    if (valid.length === 0) return <svg width={w} height={h}><text x={4} y={16} className="text-xs text-muted-foreground">no data</text></svg>
    const min = Math.min(...valid)
    const max = Math.max(...valid)
    const range = max === min ? max || 1 : max - min
    const step = w / Math.max(1, vals.length - 1)
    const points = vals.map((v, i) => {
      const x = i * step
      const y = Number.isNaN(v) ? h : h - ((v! - min) / range) * h
      return `${x},${y}`
    }).join(' ')
    return (
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="rounded-sm">
        <polyline fill="none" stroke="#0ea5e9" strokeWidth={1.5} points={points} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }

  // small helper to format numeric metric values safely
  const fmt = (v?: number | null) => (v == null ? '—' : Number(v).toFixed(2))

  async function fetchProfile() {
    try {
      const res = await fetch('/api/users/me', { credentials: 'same-origin' })
      if (!res.ok) return
      const j = await res.json()
      setProfileName(j.name || '')
      setProfileEmail(j.email || '')
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('fetchProfile error', err)
    }
  }

  async function handleLogout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' })
      // simple refresh to let app show logged-out state
      window.location.href = '/login'
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('logout error', err)
      alert('Logout failed')
    }
  }

  async function saveProfile() {
    try {
      setSavingProfile(true)
      const body: any = {}
      if (profileName) body.name = profileName
      if (profilePassword) body.password = profilePassword
      const res = await fetch('/api/users/me', { method: 'PATCH', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(j.error || res.statusText)
      setProfilePassword('')
      alert('Profile updated')
      setShowProfile(false)
      await fetchProfile()
    } catch (err: any) {
      // eslint-disable-next-line no-console
      console.error('saveProfile error', err)
      alert(err?.message || 'Save failed')
    } finally {
      setSavingProfile(false)
    }
  }

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Navbar */}
        <header className="flex items-center justify-between gap-6 py-3">
          <div>
            <h1 className="text-2xl font-bold">Farmer Dashboard</h1>
            <p className="text-sm text-muted-foreground">Overview of your fields, devices and recent activity</p>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center font-medium">{(profileName || 'F').charAt(0).toUpperCase()}</div>
              <div className="text-sm">Hi, <span className="font-medium">{profileName || 'Farmer'}</span></div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => { window.scrollTo({ top: document.querySelector('#devices')?.getBoundingClientRect().top ?? 0 + window.scrollY, behavior: 'smooth' }) }}>Add Device</Button>
              <Button variant="ghost" size="sm" onClick={() => { setRegLat(String(MAP_CENTER.lat)); setRegLng(String(MAP_CENTER.lng)); }}>Center</Button>
              <ProfileMenu />
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <main className="md:col-span-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard title="Devices Online" value={devicesOnline} />
              <StatCard title="Active Alerts" value={alerts} />
              <StatCard title="Avg. Soil Moisture" value={`${avgSoil}%`} />
              <StatCard title="Last Sync" value={lastSync} />
            </div>

            <Card>
              <CardHeader className="flex items-center justify-between">
                <CardTitle>Analytics</CardTitle>
                <div className="text-sm text-muted-foreground">Last 48 samples</div>
              </CardHeader>
              <CardContent>
                <div className="mb-3 flex items-center gap-3">
                  <label className="text-sm text-muted-foreground">Device</label>
                  <select aria-label="Select device" value={selectedDevice ?? ''} onChange={e => setSelectedDevice(e.target.value || null)} className="rounded-md border px-2 py-1">
                    <option value="">— select device —</option>
                    <option value="__combined__">All devices (combined)</option>
                    {visibleDevices.map(d => <option key={d.id} value={d.id}>{d.label || d.name || d.id}</option>)}
                  </select>
                  <button onClick={() => { if (selectedDevice === '__combined__') void fetchAggregated(); else if (selectedDevice) void fetchReadings(selectedDevice) }} className="rounded-md border px-2 py-1 text-sm">Refresh</button>
                </div>

                {selectedDevice ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                      <div>
                        <div className="text-xs text-muted-foreground">Temperature</div>
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="text-xl sm:text-2xl md:text-3xl font-semibold truncate">
                            {fmt(readings[readings.length - 1]?.temperature)}
                          </div>
                          <div className="shrink-0"><Sparkline values={readings.map(r => r.temperature)} /></div>
                        </div>
                      </div>

                      <div>
                        <div className="text-xs text-muted-foreground">Humidity</div>
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="text-xl sm:text-2xl md:text-3xl font-semibold truncate">
                            {fmt(readings[readings.length - 1]?.humidity)}
                          </div>
                          <div className="shrink-0"><Sparkline values={readings.map(r => r.humidity)} /></div>
                        </div>
                      </div>

                      <div>
                        <div className="text-xs text-muted-foreground">Soil Moisture</div>
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="text-xl sm:text-2xl md:text-3xl font-semibold truncate">
                            {fmt(readings[readings.length - 1]?.soil_moisture)}
                          </div>
                          <div className="shrink-0"><Sparkline values={readings.map(r => r.soil_moisture)} /></div>
                        </div>
                      </div>
                    </div>

                    {/* Larger time-series chart */}
                    <div className="mt-4 h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData} margin={{ top: 8, right: 24, left: 0, bottom: 8 }}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="ts" tick={{ fontSize: 11 }} />
                          <YAxis />
                          <Tooltip />
                          <Legend />
                          <Line type="monotone" dataKey="temperature" stroke="#ef4444" name="Temperature (°C)" dot={false} />
                          <Line type="monotone" dataKey="humidity" stroke="#0ea5e9" name="Humidity (%)" dot={false} />
                          <Line type="monotone" dataKey="soil_moisture" stroke="#10b981" name="Soil Moisture (%)" dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </>
                ) : (
                  <div className="text-sm text-muted-foreground">Select a device to see recent sensor readings.</div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex items-center justify-between">
                <CardTitle>Field Map</CardTitle>
                <div className="flex items-center gap-2">
                  <div className="hidden sm:flex items-center gap-2 text-sm">
                    <label className="text-muted-foreground">Labels</label>
                    <button className={`rounded-md px-2 py-1 border text-sm ${showLabels ? 'bg-primary text-white' : ''}`} onClick={() => setShowLabels(s => !s)}>{showLabels ? 'On' : 'Off'}</button>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => { setRegLat(String(MAP_CENTER.lat)); setRegLng(String(MAP_CENTER.lng)); }}>Center</Button>
                  <Button variant="ghost" size="sm" onClick={() => void fetchDevices()}>Refresh</Button>
                </div>
              </CardHeader>
              <CardContent>
                <Map
                  center={MAP_CENTER}
                  zoom={MAP_ZOOM}
                  markers={[...mapMarkers.map(m => ({ id: m.id, lat: m.lat, lng: m.lng, label: m.label })), MSU_MARKER]}
                  className="w-full h-96 md:h-160 rounded-md"
                  showLabels={showLabels}
                  editableMarker={editingId ? (editLat && editLng ? { lat: Number(editLat), lng: Number(editLng), label: 'Edit Device' } : null) : (regLat && regLng ? { lat: Number(regLat), lng: Number(regLng), label: 'New Device' } : null)}
                  onEditableMove={(lat, lng) => {
                    if (editingId) { setEditLat(String(lat)); setEditLng(String(lng)) } else { setRegLat(String(lat)); setRegLng(String(lng)) }
                  }}
                  initialView="satellite"
                />
              </CardContent>
            </Card>

            <Card id="devices">
              <CardHeader>
                <CardTitle>Devices</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={async (e) => {
                  e.preventDefault()
                  try {
                    const lat = Number(regLat)
                    const lng = Number(regLng)
                    if (!Number.isFinite(lat) || !Number.isFinite(lng)) throw new Error('Place the device on the map by dragging the marker or clicking the map')
                    const body = { label: regLabel, latitude: lat, longitude: lng }
                    const res = await fetch('/api/devices', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
                    const j = await res.json().catch(() => ({}))
                    if (!res.ok) throw new Error(j.error || res.statusText)
                    // server returns generated id
                    const newId = j.id
                    setRegLabel('')
                    setRegLat(String(MAP_CENTER.lat))
                    setRegLng(String(MAP_CENTER.lng))
                    await fetchDevices()
                    alert(`Device registered — id: ${newId}. Admin will see it on the map`)
                  } catch (err: any) {
                    // eslint-disable-next-line no-console
                    console.error('register device error', err)
                    alert(err?.message || 'Register failed')
                  }
                }} className="mb-4 grid gap-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input placeholder="Label" value={regLabel} onChange={e => setRegLabel(e.target.value)} className="w-full rounded-md border px-2 py-2" />
                    <div className="flex items-center gap-2">
                      <div className="text-sm text-muted-foreground">Place the marker on the map to set coordinates.</div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-white">Register Device</button>
                  </div>
                </form>

                <ul className="space-y-3">
                  {visibleDevices.map((d) => (
                    <li key={d.id} className="flex items-center justify-between">
                      <div>
                        <div className="font-medium">{d.label || d.name || d.id}</div>
                        <div className="text-sm text-muted-foreground">{d.id} — {(d.lat ?? d.latitude).toFixed(4)}, {(d.lng ?? d.longitude).toFixed(4)}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        {editingId === d.id ? (
                          <div className="flex items-center gap-2">
                            <input value={editLabel} onChange={e => setEditLabel(e.target.value)} className="rounded-md border px-2 py-1 text-sm" placeholder="Label" />
                            <button onClick={async () => {
                              try {
                                const body: any = { id: editingId }
                                if (editLabel) body.label = editLabel
                                body.latitude = Number(editLat)
                                body.longitude = Number(editLng)
                                const res = await fetch('/api/devices', { method: 'PATCH', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
                                const j = await res.json().catch(() => ({}))
                                if (!res.ok) throw new Error(j.error || res.statusText)
                                setEditingId(null)
                                await fetchDevices()
                              } catch (err: any) {
                                // eslint-disable-next-line no-console
                                console.error('update device error', err)
                                alert(err?.message || 'Update failed')
                              }
                            }} className="rounded-md bg-primary px-3 py-1 text-white text-sm">Save</button>
                            <button onClick={() => { setEditingId(null) }} className="rounded-md border px-3 py-1 text-sm">Cancel</button>
                          </div>
                        ) : (
                          <>
                            <button onClick={() => {
                              setEditingId(d.id)
                              setEditLabel(d.label || d.name || '')
                              setEditLat(String(d.lat ?? d.latitude))
                              setEditLng(String(d.lng ?? d.longitude))
                            }} className="rounded-md border px-3 py-1 text-sm">Edit</button>
                            <button onClick={async () => {
                              if (!confirm(`Delete device ${d.id}? This cannot be undone.`)) return
                              try {
                                const res = await fetch(`/api/devices?id=${encodeURIComponent(d.id)}`, { method: 'DELETE', credentials: 'same-origin' })
                                const j = await res.json().catch(() => ({}))
                                if (!res.ok) throw new Error(j.error || res.statusText)
                                await fetchDevices()
                              } catch (err: any) {
                                // eslint-disable-next-line no-console
                                console.error('delete device error', err)
                                alert(err?.message || 'Delete failed')
                              }
                            }} className="rounded-md bg-destructive px-3 py-1 text-white text-sm">Delete</button>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </main>

          <aside className="md:col-span-4">
            <div className="sticky top-24 space-y-4">
              <Card id="profile">
                <CardHeader>
                  <CardTitle>Profile</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center font-medium">{(profileName || 'F').charAt(0).toUpperCase()}</div>
                    <div>
                      <div className="font-medium">{profileName || 'Farmer'}</div>
                      <div className="text-sm text-muted-foreground">{profileEmail || '—'}</div>
                    </div>
                  </div>
                  <div className="mt-3 grid gap-2">
                    <button onClick={() => void saveProfile()} disabled={savingProfile} className="rounded-md bg-primary px-3 py-1 text-white text-sm">Save Profile</button>
                    <button onClick={() => void handleLogout()} className="rounded-md border px-3 py-1 text-sm">Logout</button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Device Health</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm">
                    {visibleDevices.length === 0 ? (
                      <div className="text-muted-foreground">No devices yet</div>
                    ) : (
                      visibleDevices.map(d => (
                        <div key={d.id} className="flex items-center justify-between">
                          <div>
                            <div className="font-medium">{d.label || d.name || d.id}</div>
                            <div className="text-xs text-muted-foreground">Battery: {d.battery ?? '—'} • Last seen: {d.last_seen ?? 'unknown'}</div>
                          </div>
                          <div className={`w-2 h-2 rounded-full ${d.status === 'alert' ? 'bg-destructive' : 'bg-green-500'}`} />
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Activity</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm">
                    {visibleDevices.slice(0,5).map(d => (
                      <li key={d.id} className="flex items-start justify-between">
                        <div>{d.label || d.name || d.id} synced</div>
                        <div className="text-xs text-muted-foreground">{d.last_seen ?? '5m ago'}</div>
                      </li>
                    ))}
                    {visibleDevices.length === 0 && <li className="text-muted-foreground">No recent activity</li>}
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Field Insights</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-sm space-y-2">
                    <div>Average soil moisture: <strong>{avgSoil}%</strong></div>
                    <div>Estimated irrigation needed: <strong>{avgSoil < 40 ? 'High' : avgSoil < 60 ? 'Medium' : 'Low'}</strong></div>
                    <div>Last sync: <span className="text-muted-foreground">{lastSync}</span></div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Weather Forecast</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-sm">
                    <div>Today: Sunny • 28°C</div>
                    <div>Tomorrow: Light rain • 24°C</div>
                    <div className="text-xs text-muted-foreground">Forecast provided for demo purposes.</div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </aside>
        </div>
      </div>
      <footer className="max-w-6xl mx-auto pt-6 text-center text-sm text-muted-foreground">
        © 2025 AgriSense — Built with care for small farms.
      </footer>
    </div>
  )
}
