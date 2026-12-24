// assets/js/floor_map.js
// Interactive Floor Map, Booth Inspector, Search, and Indoor Wayfinding for Retro-Mation Venue Page

document.addEventListener('DOMContentLoaded', () => {
    const dataScript = document.getElementById('floor-map-data');
    const svg = document.getElementById('fm-svg');
    const viewport = document.getElementById('fm-viewport');
    const stage = document.getElementById('fm-svg-stage');
    const routeLayer = document.getElementById('fm-route-layer');
    const tooltip = document.getElementById('fm-tooltip');
    const inspectorCard = document.getElementById('fm-inspector-card');
    const directionsCard = document.getElementById('fm-directions-card');
    const routeSummary = document.getElementById('fm-route-summary');
    const routeStepsList = document.getElementById('fm-route-steps');
    const startSelect = document.getElementById('fm-start-select');
    const endSelect = document.getElementById('fm-end-select');
    const swapBtn = document.getElementById('fm-swap-route');
    const clearRouteBtn = document.getElementById('fm-clear-route');
    const searchInput = document.getElementById('fm-search-input');
    const searchClearBtn = document.getElementById('fm-search-clear');
    const searchDropdown = document.getElementById('fm-search-results');
    const zoomInBtn = document.getElementById('fm-zoom-in');
    const zoomOutBtn = document.getElementById('fm-zoom-out');
    const zoomResetBtn = document.getElementById('fm-zoom-reset');
    const wayfinderBar = document.getElementById('fm-wayfinder-bar');
    const toggleWayfinderBtn = document.getElementById('fm-toggle-wayfinder');
    const toggleStepsBtn = document.getElementById('fm-toggle-steps');

    if (!dataScript || !svg || !viewport || !routeLayer) return;

    let mapData;
    try {
        mapData = JSON.parse(dataScript.textContent);
    } catch (err) {
        console.error('Failed to parse floor map data:', err);
        return;
    }

    const SVG_NS = 'http://www.w3.org/2000/svg';

    // Index booths and landmarks by nodeId
    const boothsById = new Map();
    const landmarksById = new Map();
    (mapData.booths || []).forEach(b => boothsById.set(b.nodeId, b));
    (mapData.landmarks || []).forEach(l => landmarksById.set(l.id, l));

    // --- Walkable Navigation Graph (matching poster SVG geometry) ---
    const WAYPOINTS = {
        // Landmarks & Foyer
        'entrance':       { x: 450, y: 682, zone: 'Main Foyer', label: 'Main Entrance' },
        'foyer-w-door':   { x: 234, y: 682, zone: 'Main Foyer', label: 'Left Hall Door' },
        'foyer-w-corner': { x: 116, y: 682, zone: 'Main Foyer', label: 'Left Booth Corridor' },
        'foyer-e-door':   { x: 666, y: 682, zone: 'Main Foyer', label: 'Right Hall Door' },
        'foyer-e-corner': { x: 785, y: 682, zone: 'Main Foyer', label: 'Right Booth Corridor' },
        'game-station':   { x: 785, y: 712, zone: 'Foyer', label: 'Game Station' },

        // Main Auditorium Aisles & Landmarks
        'hall-sw':        { x: 234, y: 616, zone: 'Main Hall', label: 'Left Hall Entrance' },
        'sponsorship':    { x: 326, y: 586, zone: 'Main Hall', label: 'Sponsorship Booth' },
        'hall-rear-c':    { x: 450, y: 582, zone: 'Main Hall', label: 'Rear Hall Aisle' },
        'photobooth':     { x: 576, y: 582, zone: 'Main Hall', label: 'Photobooth' },
        'hall-se':        { x: 666, y: 616, zone: 'Main Hall', label: 'Right Hall Entrance' },

        'hall-w-low':     { x: 194, y: 562, zone: 'Main Hall', label: 'Left Hall Aisle' },
        'hall-w-mid':     { x: 194, y: 416, zone: 'Main Hall', label: 'Left Side Door' },
        'hall-w-top':     { x: 194, y: 192, zone: 'Front of Stage', label: 'Front-Left Stage' },
        'main-stage':     { x: 450, y: 192, zone: 'Front of Stage', label: 'Main Stage' },
        'hall-e-top':     { x: 704, y: 192, zone: 'Front of Stage', label: 'Front-Right Stage' },
        'hall-e-up':      { x: 704, y: 264, zone: 'Main Hall', label: 'Upper Right Side Door' },
        'hall-e-low':     { x: 704, y: 544, zone: 'Main Hall', label: 'Lower Right Side Door' },

        // Left Booth Corridor Spine (x = 116)
        'w-18':           { x: 116, y: 662, zone: 'Left Booth Aisle', label: 'Booth 18' },
        'w-6':            { x: 116, y: 628, zone: 'Left Booth Aisle', label: 'Booth 6' },
        'w-3':            { x: 116, y: 590, zone: 'Left Booth Aisle', label: 'Booth 3' },
        'w-5':            { x: 116, y: 556, zone: 'Left Booth Aisle', label: 'Booth 5' },
        'w-2':            { x: 116, y: 518, zone: 'Left Booth Aisle', label: 'Booth 2' },
        'w-4':            { x: 116, y: 484, zone: 'Left Booth Aisle', label: 'Booth 4' },
        'w-1':            { x: 116, y: 446, zone: 'Left Booth Aisle', label: 'Booth 1' },
        'w-door':         { x: 116, y: 416, zone: 'Left Booth Aisle', label: 'Left Side Doorway' },

        // Right Booth Corridor Spine (x = 785)
        'e-11-17':        { x: 785, y: 622, zone: 'Right Booth Aisle', label: 'Booths 11 & 17' },
        'e-door-low':     { x: 785, y: 544, zone: 'Right Booth Aisle', label: 'Lower Right Doorway' },
        'e-16':           { x: 785, y: 540, zone: 'Right Booth Aisle', label: 'Booth 16' },
        'e-10':           { x: 785, y: 476, zone: 'Right Booth Aisle', label: 'Booth 10' },
        'e-15':           { x: 785, y: 454, zone: 'Right Booth Aisle', label: 'Booth 15' },
        'e-9':            { x: 785, y: 404, zone: 'Right Booth Aisle', label: 'Booth 9' },
        'e-14':           { x: 785, y: 368, zone: 'Right Booth Aisle', label: 'Booth 14' },
        'e-8':            { x: 785, y: 332, zone: 'Right Booth Aisle', label: 'Booth 8' },
        'e-13':           { x: 785, y: 282, zone: 'Right Booth Aisle', label: 'Booth 13' },
        'e-door-up':      { x: 785, y: 264, zone: 'Right Booth Aisle', label: 'Upper Right Doorway' },
        'e-7-12':         { x: 785, y: 196, zone: 'Right Booth Aisle', label: 'Booths 7 & 12' },

        // Booth Front Anchor Points
        'booth-1':        { x: 96,  y: 446, zone: 'Left Booth Aisle', label: 'Booth 1', isBooth: true },
        'booth-2':        { x: 96,  y: 518, zone: 'Left Booth Aisle', label: 'Booth 2', isBooth: true },
        'booth-3':        { x: 96,  y: 590, zone: 'Left Booth Aisle', label: 'Booth 3', isBooth: true },
        'booth-18':       { x: 96,  y: 662, zone: 'Left Booth Aisle', label: 'Booth 18', isBooth: true },
        'booth-4':        { x: 136, y: 484, zone: 'Left Booth Aisle', label: 'Booth 4', isBooth: true },
        'booth-5':        { x: 136, y: 556, zone: 'Left Booth Aisle', label: 'Booth 5', isBooth: true },
        'booth-6':        { x: 136, y: 628, zone: 'Left Booth Aisle', label: 'Booth 6', isBooth: true },

        'booth-7':        { x: 766, y: 196, zone: 'Right Booth Aisle', label: 'Booth 7', isBooth: true },
        'booth-8':        { x: 766, y: 332, zone: 'Right Booth Aisle', label: 'Booth 8', isBooth: true },
        'booth-9':        { x: 766, y: 404, zone: 'Right Booth Aisle', label: 'Booth 9', isBooth: true },
        'booth-10':       { x: 766, y: 476, zone: 'Right Booth Aisle', label: 'Booth 10', isBooth: true },
        'booth-11':       { x: 766, y: 622, zone: 'Right Booth Aisle', label: 'Booth 11', isBooth: true },

        'booth-12':       { x: 804, y: 196, zone: 'Right Booth Aisle', label: 'Booth 12', isBooth: true },
        'booth-13':       { x: 804, y: 282, zone: 'Right Booth Aisle', label: 'Booth 13', isBooth: true },
        'booth-14':       { x: 804, y: 368, zone: 'Right Booth Aisle', label: 'Booth 14', isBooth: true },
        'booth-15':       { x: 804, y: 454, zone: 'Right Booth Aisle', label: 'Booth 15', isBooth: true },
        'booth-16':       { x: 804, y: 540, zone: 'Right Booth Aisle', label: 'Booth 16', isBooth: true },
        'booth-17':       { x: 804, y: 622, zone: 'Right Booth Aisle', label: 'Booth 17', isBooth: true }
    };

    const EDGES = [
        // Main Foyer
        ['entrance', 'foyer-w-door'],
        ['foyer-w-door', 'foyer-w-corner'],
        ['entrance', 'foyer-e-door'],
        ['foyer-e-door', 'foyer-e-corner'],
        ['foyer-e-corner', 'game-station'],

        // Hall Entrances (through doors)
        ['foyer-w-door', 'hall-sw'],
        ['foyer-e-door', 'hall-se'],

        // Rear Hall Cross-Aisle
        ['hall-sw', 'sponsorship'],
        ['sponsorship', 'hall-rear-c'],
        ['hall-rear-c', 'photobooth'],
        ['photobooth', 'hall-se'],

        // Auditorium Side Aisles & Front-of-Stage
        ['hall-sw', 'hall-w-low'],
        ['hall-w-low', 'hall-w-mid'],
        ['hall-w-mid', 'hall-w-top'],
        ['hall-w-top', 'main-stage'],
        ['main-stage', 'hall-e-top'],
        ['hall-e-top', 'hall-e-up'],
        ['hall-e-up', 'hall-e-low'],
        ['hall-e-low', 'hall-se'],

        // Side Doors connecting Corridors <-> Main Hall
        ['w-door', 'hall-w-mid'],
        ['e-door-low', 'hall-e-low'],
        ['e-door-up', 'hall-e-up'],

        // West Corridor Spine
        ['foyer-w-corner', 'w-18'],
        ['w-18', 'w-6'],
        ['w-6', 'w-3'],
        ['w-3', 'w-5'],
        ['w-5', 'w-2'],
        ['w-2', 'w-4'],
        ['w-4', 'w-1'],
        ['w-1', 'w-door'],

        // East Corridor Spine
        ['foyer-e-corner', 'e-11-17'],
        ['e-11-17', 'e-door-low'],
        ['e-door-low', 'e-16'],
        ['e-16', 'e-10'],
        ['e-10', 'e-15'],
        ['e-15', 'e-9'],
        ['e-9', 'e-14'],
        ['e-14', 'e-8'],
        ['e-8', 'e-13'],
        ['e-13', 'e-door-up'],
        ['e-door-up', 'e-7-12'],

        // Booth connections to their corridor spine
        ['booth-18', 'w-18'],
        ['booth-6',  'w-6'],
        ['booth-3',  'w-3'],
        ['booth-5',  'w-5'],
        ['booth-2',  'w-2'],
        ['booth-4',  'w-4'],
        ['booth-1',  'w-1'],

        ['booth-11', 'e-11-17'],
        ['booth-17', 'e-11-17'],
        ['booth-16', 'e-16'],
        ['booth-10', 'e-10'],
        ['booth-15', 'e-15'],
        ['booth-9',  'e-9'],
        ['booth-14', 'e-14'],
        ['booth-8',  'e-8'],
        ['booth-13', 'e-13'],
        ['booth-7',  'e-7-12'],
        ['booth-12', 'e-7-12']
    ];

    // Build adjacency list with Euclidean weights
    const GRAPH = {};
    Object.keys(WAYPOINTS).forEach(id => { GRAPH[id] = []; });
    EDGES.forEach(([a, b]) => {
        const na = WAYPOINTS[a];
        const nb = WAYPOINTS[b];
        if (!na || !nb) return;
        const dist = Math.hypot(nb.x - na.x, nb.y - na.y);
        GRAPH[a].push({ to: b, dist });
        GRAPH[b].push({ to: a, dist });
    });

    // Nodes located inside the main auditorium hall.
    // Booth-to-booth and foyer-to-booth routes stay strictly outside in the
    // booth corridors & Main Foyer so visitors do not cut through the auditorium.
    const INSIDE_HALL_NODES = new Set([
        'hall-sw', 'sponsorship', 'hall-rear-c', 'photobooth', 'hall-se',
        'hall-w-low', 'hall-w-mid', 'hall-w-top', 'main-stage',
        'hall-e-top', 'hall-e-up', 'hall-e-low'
    ]);

    // Dijkstra shortest path
    function findShortestPath(startId, endId) {
        if (!GRAPH[startId] || !GRAPH[endId]) return null;
        if (startId === endId) return { path: [startId], distance: 0 };

        const allowInsideHall = INSIDE_HALL_NODES.has(startId) || INSIDE_HALL_NODES.has(endId);

        const dist = {};
        const prev = {};
        const unvisited = new Set(
            Object.keys(GRAPH).filter(id => allowInsideHall || !INSIDE_HALL_NODES.has(id))
        );

        unvisited.forEach(k => { dist[k] = Infinity; });
        dist[startId] = 0;

        while (unvisited.size > 0) {
            let current = null;
            let best = Infinity;
            unvisited.forEach(node => {
                if (dist[node] < best) {
                    best = dist[node];
                    current = node;
                }
            });

            if (current === null || best === Infinity) break;
            if (current === endId) break;
            unvisited.delete(current);

            GRAPH[current].forEach(edge => {
                if (!unvisited.has(edge.to)) return;
                const alt = dist[current] + edge.dist;
                if (alt < dist[edge.to]) {
                    dist[edge.to] = alt;
                    prev[edge.to] = current;
                }
            });
        }

        if (dist[endId] === Infinity) return null;

        const path = [];
        let u = endId;
        while (u) {
            path.unshift(u);
            u = prev[u];
        }
        return { path, distance: dist[endId] };
    }

    // --- State ---
    let selectedNodeId = null;
    let startNodeId = 'entrance';
    let endNodeId = '';
    let walkerAnimId = null;

    // Zoom & Pan state
    let scale = 1;
    let panX = 0;
    let panY = 0;
    let isPanning = false;
    let panStartX = 0;
    let panStartY = 0;
    let panOriginX = 0;
    let panOriginY = 0;

    // --- Populate From / To Selectors ---
    function populateSelects() {
        const landmarkGroup = [
            { id: 'entrance', label: 'Main Entrance (Foyer)' },
            { id: 'main-stage', label: 'Main Stage' },
            { id: 'sponsorship', label: 'Sponsorship Booth' },
            { id: 'photobooth', label: 'Photobooth' },
            { id: 'game-station', label: 'Game Station' }
        ];

        const boothsSorted = [...(mapData.booths || [])].sort((a, b) => a.id - b.id);

        function fillSelect(selectEl, includeEmpty) {
            selectEl.replaceChildren();
            if (includeEmpty) {
                const emptyOpt = document.createElement('option');
                emptyOpt.value = '';
                emptyOpt.textContent = '— Choose destination —';
                selectEl.appendChild(emptyOpt);
            }

            const lmOptGroup = document.createElement('optgroup');
            lmOptGroup.label = 'Hall Landmarks';
            landmarkGroup.forEach(lm => {
                const opt = document.createElement('option');
                opt.value = lm.id;
                opt.textContent = lm.label;
                lmOptGroup.appendChild(opt);
            });
            selectEl.appendChild(lmOptGroup);

            const boothOptGroup = document.createElement('optgroup');
            boothOptGroup.label = 'Student Booths (1–18)';
            boothsSorted.forEach(b => {
                const opt = document.createElement('option');
                opt.value = b.nodeId;
                const titles = (b.students || []).map(s => s.project_title).filter(Boolean);
                const uniqueTitles = [...new Set(titles)];
                opt.textContent = `Booth ${b.id} — ${uniqueTitles.join(' / ')}`;
                boothOptGroup.appendChild(opt);
            });
            selectEl.appendChild(boothOptGroup);
        }

        fillSelect(startSelect, false);
        fillSelect(endSelect, true);
        startSelect.value = startNodeId;
        endSelect.value = endNodeId;
    }

    // --- Helper: Readable Name for any Node ---
    function getNodeDisplayName(nodeId) {
        if (boothsById.has(nodeId)) {
            return `Booth ${boothsById.get(nodeId).id}`;
        }
        if (landmarksById.has(nodeId)) {
            return landmarksById.get(nodeId).name;
        }
        return WAYPOINTS[nodeId] ? WAYPOINTS[nodeId].label : nodeId;
    }

    // --- Turn-by-Turn Human Directions ---
    function buildTurnByTurnSteps(path) {
        if (!path || path.length < 2) return [];
        const steps = [];
        const startName = getNodeDisplayName(path[0]);
        const endName = getNodeDisplayName(path[path.length - 1]);

        steps.push(`Start at ${startName}.`);

        // If starting from a booth and walking along the corridor spine, mention the initial direction
        const startWp = WAYPOINTS[path[0]];
        if (startWp && startWp.isBooth && path.length >= 3) {
            const spineStart = WAYPOINTS[path[1]];
            const spineNext = WAYPOINTS[path[2]];
            if (spineStart && spineNext && spineStart.y !== spineNext.y) {
                const dir = spineNext.y < spineStart.y ? 'north' : 'south';
                steps.push(`Head ${dir} along the ${startWp.zone}.`);
            }
        }

        let prevZone = WAYPOINTS[path[0]].zone;

        for (let i = 1; i < path.length - 1; i++) {
            const curr = WAYPOINTS[path[i]];
            const prev = WAYPOINTS[path[i - 1]];
            const next = WAYPOINTS[path[i + 1]];

            // Doorway transitions
            if ((path[i] === 'hall-sw' && path[i - 1] === 'foyer-w-door') ||
                (path[i] === 'hall-se' && path[i - 1] === 'foyer-e-door')) {
                steps.push(`Enter the Main Hall through the ${path[i] === 'hall-sw' ? 'West' : 'East'} Hall Door.`);
                prevZone = curr.zone;
                continue;
            }
            if ((path[i] === 'foyer-w-door' && path[i - 1] === 'hall-sw') ||
                (path[i] === 'foyer-e-door' && path[i - 1] === 'hall-se')) {
                steps.push(`Exit into the Main Foyer via the ${path[i] === 'foyer-w-door' ? 'West' : 'East'} Hall Door.`);
                prevZone = curr.zone;
                continue;
            }
            if ((path[i] === 'hall-w-mid' && path[i - 1] === 'w-door') ||
                (path[i] === 'w-door' && path[i - 1] === 'hall-w-mid')) {
                const into = path[i] === 'hall-w-mid' ? 'Main Hall (West Aisle)' : 'West Booth Corridor';
                steps.push(`Go through the West Side Door near Booth 4 into the ${into}.`);
                prevZone = curr.zone;
                continue;
            }
            if ((path[i] === 'hall-e-low' && path[i - 1] === 'e-door-low') ||
                (path[i] === 'e-door-low' && path[i - 1] === 'hall-e-low')) {
                const into = path[i] === 'hall-e-low' ? 'Main Hall (East Aisle)' : 'East Booth Corridor';
                steps.push(`Go through the Lower East Side Door (between Booths 10 & 11) into the ${into}.`);
                prevZone = curr.zone;
                continue;
            }
            if ((path[i] === 'hall-e-up' && path[i - 1] === 'e-door-up') ||
                (path[i] === 'e-door-up' && path[i - 1] === 'hall-e-up')) {
                const into = path[i] === 'hall-e-up' ? 'Main Hall (East Aisle)' : 'East Booth Corridor';
                steps.push(`Go through the Upper East Side Door (between Booths 7 & 8) into the ${into}.`);
                prevZone = curr.zone;
                continue;
            }

            // Zone transitions
            if (curr.zone !== prevZone) {
                if (curr.zone === 'Left Booth Aisle' || curr.zone === 'Right Booth Aisle') {
                    const dir = next.y < curr.y ? 'up' : 'down';
                    steps.push(`Walk ${dir} the ${curr.zone}.`);
                } else if (curr.zone === 'Front of Stage') {
                    steps.push(`Walk across the front-of-stage aisle.`);
                } else if (curr.zone === 'Main Foyer') {
                    const dir = next.x < prev.x ? 'left' : 'right';
                    steps.push(`Walk ${dir} across the Main Foyer.`);
                } else if (curr.zone === 'Main Hall') {
                    const dir = next.y < curr.y ? 'forward toward the stage' : 'back toward the rear hall';
                    steps.push(`Walk ${dir} inside the Main Hall.`);
                }
                prevZone = curr.zone;
            }
        }

        steps.push(`Arrive at ${endName}.`);

        // Deduplicate consecutive identical steps
        return steps.filter((s, idx) => idx === 0 || s !== steps[idx - 1]);
    }

    // --- Render Animated SVG Route ---
    function createSvgPin(x, y, pulseClass, outerR, outerFill, innerR, innerFill) {
        const g = document.createElementNS(SVG_NS, 'g');
        g.setAttribute('transform', `translate(${x}, ${y})`);

        const pulse = document.createElementNS(SVG_NS, 'circle');
        pulse.setAttribute('r', String(outerR + 6));
        pulse.setAttribute('class', pulseClass);
        g.appendChild(pulse);

        const outer = document.createElementNS(SVG_NS, 'circle');
        outer.setAttribute('r', String(outerR));
        outer.setAttribute('fill', outerFill);
        outer.setAttribute('stroke', '#010002');
        outer.setAttribute('stroke-width', '2.5');
        g.appendChild(outer);

        const inner = document.createElementNS(SVG_NS, 'circle');
        inner.setAttribute('r', String(innerR));
        inner.setAttribute('fill', innerFill);
        g.appendChild(inner);

        return g;
    }

    function clearRouteVisuals() {
        if (walkerAnimId) {
            cancelAnimationFrame(walkerAnimId);
            walkerAnimId = null;
        }
        routeLayer.replaceChildren();
        svg.querySelectorAll('.fm-node').forEach(el => {
            el.classList.remove('is-route-start', 'is-route-end');
        });
        directionsCard.hidden = true;
        clearRouteBtn.hidden = true;
    }

    function renderRoute(startId, endId) {
        clearRouteVisuals();
        if (!startId || !endId || startId === endId) return;

        const result = findShortestPath(startId, endId);
        if (!result || result.path.length < 2) return;

        const { path } = result;
        const points = path.map(id => WAYPOINTS[id]);

        // Build smooth SVG path string
        const dStr = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

        // 1. Dark casing line for contrast over any background
        const casing = document.createElementNS(SVG_NS, 'path');
        casing.setAttribute('d', dStr);
        casing.setAttribute('class', 'fm-route-casing');
        routeLayer.appendChild(casing);

        // 2. Animated neon dashed line
        const line = document.createElementNS(SVG_NS, 'path');
        line.setAttribute('d', dStr);
        line.setAttribute('class', 'fm-route-line');
        line.setAttribute('filter', 'url(#fm-neon-glow)');
        routeLayer.appendChild(line);

        // 3. Start marker (cyan beacon)
        const startPt = points[0];
        routeLayer.appendChild(createSvgPin(startPt.x, startPt.y, 'fm-pin-pulse-start', 7, '#007AB3', 2.5, '#F9EECE'));

        // 4. Destination marker (red/gold beacon)
        const endPt = points[points.length - 1];
        routeLayer.appendChild(createSvgPin(endPt.x, endPt.y, 'fm-pin-pulse-end', 8, '#D13328', 3, '#F6CB0B'));

        // 5. Animated pixel traveler dot gliding along the route (skip animation under reduced motion)
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!prefersReducedMotion) {
            const walker = document.createElementNS(SVG_NS, 'circle');
            walker.setAttribute('r', '5.5');
            walker.setAttribute('class', 'fm-route-walker');
            routeLayer.appendChild(walker);

            const totalLen = line.getTotalLength();
            const durationMs = Math.max(2200, Math.min(6000, totalLen * 5));
            let startTime = null;

            function animateWalker(ts) {
                if (!startTime) startTime = ts;
                const progress = ((ts - startTime) % durationMs) / durationMs;
                const pt = line.getPointAtLength(progress * totalLen);
                walker.setAttribute('cx', pt.x);
                walker.setAttribute('cy', pt.y);
                walkerAnimId = requestAnimationFrame(animateWalker);
            }
            walkerAnimId = requestAnimationFrame(animateWalker);
        }

        // Highlight start & end SVG nodes
        const startEl = svg.querySelector(`.fm-node[data-node-id="${startId}"]`);
        const endEl = svg.querySelector(`.fm-node[data-node-id="${endId}"]`);
        if (startEl) startEl.classList.add('is-route-start');
        if (endEl) endEl.classList.add('is-route-end');

        // Populate turn-by-turn directions card (no walk distance or time)
        routeSummary.textContent = `${getNodeDisplayName(startId)} → ${getNodeDisplayName(endId)}`;

        const steps = buildTurnByTurnSteps(path);
        routeStepsList.replaceChildren();
        steps.forEach(stepText => {
            const li = document.createElement('li');
            li.textContent = stepText;
            routeStepsList.appendChild(li);
        });

        directionsCard.hidden = false;
        clearRouteBtn.hidden = false;
        if (wayfinderBar) {
            wayfinderBar.hidden = false;
            if (toggleWayfinderBtn) {
                toggleWayfinderBtn.setAttribute('aria-expanded', 'true');
                toggleWayfinderBtn.classList.add('is-active');
            }
        }
    }

    if (toggleWayfinderBtn && wayfinderBar) {
        toggleWayfinderBtn.addEventListener('click', () => {
            const willOpen = wayfinderBar.hidden;
            wayfinderBar.hidden = !willOpen;
            toggleWayfinderBtn.setAttribute('aria-expanded', String(willOpen));
            toggleWayfinderBtn.classList.toggle('is-active', willOpen);
        });
    }

    if (toggleStepsBtn && routeStepsList) {
        toggleStepsBtn.addEventListener('click', () => {
            const willOpen = routeStepsList.hidden;
            routeStepsList.hidden = !willOpen;
            toggleStepsBtn.setAttribute('aria-expanded', String(willOpen));
            toggleStepsBtn.textContent = willOpen ? 'Steps ▴' : 'Steps ▾';
        });
    }

    // --- Inspector Card Rendering ---
    function createEl(tag, className, text) {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (text !== undefined && text !== null) el.textContent = text;
        return el;
    }

    function renderBoothInspector(booth) {
        inspectorCard.replaceChildren();

        const header = createEl('div', 'fm-insp-header');
        header.appendChild(createEl('h3', 'fm-booth-heading', `Booth ${booth.id}`));

        const actions = createEl('div', 'fm-insp-actions');
        const navHereBtn = createEl('button', 'fm-action-btn fm-action-primary', 'Navigate Here');
        navHereBtn.type = 'button';
        navHereBtn.addEventListener('click', () => {
            if (startNodeId === booth.nodeId) {
                startNodeId = 'entrance';
                startSelect.value = 'entrance';
            }
            endNodeId = booth.nodeId;
            endSelect.value = booth.nodeId;
            renderRoute(startNodeId, endNodeId);
        });

        const startHereBtn = createEl('button', 'fm-action-btn fm-action-secondary', 'Set as Start');
        startHereBtn.type = 'button';
        startHereBtn.addEventListener('click', () => {
            startNodeId = booth.nodeId;
            startSelect.value = booth.nodeId;
            if (endNodeId === booth.nodeId) {
                endNodeId = '';
                endSelect.value = '';
                clearRouteVisuals();
            } else if (endNodeId) {
                renderRoute(startNodeId, endNodeId);
            }
        });

        actions.appendChild(navHereBtn);
        actions.appendChild(startHereBtn);
        header.appendChild(actions);
        inspectorCard.appendChild(header);

        const list = createEl('div', 'fm-students-list');
        (booth.students || []).forEach(student => {
            const card = createEl('article', 'fm-student-card');

            const top = createEl('div', 'fm-student-top');
            const img = document.createElement('img');
            img.src = student.photo_url;
            img.alt = student.student_name;
            img.className = 'fm-student-avatar';
            img.loading = 'lazy';
            top.appendChild(img);

            const meta = createEl('div', 'fm-student-meta');
            meta.appendChild(createEl('h4', 'fm-project-title', student.project_title));
            meta.appendChild(createEl('div', 'fm-student-name', student.student_name));

            const tags = createEl('div', 'fm-meta-tags');
            if (student.genre) {
                tags.appendChild(createEl('span', 'fm-meta-tag', student.genre));
            }
            if (student.runtime) {
                tags.appendChild(createEl('span', 'fm-meta-tag fm-meta-runtime', student.runtime));
            }
            meta.appendChild(tags);
            top.appendChild(meta);
            card.appendChild(top);

            if (student.short_description) {
                card.appendChild(createEl('p', 'fm-student-desc', student.short_description));
            }

            const link = document.createElement('a');
            link.href = student.project_url;
            link.className = 'fm-project-link';
            link.textContent = 'View Project';
            link.setAttribute('aria-label', `View project ${student.project_title} by ${student.student_name}`);
            card.appendChild(link);

            list.appendChild(card);
        });

        inspectorCard.appendChild(list);
    }

    function renderLandmarkInspector(lm) {
        inspectorCard.replaceChildren();

        const header = createEl('div', 'fm-insp-header');
        header.appendChild(createEl('h3', 'fm-booth-heading', lm.name));
        header.appendChild(createEl('p', 'fm-landmark-desc', lm.description));

        const actions = createEl('div', 'fm-insp-actions');
        const navHereBtn = createEl('button', 'fm-action-btn fm-action-primary', 'Navigate Here');
        navHereBtn.type = 'button';
        navHereBtn.addEventListener('click', () => {
            if (startNodeId === lm.id) {
                startNodeId = lm.id === 'entrance' ? 'main-stage' : 'entrance';
                startSelect.value = startNodeId;
            }
            endNodeId = lm.id;
            endSelect.value = lm.id;
            renderRoute(startNodeId, endNodeId);
        });

        const startHereBtn = createEl('button', 'fm-action-btn fm-action-secondary', 'Set as Start');
        startHereBtn.type = 'button';
        startHereBtn.addEventListener('click', () => {
            startNodeId = lm.id;
            startSelect.value = lm.id;
            if (endNodeId === lm.id) {
                endNodeId = '';
                endSelect.value = '';
                clearRouteVisuals();
            } else if (endNodeId) {
                renderRoute(startNodeId, endNodeId);
            }
        });

        actions.appendChild(navHereBtn);
        actions.appendChild(startHereBtn);
        header.appendChild(actions);
        inspectorCard.appendChild(header);
    }

    function selectNode(nodeId, autoRoute) {
        selectedNodeId = nodeId;
        svg.querySelectorAll('.fm-node').forEach(el => {
            el.classList.toggle('is-selected', el.dataset.nodeId === nodeId);
        });

        if (boothsById.has(nodeId)) {
            renderBoothInspector(boothsById.get(nodeId));
        } else if (landmarksById.has(nodeId)) {
            renderLandmarkInspector(landmarksById.get(nodeId));
        }

        if (autoRoute && startNodeId && startNodeId !== nodeId) {
            endNodeId = nodeId;
            endSelect.value = nodeId;
            renderRoute(startNodeId, endNodeId);
        }
    }

    // --- Hover Tooltip (fine desktop pointer only — never pops up on mobile touch) ---
    const supportsHoverTooltip = window.matchMedia('(hover: hover) and (pointer: fine)');

    function showTooltip(nodeEl, clientX, clientY) {
        if (!supportsHoverTooltip.matches) return;
        const nodeId = nodeEl.dataset.nodeId;
        let htmlTitle = '';
        let htmlLines = [];

        if (boothsById.has(nodeId)) {
            const b = boothsById.get(nodeId);
            htmlTitle = `Booth ${b.id}`;
            htmlLines = (b.students || []).map(s => s.project_title);
        } else if (landmarksById.has(nodeId)) {
            const l = landmarksById.get(nodeId);
            htmlTitle = l.name;
            htmlLines = [];
        } else {
            return;
        }

        tooltip.replaceChildren();
        tooltip.appendChild(createEl('div', 'fm-tt-title', htmlTitle));
        htmlLines.forEach(line => tooltip.appendChild(createEl('div', 'fm-tt-line', line)));
        tooltip.hidden = false;

        const stageRect = stage.getBoundingClientRect();
        let left = clientX - stageRect.left + 14;
        let top = clientY - stageRect.top - 12;

        // Keep tooltip inside stage bounds
        const ttW = tooltip.offsetWidth || 200;
        const ttH = tooltip.offsetHeight || 60;
        if (left + ttW > stageRect.width - 8) left = clientX - stageRect.left - ttW - 14;
        if (top + ttH > stageRect.height - 8) top = stageRect.height - ttH - 8;
        if (top < 8) top = 8;
        if (left < 8) left = 8;

        tooltip.style.left = `${left}px`;
        tooltip.style.top = `${top}px`;
    }

    function hideTooltip() {
        tooltip.hidden = true;
    }

    // Attach click, keyboard, and hover listeners to all interactive SVG nodes
    svg.querySelectorAll('.fm-node').forEach(nodeEl => {
        nodeEl.addEventListener('click', (e) => {
            e.stopPropagation();
            selectNode(nodeEl.dataset.nodeId, false);
        });

        nodeEl.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                selectNode(nodeEl.dataset.nodeId, false);
            }
        });

        nodeEl.addEventListener('mousemove', (e) => {
            if (!isPanning) showTooltip(nodeEl, e.clientX, e.clientY);
        });

        nodeEl.addEventListener('mouseleave', hideTooltip);
    });

    // Quick jump chips in empty state
    inspectorCard.addEventListener('click', (e) => {
        const chip = e.target.closest('[data-jump-node]');
        if (chip) {
            selectNode(chip.dataset.jumpNode, false);
        }
    });

    // --- Wayfinder Controls ---
    startSelect.addEventListener('change', () => {
        startNodeId = startSelect.value;
        if (endNodeId && startNodeId !== endNodeId) {
            renderRoute(startNodeId, endNodeId);
        } else {
            clearRouteVisuals();
        }
    });

    endSelect.addEventListener('change', () => {
        endNodeId = endSelect.value;
        if (endNodeId && startNodeId && startNodeId !== endNodeId) {
            selectNode(endNodeId, false);
            renderRoute(startNodeId, endNodeId);
        } else {
            clearRouteVisuals();
        }
    });

    swapBtn.addEventListener('click', () => {
        if (!endNodeId) return;
        const tmp = startNodeId;
        startNodeId = endNodeId;
        endNodeId = tmp;
        startSelect.value = startNodeId;
        endSelect.value = endNodeId;
        renderRoute(startNodeId, endNodeId);
    });

    clearRouteBtn.addEventListener('click', () => {
        endNodeId = '';
        endSelect.value = '';
        clearRouteVisuals();
    });

    // --- Search Functionality ---
    function normalizeSearchText(str) {
        return (str || '')
            .toLowerCase()
            .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'")
            .replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function buildSearchIndex() {
        const items = [];
        (mapData.booths || []).forEach(b => {
            (b.students || []).forEach(s => {
                items.push({
                    nodeId: b.nodeId,
                    boothId: b.id,
                    title: s.project_title,
                    subtitle: `${s.student_name} • Booth ${b.id}`,
                    haystack: normalizeSearchText(`booth ${b.id} ${b.wing} ${s.student_name} ${s.project_title} ${s.genre}`)
                });
            });
        });
        (mapData.landmarks || []).forEach(l => {
            items.push({
                nodeId: l.id,
                boothId: null,
                title: l.name,
                subtitle: `${l.zone} • Landmark`,
                haystack: normalizeSearchText(`${l.name} ${l.zone} ${l.badge} ${l.description}`)
            });
        });
        return items;
    }

    const searchIndex = buildSearchIndex();

    function updateSearchHighlights(matchedNodeIds) {
        svg.querySelectorAll('.fm-node').forEach(el => {
            const match = matchedNodeIds.has(el.dataset.nodeId);
            el.classList.toggle('is-search-match', match);
            el.classList.toggle('is-search-dimmed', matchedNodeIds.size > 0 && !match);
        });
    }

    function runSearch(query) {
        const q = normalizeSearchText(query);
        searchClearBtn.hidden = q.length === 0;

        if (!q) {
            searchDropdown.hidden = true;
            searchDropdown.replaceChildren();
            updateSearchHighlights(new Set());
            return;
        }

        const matches = searchIndex.filter(item => item.haystack.includes(q));
        const matchedNodes = new Set(matches.map(m => m.nodeId));
        updateSearchHighlights(matchedNodes);

        searchDropdown.replaceChildren();
        if (matches.length === 0) {
            const emptyLi = createEl('li', 'fm-search-empty', 'No matching student, film, or landmark found.');
            searchDropdown.appendChild(emptyLi);
        } else {
            matches.slice(0, 8).forEach(m => {
                const li = document.createElement('li');
                li.className = 'fm-search-item';
                li.role = 'option';
                li.tabIndex = 0;
                li.appendChild(createEl('span', 'fm-search-item-title', m.title));
                li.appendChild(createEl('span', 'fm-search-item-sub', m.subtitle));

                const pick = () => {
                    selectNode(m.nodeId, true);
                    searchDropdown.hidden = true;
                    updateSearchHighlights(new Set());
                };
                li.addEventListener('click', pick);
                li.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        pick();
                    }
                });
                searchDropdown.appendChild(li);
            });
        }
        searchDropdown.hidden = false;
    }

    searchInput.addEventListener('input', () => runSearch(searchInput.value));
    searchInput.addEventListener('focus', () => {
        if (searchInput.value.trim()) runSearch(searchInput.value);
    });
    searchClearBtn.addEventListener('click', () => {
        searchInput.value = '';
        runSearch('');
        searchInput.focus();
    });
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.fm-search-wrap')) {
            searchDropdown.hidden = true;
        }
    });

    // --- Zoom & Pan Controls ---
    function applyTransform() {
        // Clamp pan so map stays in view
        const maxPanX = 450 * (scale - 1);
        const maxPanY = 420 * (scale - 1);
        panX = Math.max(-maxPanX, Math.min(maxPanX, panX));
        panY = Math.max(-maxPanY, Math.min(maxPanY, panY));
        const cx = 450;
        const cy = 420;
        viewport.setAttribute(
            'transform',
            `translate(${cx + panX} ${cy + panY}) scale(${scale}) translate(${-cx} ${-cy})`
        );
        stage.classList.toggle('is-zoomed', scale > 1);
    }

    function setZoom(newScale) {
        scale = Math.max(1, Math.min(2.6, Number(newScale.toFixed(2))));
        if (scale === 1) {
            panX = 0;
            panY = 0;
        }
        applyTransform();
    }

    zoomInBtn.addEventListener('click', () => setZoom(scale + 0.35));
    zoomOutBtn.addEventListener('click', () => setZoom(scale - 0.35));
    zoomResetBtn.addEventListener('click', () => setZoom(1));

    stage.addEventListener('pointerdown', (e) => {
        if (scale <= 1) return;
        if (e.target.closest('.fm-node')) return;
        isPanning = true;
        panStartX = e.clientX;
        panStartY = e.clientY;
        panOriginX = panX;
        panOriginY = panY;
        stage.setPointerCapture(e.pointerId);
        hideTooltip();
    });

    stage.addEventListener('pointermove', (e) => {
        if (!isPanning) return;
        const rect = svg.getBoundingClientRect();
        const ratioX = 900 / rect.width;
        const ratioY = 840 / rect.height;
        panX = panOriginX + (e.clientX - panStartX) * ratioX;
        panY = panOriginY + (e.clientY - panStartY) * ratioY;
        applyTransform();
    });

    stage.addEventListener('pointerup', (e) => {
        if (!isPanning) return;
        isPanning = false;
        try { stage.releasePointerCapture(e.pointerId); } catch (_) {}
    });

    // --- Init & Deep Link Support ---
    populateSelects();

    const urlParams = new URLSearchParams(window.location.search);
    const boothParam = urlParams.get('booth');
    const fromParam = urlParams.get('from');
    const toParam = urlParams.get('to');

    if (fromParam && WAYPOINTS[fromParam]) {
        startNodeId = fromParam;
        startSelect.value = fromParam;
    }

    if (boothParam) {
        const targetNode = boothParam.startsWith('booth-') ? boothParam : `booth-${boothParam}`;
        if (boothsById.has(targetNode)) {
            selectNode(targetNode, true);
        }
    } else if (toParam && WAYPOINTS[toParam]) {
        selectNode(toParam, true);
    }
});
