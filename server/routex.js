// RouteX Indoor Navigation Integration Architecture (Created by Krishna)
// Simulated multi-floor graph-based pathfinding for VEYORAK AI prototype.

export function buildMallFloorGraph(shops = []) {
  // Base mall floor layout (4 floors: 0=Ground, 1=First, 2=Second, 3=Third)
  // Coordinates are normalized to a 800x440 SVG floorplan canvas.
  const nodes = {
    'QR-NORTH': { id: 'QR-NORTH', floor: 0, x: 90, y: 220, label: 'North Gate QR Checkpoint', type: 'qr_entrance' },
    'QR-SOUTH': { id: 'QR-SOUTH', floor: 0, x: 710, y: 220, label: 'South Gate QR Checkpoint', type: 'qr_entrance' },
    'F0-ATRIUM': { id: 'F0-ATRIUM', floor: 0, x: 400, y: 220, label: 'Ground Atrium Hub', type: 'corridor' },
    'F0-WEST': { id: 'F0-WEST', floor: 0, x: 230, y: 220, label: 'Ground West Corridor', type: 'corridor' },
    'F0-EAST': { id: 'F0-EAST', floor: 0, x: 570, y: 220, label: 'Ground East Corridor', type: 'corridor' },
    'F0-LIFT': { id: 'F0-LIFT', floor: 0, x: 400, y: 110, label: 'Central Lift Lobby (GF)', type: 'lift' },
    'F0-STAIRS': { id: 'F0-STAIRS', floor: 0, x: 400, y: 330, label: 'Main Escalator / Stairs (GF)', type: 'stairs' },

    'F1-ATRIUM': { id: 'F1-ATRIUM', floor: 1, x: 400, y: 220, label: '1st Floor Atrium', type: 'corridor' },
    'F1-WEST': { id: 'F1-WEST', floor: 1, x: 230, y: 220, label: '1st Floor West Walk', type: 'corridor' },
    'F1-EAST': { id: 'F1-EAST', floor: 1, x: 570, y: 220, label: '1st Floor East Walk', type: 'corridor' },
    'F1-LIFT': { id: 'F1-LIFT', floor: 1, x: 400, y: 110, label: 'Central Lift Lobby (1F)', type: 'lift' },
    'F1-STAIRS': { id: 'F1-STAIRS', floor: 1, x: 400, y: 330, label: 'Main Escalator / Stairs (1F)', type: 'stairs' },

    'F2-ATRIUM': { id: 'F2-ATRIUM', floor: 2, x: 400, y: 220, label: '2nd Floor Food & Café Plaza', type: 'corridor' },
    'F2-WEST': { id: 'F2-WEST', floor: 2, x: 230, y: 220, label: '2nd Floor West Wing', type: 'corridor' },
    'F2-EAST': { id: 'F2-EAST', floor: 2, x: 570, y: 220, label: '2nd Floor East Wing', type: 'corridor' },
    'F2-LIFT': { id: 'F2-LIFT', floor: 2, x: 400, y: 110, label: 'Central Lift Lobby (2F)', type: 'lift' },
    'F2-STAIRS': { id: 'F2-STAIRS', floor: 2, x: 400, y: 330, label: 'Main Escalator / Stairs (2F)', type: 'stairs' },

    'F3-ATRIUM': { id: 'F3-ATRIUM', floor: 3, x: 400, y: 220, label: '3rd Floor Entertainment Deck', type: 'corridor' },
    'F3-WEST': { id: 'F3-WEST', floor: 3, x: 230, y: 220, label: '3rd Floor West Wing', type: 'corridor' },
    'F3-EAST': { id: 'F3-EAST', floor: 3, x: 570, y: 220, label: '3rd Floor East Wing', type: 'corridor' },
    'F3-LIFT': { id: 'F3-LIFT', floor: 3, x: 400, y: 110, label: 'Central Lift Lobby (3F)', type: 'lift' },
    'F3-STAIRS': { id: 'F3-STAIRS', floor: 3, x: 400, y: 330, label: 'Main Escalator / Stairs (3F)', type: 'stairs' },
  };

  const edges = [];
  const addEdge = (a, b, distanceMeters, mode = 'walk') => {
    edges.push({ from: a, to: b, distance: distanceMeters, mode });
    edges.push({ from: b, to: a, distance: distanceMeters, mode });
  };

  addEdge('QR-NORTH', 'F0-WEST', 18);
  addEdge('QR-SOUTH', 'F0-EAST', 18);

  for (let f = 0; f <= 3; f++) {
    addEdge(`F${f}-WEST`, `F${f}-ATRIUM`, 22);
    addEdge(`F${f}-ATRIUM`, `F${f}-EAST`, 22);
    addEdge(`F${f}-ATRIUM`, `F${f}-LIFT`, 14);
    addEdge(`F${f}-ATRIUM`, `F${f}-STAIRS`, 14);
  }

  // Vertical connections (lifts = accessible, stairs = standard)
  for (let f = 0; f < 3; f++) {
    addEdge(`F${f}-LIFT`, `F${f + 1}-LIFT`, 10, 'lift');
    addEdge(`F${f}-STAIRS`, `F${f + 1}-STAIRS`, 15, 'stairs');
  }

  // Place mall shops onto west/east bays per floor
  const slotPositions = [
    { dx: 180, dy: 95, anchor: 'WEST' },
    { dx: 260, dy: 345, anchor: 'WEST' },
    { dx: 540, dy: 95, anchor: 'EAST' },
    { dx: 620, dy: 345, anchor: 'EAST' },
    { dx: 120, dy: 345, anchor: 'WEST' },
    { dx: 680, dy: 95, anchor: 'EAST' },
  ];

  const floorCounters = { 0: 0, 1: 0, 2: 0, 3: 0 };
  const shopNodes = [];

  for (const shop of shops) {
    const f = Math.min(3, Math.max(0, Number(shop.floor_number ?? 0)));
    const idx = floorCounters[f] % slotPositions.length;
    floorCounters[f] += 1;
    const slot = slotPositions[idx];
    const nodeId = `SHOP-${shop.id}`;
    nodes[nodeId] = {
      id: nodeId,
      shopId: shop.id,
      floor: f,
      x: slot.dx,
      y: slot.dy,
      label: `${shop.name} (${shop.shop_number || `F${f}-0${idx + 1}`})`,
      shopName: shop.name,
      shopNumber: shop.shop_number || `F${f}-0${idx + 1}`,
      category: shop.category,
      type: 'shop',
    };
    addEdge(nodeId, `F${f}-${slot.anchor}`, 12);
    shopNodes.push(nodes[nodeId]);
  }

  return { nodes, edges, shopNodes };
}

export function findRouteXPath({ shops, fromNodeId, toNodeId, accessibleOnly = false }) {
  const { nodes, edges, shopNodes } = buildMallFloorGraph(shops);
  if (!nodes[fromNodeId] || !nodes[toNodeId]) {
    return null;
  }

  const dist = {};
  const prev = {};
  const prevEdge = {};
  const visited = new Set();

  for (const id of Object.keys(nodes)) {
    dist[id] = Infinity;
  }
  dist[fromNodeId] = 0;

  while (true) {
    let u = null;
    let minD = Infinity;
    for (const id of Object.keys(nodes)) {
      if (!visited.has(id) && dist[id] < minD) {
        minD = dist[id];
        u = id;
      }
    }
    if (!u || u === toNodeId) break;
    visited.add(u);

    for (const edge of edges) {
      if (edge.from !== u) continue;
      if (accessibleOnly && edge.mode === 'stairs') continue;
      const alt = dist[u] + edge.distance;
      if (alt < dist[edge.to]) {
        dist[edge.to] = alt;
        prev[edge.to] = u;
        prevEdge[edge.to] = edge;
      }
    }
  }

  if (dist[toNodeId] === Infinity) return null;

  const path = [];
  let curr = toNodeId;
  while (curr) {
    path.unshift(nodes[curr]);
    curr = prev[curr];
  }

  const steps = [];
  const floorNames = ['Ground Floor', 'First Floor', 'Second Floor', 'Third Floor'];
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    const edge = prevEdge[b.id];
    if (b.floor !== a.floor) {
      const modeLabel = edge?.mode === 'lift' ? 'Elevator / Lift (Accessible)' : 'Escalator / Stairs';
      steps.push({
        floor: a.floor,
        instruction: `Take the ${modeLabel} from ${floorNames[a.floor]} to ${floorNames[b.floor]}.`,
        distanceMeters: edge?.distance || 12,
        mode: edge?.mode || 'vertical',
      });
    } else {
      steps.push({
        floor: a.floor,
        instruction: `Proceed along ${floorNames[a.floor]} from ${a.label} toward ${b.label}.`,
        distanceMeters: edge?.distance || 15,
        mode: 'walk',
      });
    }
  }

  const totalDistanceMeters = Math.round(dist[toNodeId]);
  const estimatedWalkSeconds = Math.max(15, Math.round(totalDistanceMeters / 1.1));

  return {
    poweredBy: 'RouteX – Future Integration (Created by Krishna)',
    simulationNotice:
      'Simulated indoor route guidance prototype. Live phone IMU/BLE/camera QR positioning is planned for future RouteX integration.',
    accessibleOnly,
    from: nodes[fromNodeId],
    to: nodes[toNodeId],
    totalDistanceMeters,
    estimatedWalkSeconds,
    path,
    steps,
    allNodes: Object.values(nodes),
    shopNodes,
  };
}
