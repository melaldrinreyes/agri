"use client"

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ChartContainer } from '@/components/ui/chart'
import { LineChart, XAxis, YAxis, Tooltip, CartesianGrid, Line } from 'recharts'
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table'
import Map from '@/components/ui/map'
import { toMarkers, MAP_CENTER, MAP_ZOOM, MSU_MARKER } from '@/lib/devices'

const sampleData = [
  { name: 'Mon', moisture: 60, temp: 26 },
  { name: 'Tue', moisture: 62, temp: 27 },
  { name: 'Wed', moisture: 58, temp: 26 },
  { name: 'Thu', moisture: 64, temp: 28 },
  { name: 'Fri', moisture: 66, temp: 29 },
]

export default function AdminPage() {
  const [users, setUsers] = React.useState<Array<{ name?: string; email: string; role?: string }>>([])
  const [loadingUsers, setLoadingUsers] = React.useState(false)
  const [newAdmin, setNewAdmin] = React.useState<{ name: string; email: string; password: string }>({ name: '', email: '', password: '' })
  const [devices, setDevices] = React.useState<any[]>([])
  const [mapMarkers, setMapMarkers] = React.useState<Array<{ id: string; lat: number; lng: number; label?: string }>>([])
  const [loadingDevices, setLoadingDevices] = React.useState(false)
  // default to `true` on server/client to avoid hydration mismatch
  const [showLabels, setShowLabels] = React.useState<boolean>(true)
  // read persisted preference on mount (client-only)
  React.useEffect(() => {
    try {
      const v = localStorage.getItem('mapShowLabels')
      if (v != null) setShowLabels(v === 'true')
    } catch (e) {}
  }, [])
  const [chartDataAll, setChartDataAll] = React.useState<Array<any>>([])
  const [loadingChartAll, setLoadingChartAll] = React.useState(false)
  const [deviceQuery, setDeviceQuery] = React.useState('')
  type AdminDeviceForm = { id: string; name?: string; label?: string; latitude: number; longitude: number; location?: string; status?: string; battery?: string; owner_email?: string }
  const [newDevice, setNewDevice] = React.useState<AdminDeviceForm>({ id: '', name: '', label: '', latitude: 0, longitude: 0, location: '', status: '', battery: '', owner_email: '' })

  async function fetchUsers() {
    setLoadingUsers(true)
    try {
      const res = await fetch('/api/admin/users', { credentials: 'same-origin' })
      if (!res.ok) throw new Error((await res.json()).error || res.statusText)
      const data = await res.json()
      setUsers(data)
    } catch (err: any) {
      // eslint-disable-next-line no-console
      console.error('fetchUsers error', err)
    } finally {
      setLoadingUsers(false)
    }
  }

  React.useEffect(() => { void fetchUsers() }, [])
  React.useEffect(() => { void fetchDevices() }, [])
  React.useEffect(() => { try { localStorage.setItem('mapShowLabels', showLabels ? 'true' : 'false') } catch (e) {} }, [showLabels])

  React.useEffect(() => {
    // build averaged timeseries across all devices for charting
    if (!devices || devices.length === 0) { setChartDataAll([]); return }
    setLoadingChartAll(true)
    void (async () => {
      try {
        const res = await fetch(`/api/devices/aggregate?limit=48`, { credentials: 'same-origin' })
        if (!res.ok) {
          setChartDataAll([])
          return
        }
        const j = await res.json().catch(() => [])
        if (!Array.isArray(j)) {
          setChartDataAll([])
        } else if (Array.isArray(j) && j.length === 0) {
          // no aggregated timeseries available — fall back to latest-per-device and synthesize one data point
          try {
            const latestRes = await fetch('/api/devices/latest', { credentials: 'same-origin' })
            if (latestRes.ok) {
              const latest = await latestRes.json().catch(() => [])
              if (Array.isArray(latest) && latest.length > 0) {
                const temps: number[] = []
                const hums: number[] = []
                const soils: number[] = []
                latest.forEach((r: any) => {
                  if (r.temperature != null) temps.push(Number(r.temperature))
                  if (r.humidity != null) hums.push(Number(r.humidity))
                  if (r.soil_moisture != null) soils.push(Number(r.soil_moisture))
                })
                const avg = (arr: number[]) => arr.length ? arr.reduce((a, c) => a + c, 0) / arr.length : null
                const now = new Date().toISOString()
                setChartDataAll([{ ts: now, avgTemp: avg(temps), avgHumidity: avg(hums), avgSoil: avg(soils) }])
              } else {
                setChartDataAll([])
              }
            } else {
              setChartDataAll([])
            }
          } catch (e) {
            // eslint-disable-next-line no-console
            console.error('fallback latest readings failed', e)
            setChartDataAll([])
          }
        } else {
          // backend already returns ascending timestamps
          setChartDataAll(j.map((r: any) => ({ ts: r.ts, avgTemp: r.avgTemp, avgHumidity: r.avgHumidity, avgSoil: r.avgSoil })))
        }
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error('fetch aggregated readings failed', e)
        setChartDataAll([])
      } finally {
        setLoadingChartAll(false)
      }
    })()

    if (!devices || devices.length === 0) { setMapMarkers([]); return }
    const initial = devices.map(d => ({ id: d.id, lat: d.lat ?? d.latitude, lng: d.lng ?? d.longitude, label: d.label || d.name || d.id }))
    setMapMarkers(initial)

    // fetch aggregated latest readings once and map into markers
    void (async () => {
      try {
        const res = await fetch('/api/devices/latest', { credentials: 'same-origin' })
        if (!res.ok) return
        const latest = await res.json().catch(() => [])
        const byId: Record<string, any> = {}
        if (Array.isArray(latest)) latest.forEach((r: any) => { if (r && r.device_id) byId[String(r.device_id)] = r })
        const results = devices.map(d => {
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
  }, [devices])

  async function fetchDevices() {
    setLoadingDevices(true)
    try {
      const res = await fetch('/api/devices', { credentials: 'same-origin' })
      if (!res.ok) throw new Error((await res.json()).error || res.statusText)
      const data = await res.json()
      setDevices(data)
    } catch (err: any) {
      // eslint-disable-next-line no-console
      console.error('fetchDevices error', err)
    } finally {
      setLoadingDevices(false)
    }
  }

  // Debounced search handler for the header search input
  const searchTimeoutRef = React.useRef<number | null>(null)
  function handleDeviceQueryChange(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value
    setDeviceQuery(v)
    // debounce: if you want to re-query the server for results, trigger fetchDevices here
    if (searchTimeoutRef.current) window.clearTimeout(searchTimeoutRef.current)
    searchTimeoutRef.current = window.setTimeout(() => {
      // Optionally refresh from server if you want server-side filtering
      // void fetchDevices()
    }, 250) as unknown as number
  }

  async function handleCreateAdmin(e: React.FormEvent) {
    e.preventDefault()
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newAdmin, role: 'admin' }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || res.statusText)
      setNewAdmin({ name: '', email: '', password: '' })
      await fetchUsers()
    } catch (err: any) {
      // eslint-disable-next-line no-console
      console.error('create admin error', err)
      alert(err.message || 'Create admin failed')
    }
  }

  async function handleChangeRole(email: string, role: string) {
    if (!confirm(`Change role of ${email} to ${role}?`)) return
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, role }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || res.statusText)
      await fetchUsers()
    } catch (err: any) {
      // eslint-disable-next-line no-console
      console.error('role change error', err)
      alert(err.message || 'Role change failed')
    }
  }

  async function handleDeleteUser(email: string) {
    // prevent deleting the last admin from the client side
    const target = users.find(u => u.email === email)
    const adminCount = users.filter(u => u.role === 'admin').length
    if (target?.role === 'admin' && adminCount <= 1) {
      alert('Cannot delete the last admin account. Create another admin first.')
      return
    }

    if (!confirm(`Delete user ${email}? This cannot be undone.`)) return
    try {
      const res = await fetch('/api/admin/users', {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || res.statusText)
      await fetchUsers()
    } catch (err: any) {
      // eslint-disable-next-line no-console
      console.error('delete user error', err)
      alert(err.message || 'Delete user failed')
    }
  }

  function ProfileMenu() {
    const [open, setOpen] = React.useState(false)
    const [name, setName] = React.useState('')
    const [email, setEmail] = React.useState('')
    const [password, setPassword] = React.useState('')
    const profileBtnRef = React.useRef<HTMLButtonElement | null>(null)

    React.useEffect(() => {
      let mounted = true
      void fetch('/api/users/me', { credentials: 'same-origin' }).then(async (res) => {
        if (!res.ok) return
        const j = await res.json().catch(() => null)
        if (!mounted || !j) return
        setName(j.name || '')
        setEmail(j.email || '')
      }).catch(() => {})
      return () => { mounted = false }
    }, [])

    async function save() {
      try {
        const body: any = {}
        if (name) body.name = name
        if (password) body.password = password
        const res = await fetch('/api/users/me', { method: 'PATCH', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        const j = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(j.error || res.statusText)
        setPassword('')
        setOpen(false)
        alert('Profile updated')
      } catch (err: any) {
        // eslint-disable-next-line no-console
        console.error('save profile error', err)
        alert(err?.message || 'Save failed')
      }
    }

    async function logout() {
      try {
        await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' })
        window.location.href = '/login'
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error('logout error', err)
        alert('Logout failed')
      }
    }

    React.useEffect(() => {
      try {
        if (profileBtnRef.current) profileBtnRef.current.setAttribute('aria-expanded', open ? 'true' : 'false')
      } catch (e) {}
    }, [open])

    return (
      <div className="relative">
        <button ref={profileBtnRef} onClick={() => setOpen((s: boolean) => !s)} aria-haspopup="true" className="inline-flex items-center gap-2 rounded-md px-2 py-1 border">
          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center font-medium">{(name || 'A').charAt(0).toUpperCase()}</div>
          <svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" clipRule="evenodd"/></svg>
        </button>
        {open && (
          <div className="absolute right-0 mt-2 w-80 rounded-md bg-popover p-4 shadow-lg z-50">
            <div className="text-sm font-medium mb-2">Profile</div>
            <div className="grid gap-2">
              <label className="text-xs text-muted-foreground">Email</label>
              <input value={email} readOnly placeholder="you@example.com" aria-label="email" className="w-full rounded-md border px-2 py-2 bg-muted/10" />
              <label className="text-xs text-muted-foreground">Name</label>
              <input value={name} onChange={e => setName(e.target.value)} placeholder="Full name" aria-label="name" className="w-full rounded-md border px-2 py-2" />
              <label className="text-xs text-muted-foreground">New password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="New password (optional)" aria-label="password" className="w-full rounded-md border px-2 py-2" />
              <div className="flex items-center gap-2 mt-2">
                <button onClick={() => void save()} className="rounded-md bg-primary px-3 py-1 text-white text-sm">Save</button>
                <button onClick={() => void logout()} className="rounded-md border px-3 py-1 text-sm">Logout</button>
                <button onClick={() => setOpen(false)} className="ml-auto text-sm text-muted-foreground">Close</button>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Admin Dashboard</h1>
            <p className="text-sm text-muted-foreground">Overview of users, devices and system activity</p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <input placeholder="Search devices or users..." className="flex-1 sm:flex-none rounded-md border px-2 py-2 mr-2" onChange={(e) => setDeviceQuery(e.target.value)} value={deviceQuery} />
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => { void fetchUsers(); void fetchDevices() }}>Refresh</Button>
              {/* Seed button removed for safety */}
              <ProfileMenu />
            </div>
          </div>
        </header>

        {/* KPI row - responsive metric cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Total Devices</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm text-muted-foreground">All registered devices</div>
                </div>
                <div className="text-3xl sm:text-4xl font-extrabold text-right">{devices.length}</div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Active Alerts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm text-muted-foreground">Devices needing attention</div>
                </div>
                <div className="text-3xl sm:text-4xl font-extrabold text-right">{devices.filter(d => d.status === 'alert').length || 2}</div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Admins</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm text-muted-foreground">Administrative accounts</div>
                </div>
                <div className="text-3xl sm:text-4xl font-extrabold text-right">{users.filter(u => u.role === 'admin').length}</div>
              </div>
            </CardContent>
          </Card>
        </div>

        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Moisture / Temp</CardTitle>
              </CardHeader>
              <CardContent>
                <ChartContainer id="moisture" config={{ moisture: { label: 'Moisture' }, temp: { label: 'Temp' } }}>
                  <LineChart data={sampleData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Line dataKey="moisture" stroke="#23b14d" />
                    <Line dataKey="temp" stroke="#005c2b" />
                  </LineChart>
                </ChartContainer>
              </CardContent>
            </Card>

            {(loadingChartAll || (chartDataAll && chartDataAll.length > 0)) && (
              <Card>
                <CardHeader>
                  <CardTitle>All Devices — Avg Sensors</CardTitle>
                </CardHeader>
                <CardContent>
                  {loadingChartAll ? (
                    <div>Loading chart...</div>
                  ) : (
                    <ChartContainer id="all-devices" config={{ avgTemp: { label: 'Avg Temp' }, avgHumidity: { label: 'Avg Humidity' }, avgSoil: { label: 'Avg Soil' } }}>
                      <LineChart data={chartDataAll} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="ts" tickFormatter={(v) => v ? String(v).slice(11,19) : ''} />
                        <YAxis />
                        <Tooltip />
                        <Line dataKey="avgTemp" stroke="#ff4d4f" dot={false} />
                        <Line dataKey="avgHumidity" stroke="#23b14d" dot={false} />
                        <Line dataKey="avgSoil" stroke="#ff7f0e" dot={false} />
                      </LineChart>
                    </ChartContainer>
                  )}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Devices</CardTitle>
              </CardHeader>
                <CardContent>
                  <div className="mb-3">
                    <input placeholder="Search devices by id, label, owner..." value={deviceQuery} onChange={(e) => setDeviceQuery(e.target.value)} className="w-full rounded-md border px-2 py-2" />
                  </div>
                  {loadingDevices ? (
                    <div>Loading devices...</div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2 text-sm">
                          <label className="text-muted-foreground">Labels</label>
                          <button className={`rounded-md px-2 py-1 border text-sm ${showLabels ? 'bg-primary text-white' : ''}`} onClick={() => setShowLabels(s => !s)}>{showLabels ? 'On' : 'Off'}</button>
                        </div>
                        <div className="text-xs text-muted-foreground">Tip: press <strong>F</strong> to toggle fullscreen</div>
                      </div>
                      <Map center={MAP_CENTER} zoom={MAP_ZOOM} markers={[...devices.map(d => ({ id: d.id, lat: d.lat ?? d.latitude, lng: d.lng ?? d.longitude, label: d.label || d.name || d.id })), MSU_MARKER]} className="w-full h-96 md:h-160 rounded-md" showLabels={showLabels} />
                    </>
                  )}
                </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Devices</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <form onSubmit={async (e) => {
                    e.preventDefault()
                    try {
                      let deviceId = newDevice.id
                      if (!deviceId || deviceId.trim() === '') {
                        deviceId = (globalThis as any).crypto?.randomUUID?.() || `dev-${Date.now()}`
                      }
                      if (!deviceId) throw new Error('Device ID is required')
                      if (!Number.isFinite(Number(newDevice.latitude)) || !Number.isFinite(Number(newDevice.longitude))) throw new Error('Latitude and longitude are required')
                      const res = await fetch('/api/admin/devices', {
                        method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ ...newDevice, id: deviceId })
                      })
                      const j = await res.json()
                      if (!res.ok) throw new Error(j.error || res.statusText)
                      setNewDevice({ id: '', name: '', label: '', latitude: 0, longitude: 0, location: '', status: '', battery: '', owner_email: '' })
                      await fetchDevices()
                    } catch (err: any) {
                      // eslint-disable-next-line no-console
                      console.error('create device error', err)
                      alert(err.message || 'Create device failed')
                    }
                  }} className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
                    <input placeholder="Device ID" value={newDevice.id} onChange={(e) => setNewDevice(s => ({ ...s, id: e.target.value }))} className="w-full rounded-md border px-2 py-2" />
                    <input placeholder="Label" value={newDevice.label} onChange={(e) => setNewDevice(s => ({ ...s, label: e.target.value }))} className="w-full rounded-md border px-2 py-2 sm:col-span-2" />
                    <div className="sm:col-span-2 grid grid-cols-2 gap-2">
                      <input placeholder="Latitude" type="number" value={newDevice.latitude} onChange={(e) => setNewDevice(s => ({ ...s, latitude: parseFloat(e.target.value || '0') }))} className="w-full rounded-md border px-2 py-2" />
                      <input placeholder="Longitude" type="number" value={newDevice.longitude} onChange={(e) => setNewDevice(s => ({ ...s, longitude: parseFloat(e.target.value || '0') }))} className="w-full rounded-md border px-2 py-2" />
                    </div>
                    <div className="flex gap-2 sm:col-span-3 justify-end">
                      <Button type="submit">Create Device</Button>
                      <Button variant="outline" onClick={() => setNewDevice({ id: '', name: '', label: '', latitude: 0, longitude: 0, location: '', status: '', battery: '', owner_email: '' })}>Reset</Button>
                    </div>
                  </form>

                  <div className="overflow-y-auto max-h-48">
                    <table className="w-full text-sm">
                      <thead>
                        <tr>
                          <th className="text-left">ID</th>
                          <th className="text-left">Label</th>
                          <th className="text-left">Owner</th>
                          <th className="text-left">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(devices.filter(d => {
                          if (!deviceQuery) return true
                          const q = deviceQuery.toLowerCase()
                          return String(d.id || '').toLowerCase().includes(q) || String(d.label || '').toLowerCase().includes(q) || String(d.owner_email || d.ownerEmail || '').toLowerCase().includes(q)
                        })).map(d => (
                          <tr key={d.id} className="border-t">
                            <td className="py-2 font-mono">{d.id}</td>
                            <td>{d.label || d.name}</td>
                            <td>
                              <select aria-label={`owner-for-${d.id}`} defaultValue={(d.owner_email || d.ownerEmail || '')} onChange={async (e) => {
                                const owner = e.target.value || null
                                try {
                                  const res = await fetch('/api/admin/devices', { method: 'PATCH', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: d.id, owner_email: owner }) })
                                  const j = await res.json()
                                  if (!res.ok) throw new Error(j.error || res.statusText)
                                  await fetchDevices()
                                } catch (err: any) {
                                  // eslint-disable-next-line no-console
                                  console.error('assign owner error', err)
                                  alert(err.message || 'Assign failed')
                                }
                              }} className="rounded-md border px-2 py-1">
                                <option value="">(unassigned)</option>
                                {users.map(u => <option key={u.email} value={u.email}>{u.email}</option>)}
                              </select>
                            </td>
                            <td>
                              <div className="flex gap-2">
                                <Button size="sm" variant="destructive" onClick={async () => {
                                  if (!confirm(`Delete device ${d.id}?`)) return
                                  try {
                                    const res = await fetch('/api/admin/devices', { method: 'DELETE', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: d.id }) })
                                    const j = await res.json()
                                    if (!res.ok) throw new Error(j.error || res.statusText)
                                    await fetchDevices()
                                  } catch (err: any) {
                                    // eslint-disable-next-line no-console
                                    console.error('delete device error', err)
                                    alert(err.message || 'Delete failed')
                                  }
                                }}>Delete</Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </CardContent>
            </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Activity</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm">
                    {(devices.slice(0,5).map(d => ({ id: d.id, text: `Device ${d.id} reported ${d.status || 'ok'}`, time: '5m ago' }))).concat([
                      { id: 'a', text: 'Admin promoted user@example.com', time: '1h ago' }
                    ]).map(a => (
                      <li key={a.id} className="flex items-start justify-between">
                        <div className="text-sm">{a.text}</div>
                        <div className="text-xs text-muted-foreground pl-4">{a.time}</div>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            
              
          </div>

          <aside>
            <Card>
              <CardHeader>
                <CardTitle>Admin Management</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <form onSubmit={handleCreateAdmin} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input className="w-full rounded-md border px-2 py-2" placeholder="Name" value={newAdmin.name} onChange={(e) => setNewAdmin(s => ({ ...s, name: e.target.value }))} />
                    <input className="w-full rounded-md border px-2 py-2" placeholder="Email" value={newAdmin.email} onChange={(e) => setNewAdmin(s => ({ ...s, email: e.target.value }))} />
                    <input className="w-full rounded-md border px-2 py-2 sm:col-span-2" placeholder="Password" type="password" value={newAdmin.password} onChange={(e) => setNewAdmin(s => ({ ...s, password: e.target.value }))} />
                    <div className="flex gap-2 sm:col-span-2">
                      <Button type="submit">Create Admin</Button>
                      <Button variant="outline" onClick={() => setNewAdmin({ name: '', email: '', password: '' })}>Reset</Button>
                    </div>
                  </form>

                  <div>
                    <h3 className="text-sm font-medium mb-2">User Accounts</h3>
                    {loadingUsers ? (
                      <div>Loading...</div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto">
                        {users.map(u => (
                          <div key={u.email} className="border rounded-md p-3 bg-popover">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="font-mono text-sm truncate">{u.email}</div>
                                <div className="text-sm font-medium truncate">{u.name || '—'}</div>
                                <div className="text-xs text-muted-foreground">Role: {u.role || 'user'}</div>
                              </div>
                              <div className="flex flex-col items-end gap-2">
                                {u.role !== 'admin' ? (
                                  <Button size="sm" onClick={() => handleChangeRole(u.email, 'admin')}>Promote</Button>
                                ) : (
                                  <Button size="sm" variant="outline" onClick={() => handleChangeRole(u.email, 'user')}>Demote</Button>
                                )}
                                <Button size="sm" variant="destructive" onClick={() => handleDeleteUser(u.email)}>Delete</Button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Devices moved to its own card below */}
                </div>
              </CardContent>
            </Card>
            
            <Card className="mt-4">
              <CardHeader>
                <CardTitle>Quick Links</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-2">
                  <a className="text-sm text-primary hover:underline" href="/admin">Dashboard</a>
                  <a className="text-sm text-primary hover:underline" href="/admin/users">Users</a>
                  <a className="text-sm text-primary hover:underline" href="/admin/devices">Devices</a>
                  <a className="text-sm text-primary hover:underline" href="/admin/exports">Exports</a>
                </div>
              </CardContent>
            </Card>

            <Card className="mt-4">
              <CardHeader>
                <CardTitle>Export</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="text-sm text-muted-foreground">Export devices CSV</div>
                  <Button onClick={async () => { const res = await fetch('/api/admin/devices?export=csv', { credentials: 'same-origin' }); if (!res.ok) { alert('Export failed') } else { const blob = await res.blob(); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'devices.csv'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url) } }}>Export</Button>
                </div>
              </CardContent>
            </Card>
            
            
          </aside>
        </section>
      </div>
      <footer className="max-w-7xl mx-auto pt-6 text-center text-sm text-muted-foreground">
        © 2025 AgriSense — Admin console
      </footer>
    </div>
  )
}
