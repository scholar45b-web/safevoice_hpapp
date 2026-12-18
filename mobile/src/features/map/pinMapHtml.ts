import { LEAFLET_CSS, LEAFLET_JS } from './leafletBundle';

/** Kuching city centre, shown when there is no pin yet. */
export const DEFAULT_CENTRE = { latitude: 1.5535, longitude: 110.3593 };

/**
 * One page with Leaflet and OpenStreetMap tiles. Tapping or dragging posts {lat, lng} back to the app;
 * the app calls window.setPin(lat, lng) when GPS or typed coordinates move the pin.
 */
export function pinMapHtml(pin: { latitude: number; longitude: number } | null, pinColour: string): string {
  const start = pin ?? DEFAULT_CENTRE;
  return `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<style>${LEAFLET_CSS}
html,body,#map{margin:0;height:100%;width:100%;}
.pin{width:22px;height:22px;border-radius:11px;background:${pinColour};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.5);}
</style></head><body><div id="map"></div>
<script>${LEAFLET_JS}</script>
<script>
var map = L.map('map', { zoomControl: true }).setView([${start.latitude}, ${start.longitude}], ${pin ? 17 : 12});
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19, attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);
var icon = L.divIcon({ className: '', html: '<div class="pin"></div>', iconSize: [22, 22], iconAnchor: [11, 11] });
var marker = null;
function send(ll) { window.ReactNativeWebView.postMessage(JSON.stringify({ lat: ll.lat, lng: ll.lng })); }
function place(lat, lng) {
  if (!marker) {
    marker = L.marker([lat, lng], { icon: icon, draggable: true }).addTo(map);
    marker.on('dragend', function () { send(marker.getLatLng()); });
  } else marker.setLatLng([lat, lng]);
}
${pin ? `place(${pin.latitude}, ${pin.longitude});` : ''}
map.on('click', function (e) { place(e.latlng.lat, e.latlng.lng); send(e.latlng); });
window.setPin = function (lat, lng) { place(lat, lng); map.setView([lat, lng], Math.max(map.getZoom(), 17)); };
window.clearPin = function () { if (marker) { map.removeLayer(marker); marker = null; } };
</script></body></html>`;
}
