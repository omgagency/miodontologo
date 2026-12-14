"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, CircleMarker } from "react-leaflet";

export type MapPoint = { id: number | string; lat: number; lng: number; title: string; href?: string; subtitle?: string; urgent?: boolean };

const icon = (urgent?: boolean) =>
  L.divIcon({
    className: "",
    html: `<div style="background:${urgent ? "#b4230f" : "#25392c"};width:26px;height:26px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,.4)"></div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 26],
    popupAnchor: [0, -24],
  });

export default function MapView({
  points,
  center,
  zoom = 14,
  user,
  className = "h-80 w-full",
}: {
  points: MapPoint[];
  center: [number, number];
  zoom?: number;
  user?: [number, number] | null;
  className?: string;
}) {
  return (
    <MapContainer center={center} zoom={zoom} scrollWheelZoom={false} className={`${className} z-0 rounded-xl`}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {user && <CircleMarker center={user} radius={8} pathOptions={{ color: "#2563eb", fillOpacity: 0.8 }} />}
      {points.map((p) => (
        <Marker key={p.id} position={[p.lat, p.lng]} icon={icon(p.urgent)}>
          <Popup>
            <strong>{p.href ? <a href={p.href}>{p.title}</a> : p.title}</strong>
            {p.subtitle && <div>{p.subtitle}</div>}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
