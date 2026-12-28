export function latLonToTile(lat, lon, z) {
  const n = Math.pow(2, z);
  const x = Math.floor(((lon + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  );
  return { x, y };
}

export function tileBounds(z, x, y) {
  const n = Math.pow(2, z);
  const lonLeft = (x / n) * 360 - 180;
  const lonRight = ((x + 1) / n) * 360 - 180;
  const latTop = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI;
  const latBottom = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 1)) / n))) * 180) / Math.PI;
  return [
    [latBottom, lonLeft],
    [latTop, lonRight],
  ];
}

export function decodePolyline6(encoded) {
  const coords = [];
  let index = 0;
  let lat = 0;
  let lon = 0;
  while (index < encoded.length) {
    let b;
    let shift = 0;
    let result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lon += result & 1 ? ~(result >> 1) : result >> 1;

    coords.push([lat / 1e6, lon / 1e6]);
  }
  return coords;
}

export function formatDuration(sec) {
  if (sec == null || Number.isNaN(sec)) return '--';
  if (sec < 60) return `${Math.round(sec)} giây`;
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  if (m < 60) return `${m}p ${s > 0 ? `${s}s` : ''}`.trim();
  const h = Math.floor(m / 60);
  return `${h}g ${m % 60}p`;
}

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function highlightJson(obj) {
  const raw = typeof obj === 'string' ? obj : JSON.stringify(obj, null, 2);
  const escaped = escapeHtml(raw);
  return escaped.replace(
    /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
    (match) => {
      let cls = 'num';
      if (/^"/.test(match)) {
        cls = /:$/.test(match) ? 'key' : 'str';
      } else if (/true|false/.test(match)) {
        cls = 'bool';
      } else if (/null/.test(match)) {
        cls = 'null';
      }
      return `<span class="${cls}">${match}</span>`;
    }
  );
}

export function buildTileUrl(baseUrl, tile) {
  const clean = baseUrl.trim().replace(/\/+$/, '');
  const q = tile.verbose ? '?verbose=true' : '';
  return `${clean}/tile/${tile.z}/${tile.x}/${tile.y}.mvt${q}`;
}

export function buildCurl(baseUrl, endpoint, rawJson, tile) {
  const clean = baseUrl.trim().replace(/\/+$/, '');
  if (endpoint.id === 'tile') {
    return `curl -i "${buildTileUrl(clean, tile)}" --output tile_${tile.z}_${tile.x}_${tile.y}.mvt`;
  }
  if (endpoint.method === 'GET') {
    return `curl "${clean}${endpoint.path}"`;
  }
  let body = (rawJson || '').trim();
  try {
    body = JSON.stringify(JSON.parse(body));
  } catch {
    // keep raw text when invalid JSON
  }
  return `curl -X POST "${clean}${endpoint.path}" \\\n  -H "Content-Type: application/json" \\\n  -d '${body.replace(/'/g, "'\\''")}'`;
}

export function roundCoord(n) {
  return Number(Number(n).toFixed(6));
}
