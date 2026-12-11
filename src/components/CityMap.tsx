import { useEffect, useMemo, useRef, useState } from 'react';
import { Building2, ChevronDown, ChevronRight, Coins, LockKeyhole, MapPin, Minus, Plus, Sparkles, Trees, X, ZoomIn } from 'lucide-react';
import './city-map.css';

type Catalog = { code: string; name: string; district: string; description: string; cost: number; unlock_level: number; color: string; icon: string };
type Owned = { id: string; building_code: string; stage: number; invested_energy: number };
type DistrictName = 'Residential' | 'Knowledge' | 'Innovation' | 'Nature' | 'Commercial' | 'Landmark';
type District = { name: DistrictName; subtitle: string; level: number; cx: number; cy: number; color: string; plots: [number, number][] };
type Props = { catalog: Catalog[]; owned: Owned[]; level: number; energy: number; onConstruct: (code: string) => void };

const districts: District[] = [
  { name: 'Residential', subtitle: 'Homes & community', level: 1, cx: 330, cy: 225, color: '#efd8a4', plots: [[285, 225], [347, 180], [405, 228], [343, 271]] },
  { name: 'Knowledge', subtitle: 'Learning & discovery', level: 4, cx: 620, cy: 230, color: '#d7d5f2', plots: [[575, 228], [635, 183], [695, 232], [635, 275]] },
  { name: 'Innovation', subtitle: 'Research & invention', level: 6, cx: 815, cy: 337, color: '#e6d3ed', plots: [[770, 337], [830, 294], [890, 340], [830, 383]] },
  { name: 'Nature', subtitle: 'Green spaces & balance', level: 3, cx: 330, cy: 430, color: '#cde5c9', plots: [[285, 429], [345, 388], [405, 432], [345, 476]] },
  { name: 'Commercial', subtitle: 'Markets & enterprise', level: 8, cx: 620, cy: 438, color: '#f2d8bd', plots: [[575, 438], [635, 395], [695, 440], [635, 484]] },
  { name: 'Landmark', subtitle: 'City icons & milestones', level: 10, cx: 805, cy: 545, color: '#f0d0d9', plots: [[760, 545], [820, 503], [880, 548], [820, 590]] },
];
const boardPath = 'M 500 28 L 970 318 L 500 636 L 30 347 Z';
const districtIcons = [Building2, Building2, Sparkles, Trees, Coins, Sparkles];

export default function CityMap({ catalog, owned, level, energy, onConstruct }: Props) {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState<DistrictName>('Residential');
  const [selected, setSelected] = useState<{ district: DistrictName; plot: number } | null>(null);
  const [chosen, setChosen] = useState('');
  const [dragging, setDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const moved = useRef(false);

  const activeDistrict = districts.find(district => district.name === active)!;
  const locked = level < activeDistrict.level - 1;
  const available = useMemo(
    () => catalog.filter(item => item.district === active && !owned.some(building => building.building_code === item.code) && level + 1 >= item.unlock_level),
    [catalog, active, owned, level],
  );
  const currentPlot = selected?.district === active ? selected.plot : null;
  const selectedBuilding = currentPlot === null ? undefined : getBuilding(active, currentPlot, owned, catalog);
  const chosenBuilding = available.find(item => item.code === chosen) ?? available[0];
  const placed = owned.filter(building => catalog.find(item => item.code === building.building_code)?.district === active);

  useEffect(() => setChosen(''), [active]);
  useEffect(() => {
    const node = svgRef.current;
    if (!node) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      setZoom(value => Math.max(0.7, Math.min(1.8, value + (event.deltaY < 0 ? 0.1 : -0.1))));
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, []);

  const mapPoint = (event: React.PointerEvent<SVGSVGElement>) => {
    const bounds = svgRef.current!.getBoundingClientRect();
    return { x: (event.clientX - bounds.left) * 1000 / bounds.width, y: (event.clientY - bounds.top) * 680 / bounds.height };
  };
  const onPointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    moved.current = false;
    if ((event.target as SVGElement).closest('[data-map-action]')) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = mapPoint(event);
    drag.current = { ...point, ox: offset.x, oy: offset.y };
    setDragging(true);
  };
  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!drag.current) return;
    const point = mapPoint(event);
    if (Math.abs(point.x - drag.current.x) + Math.abs(point.y - drag.current.y) > 4) moved.current = true;
    setOffset({ x: drag.current.ox + point.x - drag.current.x, y: drag.current.oy + point.y - drag.current.y });
  };
  const onPointerEnd = () => { drag.current = null; setDragging(false); };
  const chooseDistrict = (district: DistrictName) => { setActive(district); setSelected(null); setChosen(''); };
  const selectPlot = (district: District, plot: number) => {
    if (moved.current) return;
    setActive(district.name);
    setChosen('');
    if (level < district.level - 1) { setSelected(null); return; }
    setSelected({ district: district.name, plot });
  };

  return <section className="city-map-section">
    <header className="city-map-header"><div><span>LIVE CITY MAP</span><h2>Explore your growing city</h2><p>Drag to explore · select districts, plots, or buildings · zoom in for detail</p></div><span className="map-population"><Building2 size={16}/>{owned.length} built</span></header>
    <div className="city-map-layout">
      <div className="city-map-stage">
        <div className="city-map-toolbar"><span><span className="map-live-dot"/> ISOMETRIC VIEW</span><div><button aria-label="Zoom out" onClick={() => setZoom(value => Math.max(0.7, value - 0.15))}><Minus size={15}/></button><span>{Math.round(zoom * 100)}%</span><button aria-label="Zoom in" onClick={() => setZoom(value => Math.min(1.8, value + 0.15))}><Plus size={15}/></button><button aria-label="Reset map view" onClick={() => { setZoom(1); setOffset({ x: 0, y: 0 }); }}><ZoomIn size={14}/></button></div></div>
        <svg ref={svgRef} className={`city-map-canvas ${dragging ? 'is-dragging' : ''}`} viewBox="0 0 1000 680" role="application" aria-label="Interactive isometric map of your learning city" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd}>
          <defs><pattern id="city-grass" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#d9ebd1"/><circle cx="5" cy="8" r="1" fill="#c3ddb9"/><circle cx="17" cy="18" r="1" fill="#c3ddb9"/></pattern><filter id="map-shadow" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#527158" floodOpacity=".18"/></filter></defs>
          <rect width="1000" height="680" fill="#eaf4ec"/>
          <g className="map-world" transform={`translate(${offset.x} ${offset.y}) translate(500 340) scale(${zoom}) translate(-500 -340)`}>
            <path d={boardPath} className="map-board-shadow"/><path d={boardPath} fill="url(#city-grass)" stroke="#95bd91" strokeWidth="4"/>
            <path d="M105 345 C230 319 310 306 422 285 S650 286 820 315 S914 335 968 333 M210 418 C340 376 439 357 558 345 S770 364 892 408 M392 123 C415 236 457 297 500 341 S601 429 648 530 M740 160 C701 245 663 290 603 339 S471 423 377 522" className="map-road-under"/>
            <path d="M105 345 C230 319 310 306 422 285 S650 286 820 315 S914 335 968 333 M210 418 C340 376 439 357 558 345 S770 364 892 408 M392 123 C415 236 457 297 500 341 S601 429 648 530 M740 160 C701 245 663 290 603 339 S471 423 377 522" className="map-road"/>
            {districts.map(district => {
              const districtLocked = level < district.level - 1;
              const districtSelected = active === district.name;
              return <g key={district.name} className={`map-district ${districtSelected ? 'selected' : ''} ${districtLocked ? 'district-locked' : ''}`} onClick={() => { if (!moved.current) chooseDistrict(district.name); }} data-map-action="district">
                <ellipse cx={district.cx} cy={district.cy + 13} rx="119" ry="70" fill={district.color} opacity={districtSelected ? 0.58 : 0.34} stroke={districtSelected ? '#fff' : '#fff9'} strokeWidth={districtSelected ? 4 : 2} strokeDasharray={districtLocked ? '8 7' : undefined}/>
                <ellipse cx={district.cx} cy={district.cy + 18} rx="120" ry="69" fill="none" stroke={district.color} strokeWidth="2" opacity=".85"/>
                <g className="district-label" transform={`translate(${district.cx} ${district.cy - 58})`}><rect x="-72" y="-17" width="144" height="39" rx="13" fill="#fff" opacity=".94"/><text textAnchor="middle" y="-1">{district.name.toUpperCase()}</text><text className="district-subtitle" textAnchor="middle" y="13">{districtLocked ? `LEVEL ${district.level} TO UNLOCK` : district.subtitle.toUpperCase()}</text>{districtLocked && <g transform="translate(56 -9)"><circle r="12" fill="#fff"/><text className="lock-label" textAnchor="middle" y="4">⌑</text></g>}</g>
                {district.plots.map((position, index) => {
                  const building = getBuilding(district.name, index, owned, catalog);
                  const plotSelected = selected?.district === district.name && selected.plot === index;
                  const construction = Math.max(0, Math.min(1, (building?.stage ?? 0) / 4));
                  return <g key={`${district.name}-${index}`} data-map-action="plot" className={`map-plot ${building ? 'has-building' : ''} ${plotSelected ? 'plot-selected' : ''}`} transform={`translate(${position[0]} ${position[1]})`} onClick={event => { event.stopPropagation(); selectPlot(district, index); }} role="button" tabIndex={0} aria-label={building ? `${building.name}, stage ${building.stage} of 4` : districtLocked ? `${district.name} district locked` : `Empty plot ${index + 1} in ${district.name}`} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectPlot(district, index); } }}>
                    <ellipse className="plot-shadow" cx="0" cy="21" rx="31" ry="15"/><path className="plot-base" d="M0 -18 L34 0 L0 20 L-34 0 Z"/>
                    {building ? <g className="map-building"><path d="M-18 -5 L0 -17 L18 -5 L18 11 L0 20 L-18 11Z" fill={building.color || '#8a79d8'}/><path d="M-20 -6 L0 -20 L20 -6 L0 5Z" fill="#fff" opacity=".68"/><path d="M-5 7 L0 4 L5 7 L5 17 L0 20 L-5 17Z" fill="#fff" opacity=".7"/><rect x="-13" y="1" width="6" height="6" rx="1" fill="#fbf2c8"/><rect x="7" y="1" width="6" height="6" rx="1" fill="#fbf2c8"/><path d="M-18 12 L0 21 L18 12" fill="none" stroke="#ffffffa8" strokeWidth="2"/><circle cx="21" cy="-16" r="9" fill="#fff"/><text className="stage-number" x="21" y="-13">{building.stage}</text><rect x="-18" y="24" width="36" height="3" rx="2" fill="#ffffffb0"/><rect x="-18" y="24" width={36 * construction} height="3" rx="2" fill="#58a66d"/></g> : <g className="empty-plot-art"><circle r="10" cy="-1" fill="#fff" opacity=".7"/><text textAnchor="middle" y="4">+</text></g>}
                    {plotSelected && <circle className="plot-pulse" r="31"/>}
                  </g>;
                })}
              </g>;
            })}
            {Array.from({ length: 15 }, (_, index) => { const x = 160 + (index * 107) % 700; const y = 220 + (index * 83) % 330; const nearDistrict = districts.some(district => Math.abs(district.cx - x) < 95 && Math.abs(district.cy - y) < 75); return nearDistrict ? null : <g key={`tree-${index}`} className="map-tree" transform={`translate(${x} ${y})`}><ellipse cy="8" rx="9" ry="4" fill="#789a6c" opacity=".35"/><rect x="-2" y="-1" width="4" height="12" rx="1" fill="#9b7655"/><circle cy="-6" r="10" fill={['#78a978', '#659669', '#88b779'][index % 3]}/><circle cx="-5" cy="-9" r="5" fill="#a4cc8a"/></g>; })}
            <g className="map-town-square" transform="translate(504 344)" data-map-action="center"><circle r="34" fill="#f3e8c8" stroke="#cdbd8e" strokeWidth="3"/><circle r="20" fill="#a6c5a1"/><path d="M-10 0 L0 -16 L10 0 L0 16Z" fill="#79a976"/><text textAnchor="middle" y="49">TOWN SQUARE</text></g>
            <g className="map-compass" transform="translate(930 80)"><circle r="24" fill="#fff" opacity=".85"/><path d="M0 -15 L6 0 L0 15 L-6 0Z" fill="#729a75"/><text y="-30" textAnchor="middle">N</text></g>
          </g>
        </svg>
        <div className="map-hint"><span>↔</span> Drag to pan <span>·</span> Scroll or use + / − to zoom</div>
      </div>
      <aside className="city-map-sidebar">
        <div className="map-district-picker"><span className="map-sidebar-kicker">DISTRICTS</span>{districts.map((district, index) => { const open = level >= district.level - 1; const Icon = districtIcons[index]; const count = owned.filter(building => catalog.find(item => item.code === building.building_code)?.district === district.name).length; return <button key={district.name} className={`${active === district.name ? 'active' : ''} ${!open ? 'locked' : ''}`} onClick={() => chooseDistrict(district.name)}><span className={`map-district-icon map-color-${index}`}><Icon size={17}/></span><span><b>{district.name}</b><small>{open ? `${count} buildings` : `Unlock at level ${district.level}`}</small></span>{open ? <ChevronRight size={15}/> : <LockKeyhole size={14}/>}</button>; })}</div>
        <div className="map-selected-card">
          <span className="map-sidebar-kicker">{selected && currentPlot !== null ? `PLOT ${currentPlot + 1} · ${active.toUpperCase()}` : 'DISTRICT OVERVIEW'}</span>
          {selected && selectedBuilding ? <BuildingDetails building={selectedBuilding} onClose={() => setSelected(null)}/> : selected ? <EmptyPlotDetails available={available} chosenBuilding={chosenBuilding} energy={energy} chosen={chosen} onChoose={setChosen} onConstruct={onConstruct}/> : <DistrictDetails district={activeDistrict} count={placed.length} locked={locked}/>}
        </div>
      </aside>
    </div>
    <div className="city-map-legend"><span><i className="legend-built"/> Your buildings</span><span><i className="legend-open"/> Available plot</span><span><i className="legend-locked"/> Locked district</span><small>Building art represents your saved city progression.</small></div>
  </section>;
}

function getBuilding(district: DistrictName, plot: number, owned: Owned[], catalog: Catalog[]) {
  const buildings = owned.filter(building => catalog.find(item => item.code === building.building_code)?.district === district);
  const ownedBuilding = buildings[plot];
  const catalogItem = ownedBuilding && catalog.find(item => item.code === ownedBuilding.building_code);
  return ownedBuilding && catalogItem ? { ...catalogItem, stage: ownedBuilding.stage } : undefined;
}

function BuildingDetails({ building, onClose }: { building: Catalog & { stage: number }; onClose: () => void }) {
  return <><div className="map-detail-building" style={{ '--detail-color': building.color || '#8c7bd4' } as React.CSSProperties}><Building2 size={26}/><span>STAGE {building.stage} / 4</span></div><h3>{building.name}</h3><p>{building.description}</p><div className="map-building-progress"><i><b style={{ width: `${building.stage * 25}%` }}/></i><small>{building.stage === 4 ? 'Fully developed' : 'Construction progress'}</small></div><button className="map-build-cta" onClick={onClose}>Close building details <X size={14}/></button></>;
}

function EmptyPlotDetails({ available, chosenBuilding, energy, chosen, onChoose, onConstruct }: { available: Catalog[]; chosenBuilding?: Catalog; energy: number; chosen: string; onChoose: (code: string) => void; onConstruct: (code: string) => void }) {
  return <><div className="map-empty-plot"><Sparkles size={24}/></div><h3>Make this plot yours</h3><p>Choose a building for this available plot. Your city grows with every study milestone.</p>{available.length ? <><label className="map-building-select"><span>AVAILABLE BUILDING</span><select value={chosen || available[0].code} onChange={event => onChoose(event.target.value)}>{available.map(item => <option key={item.code} value={item.code}>{item.name} · {item.cost ? `${item.cost} DE` : 'Free'}</option>)}</select><ChevronDown size={14}/></label>{chosenBuilding && <button className="map-build-cta" disabled={energy < chosenBuilding.cost} onClick={() => onConstruct(chosenBuilding.code)}><Building2 size={15}/>{energy < chosenBuilding.cost ? `Need ${chosenBuilding.cost - energy} more DE` : chosenBuilding.cost ? `Construct · ${chosenBuilding.cost} DE` : 'Build for free'}</button>}</> : <p className="map-empty-note">All currently unlocked structures are built. Keep studying to unlock more.</p>}</>;
}

function DistrictDetails({ district, count, locked }: { district: District; count: number; locked: boolean }) {
  const index = districts.findIndex(item => item.name === district.name);
  return <><div className={`map-large-district-icon map-color-${index}`}><MapPin size={24}/></div><h3>{district.name} District</h3><p>{district.subtitle}. Select one of the glowing plots on the map to inspect a building or construct something new.</p><div className="map-district-stats"><span><b>{count}</b><small>BUILDINGS</small></span><span><b>{district.plots.length - count}</b><small>OPEN PLOTS</small></span><span><b>LV {district.level}</b><small>UNLOCK LEVEL</small></span></div>{locked && <div className="map-locked-note"><LockKeyhole size={15}/> Unlock at city level {district.level}</div>}</>;
}
