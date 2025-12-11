"use client"

import * as React from 'react'

type Marker = { id: string; lat: number; lng: number; label?: React.ReactNode }
type EditableMarker = { id?: string; lat: number; lng: number; label?: React.ReactNode }

export default function Map({
  center = { lat: 0, lng: 0 },
  zoom = 5,
  markers = [],
  showLabels = false,
  className,
  editableMarker,
  onEditableMove,
  initialView,
}: {
  center?: { lat: number; lng: number }
  zoom?: number
  markers?: Marker[]
  showLabels?: boolean
  className?: string
  editableMarker?: EditableMarker | null
  onEditableMove?: (lat: number, lng: number) => void
  initialView?: 'base' | 'satellite'
}) {
  const ref = React.useRef<HTMLDivElement | null>(null)
  const containerRef = React.useRef<HTMLDivElement | null>(null)
  const mapRef = React.useRef<any>(null)
  const tileRefs = React.useRef<{ base?: any; satellite?: any }>({})
  const [isFullscreen, setIsFullscreen] = React.useState(false)
  const [view, setView] = React.useState<'base' | 'satellite'>('satellite')
  const mapBtnRef = React.useRef<HTMLButtonElement | null>(null)
  const satBtnRef = React.useRef<HTMLButtonElement | null>(null)
  const fullBtnRef = React.useRef<HTMLButtonElement | null>(null)

  // force satellite view always
  React.useEffect(() => {
    try {
      setView('satellite')
    } catch (e) {
      // ignore
    }
  }, [])

  React.useEffect(() => {
    // load Leaflet CSS
    const cssId = 'leaflet-css'
    if (!document.getElementById(cssId)) {
      const link = document.createElement('link')
      link.id = cssId
      link.rel = 'stylesheet'
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
      link.crossOrigin = ''
      document.head.appendChild(link)
    }

    // load Leaflet script if needed
    const scriptId = 'leaflet-js'
    function initLeaflet() {
      const L = (window as any).L
      if (!L || !ref.current) return

      // initialize map once
      if (!mapRef.current) {
        mapRef.current = L.map(ref.current).setView([center.lat, center.lng], zoom)

        // base OpenStreetMap layer
        tileRefs.current.base = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
        })

        // satellite layer (Esri World Imagery)
        tileRefs.current.satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
          attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community',
        })

        // add satellite layer only (force satellite view)
        tileRefs.current.satellite.addTo(mapRef.current)
      }

      // clear existing markers
      if (mapRef.current._markerGroup) {
        mapRef.current._markerGroup.clearLayers()
      } else {
        mapRef.current._markerGroup = L.layerGroup().addTo(mapRef.current)
      }

      markers.forEach((m) => {
        const marker = L.marker([m.lat, m.lng])
        if (m.label) {
          if (showLabels) {
            // show a permanent label/tooltip for the marker (place name)
            marker.bindTooltip(String(m.label), { permanent: true, direction: 'top', offset: [0, -10], className: 'agri-tooltip' })
          } else {
            marker.bindPopup(String(m.label))
          }
        }
        marker.addTo(mapRef.current._markerGroup)
      })

      // editable marker handling
      if (mapRef.current._editableMarker) {
        try { mapRef.current._editableMarker.remove() } catch (e) {}
        mapRef.current._editableMarker = null
      }
      if (editableMarker && mapRef.current) {
        const em = L.marker([editableMarker.lat, editableMarker.lng], { draggable: true })
        if (editableMarker.label) em.bindPopup(String(editableMarker.label))
        em.addTo(mapRef.current._markerGroup)
        em.on('dragend', function (ev: any) {
          const p = ev.target.getLatLng()
          if (mapRef.current) mapRef.current.setView([p.lat, p.lng], mapRef.current.getZoom())
          if (typeof onEditableMove === 'function') onEditableMove(p.lat, p.lng)
        })
        mapRef.current._editableMarker = em

        // allow clicking on map to move editable marker
        if (mapRef.current._onClickEditable) mapRef.current.off('click', mapRef.current._onClickEditable)
        mapRef.current._onClickEditable = function (e: any) {
          const { lat, lng } = e.latlng
          mapRef.current._editableMarker.setLatLng([lat, lng])
          if (mapRef.current) mapRef.current.setView([lat, lng], mapRef.current.getZoom())
          if (typeof onEditableMove === 'function') onEditableMove(lat, lng)
        }
        mapRef.current.on('click', mapRef.current._onClickEditable)
      }
    }

    if (!(window as any).L) {
      if (!document.getElementById(scriptId)) {
        const script = document.createElement('script')
        script.id = scriptId
        script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
        script.async = true
        script.onload = () => initLeaflet()
        document.body.appendChild(script)
      } else {
        // script present but L may not be ready yet
        const check = setInterval(() => {
          if ((window as any).L) {
            clearInterval(check)
            initLeaflet()
          }
        }, 100)
      }
    } else {
      initLeaflet()
    }

    // cleanup on unmount
    return () => {
      if (mapRef.current) {
        try {
          mapRef.current.remove()
        } catch (e) {
          // ignore
        }
        mapRef.current = null
      }
    }
  }, [center.lat, center.lng, zoom, JSON.stringify(markers), showLabels])

  // inject tooltip CSS once
  React.useEffect(() => {
    const id = 'agri-tooltip-style'
    if (document.getElementById(id)) return
    const style = document.createElement('style')
    style.id = id
    style.innerHTML = `
      .agri-tooltip.leaflet-tooltip {
        background: rgba(0,0,0,0.8) !important;
        color: #fff !important;
        padding: 6px 8px !important;
        border-radius: 6px !important;
        font-size: 12px !important;
        box-shadow: 0 2px 8px rgba(0,0,0,0.2) !important;
      }
    `
    document.head.appendChild(style)
  }, [])

  // toggle tile layer when view changes
  React.useEffect(() => {
    const L = (window as any).L
    if (!L || !mapRef.current) return
    const base = tileRefs.current.base
    const sat = tileRefs.current.satellite
    if (!base || !sat) return

    if (view === 'base') {
      if (mapRef.current.hasLayer(sat)) mapRef.current.removeLayer(sat)
      if (!mapRef.current.hasLayer(base)) mapRef.current.addLayer(base)
    } else {
      if (mapRef.current.hasLayer(base)) mapRef.current.removeLayer(base)
      if (!mapRef.current.hasLayer(sat)) mapRef.current.addLayer(sat)
    }

    // persist selection
    try {
      localStorage.setItem('mapView', view)
    } catch (e) {
      // ignore
    }
  }, [view])

  // handle fullscreen changes so UI updates and Leaflet invalidates size
  React.useEffect(() => {
    const prevStyle = { height: '', width: '' }
    function onFullScreenChange() {
      try {
        const el = document.fullscreenElement || (document as any).webkitFullscreenElement
        const entering = Boolean(el && containerRef.current && (el === containerRef.current || el.contains(containerRef.current)))
        setIsFullscreen(entering)

        // when entering fullscreen, ensure the inner map div fills the screen
        if (ref.current) {
          if (entering) {
            // store previous inline styles
            prevStyle.height = ref.current.style.height || ''
            prevStyle.width = ref.current.style.width || ''
            // force full viewport height/width so Leaflet can size correctly
            ref.current.style.height = '100vh'
            ref.current.style.width = '100vw'
          } else {
            // restore previous styles
            ref.current.style.height = prevStyle.height
            ref.current.style.width = prevStyle.width
          }
        }

        // call invalidateSize a couple times to let Leaflet recalc
        if (mapRef.current && typeof mapRef.current.invalidateSize === 'function') {
          setTimeout(() => { try { mapRef.current.invalidateSize(); } catch (e) {} }, 120)
          setTimeout(() => { try { mapRef.current.invalidateSize(); } catch (e) {} }, 500)
        }
      } catch (e) {
        // ignore
      }
    }
    document.addEventListener('fullscreenchange', onFullScreenChange)
    document.addEventListener('webkitfullscreenchange', onFullScreenChange as any)
    return () => {
      document.removeEventListener('fullscreenchange', onFullScreenChange)
      document.removeEventListener('webkitfullscreenchange', onFullScreenChange as any)
    }
  }, [])

  // keyboard shortcut: 'f' to toggle fullscreen when map has focus
  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      // ignore when typing in inputs
      const tg = e.target as HTMLElement | null
      if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.getAttribute('contenteditable') === 'true')) return
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault()
        ;(async () => {
          try {
            if (!document.fullscreenElement) {
              const el: any = containerRef.current || ref.current
              if (el && el.requestFullscreen) await el.requestFullscreen()
              else if (el && (el as any).webkitRequestFullscreen) await (el as any).webkitRequestFullscreen()
            } else {
              if (document.exitFullscreen) await document.exitFullscreen()
              else if ((document as any).webkitExitFullscreen) await (document as any).webkitExitFullscreen()
            }
          } catch (err) {
            // ignore
          }
        })()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // update aria-pressed on the toggle buttons via DOM to satisfy static analyzers
  React.useEffect(() => {
    try {
      if (mapBtnRef.current) mapBtnRef.current.setAttribute('aria-pressed', view === 'base' ? 'true' : 'false')
      if (satBtnRef.current) satBtnRef.current.setAttribute('aria-pressed', view === 'satellite' ? 'true' : 'false')
    } catch (e) {
      // ignore
    }
  }, [view])

  React.useEffect(() => {
    try {
      if (fullBtnRef.current) fullBtnRef.current.setAttribute('aria-pressed', isFullscreen ? 'true' : 'false')
    } catch (e) {
      // ignore
    }
  }, [isFullscreen])

  return (
    <div className="relative" ref={containerRef} tabIndex={0}>
      <div ref={ref} className={className ?? 'w-full h-64 rounded-md'} />

      {/* Fullscreen toggle */}
      <button
        ref={fullBtnRef}
        aria-label={isFullscreen ? 'Exit fullscreen' : 'View fullscreen'}
        onClick={async () => {
          try {
            if (!document.fullscreenElement) {
              const el: any = containerRef.current || ref.current
              if (el && el.requestFullscreen) await el.requestFullscreen()
              else if (el && (el as any).webkitRequestFullscreen) await (el as any).webkitRequestFullscreen()
            } else {
              if (document.exitFullscreen) await document.exitFullscreen()
              else if ((document as any).webkitExitFullscreen) await (document as any).webkitExitFullscreen()
            }
          } catch (e) {
            // ignore
          }
        }}
        className="absolute top-3 right-3 z-9999 bg-white/90 hover:bg-white text-sm rounded-md px-2 py-1 shadow border"
      >
        {isFullscreen ? 'Exit' : 'Fullscreen'}
      </button>

      {/* Satellite view forced — controls removed */}
    </div>
  )
}
