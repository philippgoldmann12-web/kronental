import React, { useMemo, useRef } from 'react';
import {
  CombatPreview,
  FactionId,
  FloatingFX,
  MapTile,
  Unit,
} from '../types/game';
import {
  axialToPixel,
  hexKey,
  hexPolygonPoints,
  parseHexKey,
} from '../game/hexMath';
import {
  CITY_CONFIG,
  FACTION_TEMPLATES,
  TERRAIN_CONFIG,
} from '../game/unitConfig';
import { calculateCombatPreview } from '../game/combatEngine';
import {
  CityGlyph,
  TerrainDefs,
  TerrainGlyph,
  terrainFill,
  terrainTexture,
  tileVariant,
} from './TerrainGlyph';
import { UnitDefs, UnitToken } from './UnitToken';
import { KillStyleFn, useKillCinematics } from './KillCinematics';

interface BattleBoardProps {
  radius: number;
  tiles: Map<string, MapTile>;
  units: Unit[];
  activeFactionId: FactionId;
  interactive: boolean;
  selectedUnitId: string | null;
  selectedCityKey: string | null;
  reachableHexes: Set<string>;
  attackableTargetIds: Set<string>;
  hoveredKey: string | null;
  onHoverKey: (key: string | null) => void;
  onHexClick: (q: number, r: number) => void;
  floatingFX: FloatingFX[];
  recentlyHitUnitId: string | null;
  newlySpawnedUnitId: string | null;
  /** Optional tutorial callout hex + label */
  tutorialBeaconHex?: string | null;
  tutorialBeaconLabel?: string;
  /** Eigene Kampfvorschau (Burgverteidigung rechnet mit Artefakten und Ausbauten). */
  previewFn?: (attacker: Unit, defender: Unit) => CombatPreview;
  /** Zusätzliche Zeichnungen unter den Spielsteinen (Koordinaten wie die Felder). */
  underlay?: (hexSize: number) => React.ReactNode;
  /** Zusätzliche Zeichnungen über den Spielsteinen. */
  overlay?: (hexSize: number) => React.ReactNode;
  /** Spielsteine gleiten bei Bewegung (feste Reihenfolge im SVG). */
  smoothMove?: boolean;
  /** Barrierefreie Beschriftung des Spielfelds. */
  ariaLabel?: string;
  /** Wie dramatisch soll ein Abschuss dargestellt werden? */
  killStyle?: KillStyleFn;
}

export const BattleBoard: React.FC<BattleBoardProps> = ({
  radius,
  tiles,
  units,
  activeFactionId,
  interactive,
  selectedUnitId,
  selectedCityKey,
  reachableHexes,
  attackableTargetIds,
  hoveredKey,
  onHoverKey,
  onHexClick,
  floatingFX,
  recentlyHitUnitId,
  newlySpawnedUnitId,
  tutorialBeaconHex,
  tutorialBeaconLabel = 'Hier klicken!',
  previewFn,
  underlay,
  overlay,
  smoothMove = false,
  ariaLabel = 'Kronental Schlachtfeld',
  killStyle,
}) => {
  const hexSize = radius <= 2 ? 54 : radius <= 4 ? 38 : 28;
  const tileDepth = radius <= 2 ? 7 : 5;
  const glyphScale = radius <= 2 ? 1.04 : 0.78;
  /** Geländebilder wachsen mit der Feldgröße, damit sie das Feld gut füllen. */
  const terrainScale = hexSize * 0.027;
  const unitScale = radius <= 2 ? 1.12 : 0.85;

  const tileList = useMemo(() => {
    return Array.from(tiles.values()).sort((a, b) => {
      const pa = axialToPixel(a.q, a.r, hexSize);
      const pb = axialToPixel(b.q, b.r, hexSize);
      return pa.y - pb.y;
    });
  }, [tiles, hexSize]);

  const viewBoxBounds = useMemo(() => {
    const padX = hexSize * 1.95;
    const padTop = hexSize * 2.35;
    const padBottom = hexSize * 1.6;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const t of tileList) {
      const { x, y } = axialToPixel(t.q, t.r, hexSize);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const vx = minX - padX;
    const vy = minY - padTop;
    const vw = maxX - minX + padX * 2;
    const vh = maxY - minY + padTop + padBottom;
    return {
      minX: vx,
      maxX: vx + vw,
      viewBox: `${vx.toFixed(1)} ${vy.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`,
    };
  }, [tileList, hexSize]);

  const svgRef = useRef<SVGSVGElement>(null);
  const defaultKillStyle = useMemo<KillStyleFn>(
    () => (dead) => ({ tier: dead.owner !== activeFactionId ? 'big' : 'small' }),
    [activeFactionId]
  );
  const kills = useKillCinematics({ units, hexSize, svgRef, killStyle: killStyle ?? defaultKillStyle });

  /** Zuletzt benutztes Eingabegerät ('mouse', 'touch' oder 'pen'). */
  const lastPointerTypeRef = useRef<string>('mouse');

  const unitByKey = useMemo(() => {
    const map = new Map<string, Unit>();
    for (const u of units) {
      if (u.hp > 0) map.set(hexKey(u.q, u.r), u);
    }
    return map;
  }, [units]);

  const selectedUnit = useMemo(
    () => units.find((u) => u.id === selectedUnitId && u.hp > 0) ?? null,
    [units, selectedUnitId]
  );

  // Live Combat Preview when hovering an attackable enemy
  const hoveredCombat: {
    attacker: Unit;
    defender: Unit;
    preview: CombatPreview;
    ax: number;
    ay: number;
    dx: number;
    dy: number;
  } | null = useMemo(() => {
    if (!interactive || !selectedUnit || !hoveredKey) return null;
    const defender = unitByKey.get(hoveredKey);
    if (!defender || !attackableTargetIds.has(defender.id)) return null;
    const preview = previewFn
      ? previewFn(selectedUnit, defender)
      : calculateCombatPreview(selectedUnit, defender, tiles);
    const aPos = axialToPixel(selectedUnit.q, selectedUnit.r, hexSize);
    const dPos = axialToPixel(defender.q, defender.r, hexSize);
    return {
      attacker: selectedUnit,
      defender,
      preview,
      ax: aPos.x,
      ay: aPos.y,
      dx: dPos.x,
      dy: dPos.y,
    };
  }, [
    interactive,
    selectedUnit,
    hoveredKey,
    unitByKey,
    attackableTargetIds,
    tiles,
    hexSize,
    previewFn,
  ]);

  // Hovering a capturable city or info hex (when not showing combat preview)
  const hoveredCityPreview = useMemo(() => {
    if (!interactive || !hoveredKey || hoveredCombat) return null;
    const tile = tiles.get(hoveredKey);
    if (!tile?.city) return null;
    const pos = axialToPixel(tile.q, tile.r, hexSize);
    const isReachableCapture =
      Boolean(selectedUnit) &&
      reachableHexes.has(hoveredKey) &&
      tile.city.owner !== activeFactionId;
    return {
      tile,
      city: tile.city,
      x: pos.x,
      y: pos.y,
      isReachableCapture,
    };
  }, [
    interactive,
    hoveredKey,
    hoveredCombat,
    tiles,
    hexSize,
    selectedUnit,
    reachableHexes,
    activeFactionId,
  ]);

  return (
    <div className="relative flex h-full w-full items-center justify-center select-none">
      <svg
        ref={svgRef}
        viewBox={viewBoxBounds.viewBox}
        className="h-full max-h-[74vh] w-full max-w-[960px] overflow-visible drop-shadow-[0_14px_30px_rgba(68,52,30,0.14)]"
        role="img"
        aria-label={ariaLabel}
      >
        <TerrainDefs />
        <UnitDefs />
        <defs>
          <filter id="war-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#2C2012" floodOpacity="0.22" />
          </filter>
          <linearGradient id="tile-sheen" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.24" />
            <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.02" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.14" />
          </linearGradient>
        </defs>

        {/* LAYER 1: Pre-generated 3D-beveled terrain tiles & cities */}
        {tileList.map((tile) => {
          const key = hexKey(tile.q, tile.r);
          const { x, y } = axialToPixel(tile.q, tile.r, hexSize);
          const tCfg = TERRAIN_CONFIG[tile.terrain];
          const occupant = unitByKey.get(key);
          const isReachable = interactive && reachableHexes.has(key);
          const isSelectedCity = selectedCityKey === key;
          const isHovered = hoveredKey === key;
          const isOwnEmptyCity =
            interactive &&
            tile.city?.owner === activeFactionId &&
            !occupant;
          const isAttackable = Boolean(occupant && attackableTargetIds.has(occupant.id));
          const isSelectableUnit =
            interactive &&
            Boolean(occupant && occupant.owner === activeFactionId);

          const isClickable =
            interactive &&
            (isReachable || isAttackable || isSelectableUnit || isOwnEmptyCity || Boolean(tile.city));

          const basePts = hexPolygonPoints(x, y + tileDepth, hexSize - 1.6);
          const topPts = hexPolygonPoints(x, y, hexSize - 1.6);
          const innerPts = hexPolygonPoints(x, y, hexSize - 4.8);

          const cityOwnerFaction =
            tile.city && tile.city.owner !== null
              ? FACTION_TEMPLATES[tile.city.owner]
              : null;

          return (
            <g
              key={`hex-${key}`}
              onPointerEnter={(e) => e.pointerType === 'mouse' && onHoverKey(key)}
              onPointerLeave={(e) =>
                e.pointerType === 'mouse' && hoveredKey === key && onHoverKey(null)
              }
              onPointerDown={(e) => {
                lastPointerTypeRef.current = e.pointerType;
              }}
              onClick={() => {
                if (!interactive) return;
                if (lastPointerTypeRef.current !== 'mouse') {
                  // Touch: Es gibt kein Schweben. Erstes Tippen auf einen Gegner zeigt
                  // die Kampfvorschau, zweites Tippen greift an.
                  if (selectedUnit && isAttackable && hoveredKey !== key) {
                    onHoverKey(key);
                    return;
                  }
                  onHoverKey(null);
                }
                onHexClick(tile.q, tile.r);
              }}
              className={isClickable ? 'cursor-pointer' : 'cursor-default'}
            >
              {/* Subtle tabletop shadow */}
              <polygon
                points={hexPolygonPoints(x, y + tileDepth + 2, hexSize - 1.4)}
                fill="#352613"
                opacity="0.13"
              />

              {/* 3D Side Bevel */}
              <polygon
                points={basePts}
                fill={tCfg.sideColor}
                stroke={tCfg.borderColor}
                strokeWidth="1"
              />

              {/* Tile Top Face */}
              <polygon
                points={topPts}
                fill={terrainFill(tile.terrain, Boolean(tile.city))}
                stroke={
                  isSelectedCity
                    ? '#F6C84C'
                    : cityOwnerFaction
                      ? cityOwnerFaction.color
                      : isHovered && isClickable
                        ? '#FFF3C4'
                        : tCfg.borderColor
                }
                strokeWidth={
                  isSelectedCity ? 3.2 : cityOwnerFaction ? 2.4 : isHovered && isClickable ? 2 : 1.1
                }
              />

              {/* Oberflächen-Textur, Licht und Randschatten */}
              <polygon
                points={topPts}
                fill={terrainTexture(tile.terrain, Boolean(tile.city))}
                pointerEvents="none"
              />
              <polygon points={topPts} fill="url(#tile-sheen)" pointerEvents="none" />
              <polygon points={topPts} fill="url(#tile-vignette)" pointerEvents="none" />

              {/* City ownership tinted inner territory ring */}
              {tile.city && (
                <polygon
                  points={innerPts}
                  fill={cityOwnerFaction ? cityOwnerFaction.color : '#8E806C'}
                  fillOpacity={cityOwnerFaction ? 0.16 : 0.12}
                  stroke={cityOwnerFaction ? cityOwnerFaction.color : '#9A8B74'}
                  strokeWidth="1.2"
                  strokeDasharray={cityOwnerFaction ? undefined : '4 3'}
                  pointerEvents="none"
                />
              )}

              {/* Terrain Artwork (skip when city occupies hex) */}
              {!tile.city && (
                <TerrainGlyph
                  terrain={tile.terrain}
                  cx={x}
                  cy={y}
                  scale={terrainScale}
                  variant={tileVariant(tile.q, tile.r)}
                />
              )}

              {/* City Castle Artwork */}
              {tile.city && (
                <CityGlyph
                  kind={tile.city.kind}
                  owner={tile.city.owner}
                  cx={x}
                  cy={y - 2}
                  scale={glyphScale * 0.96}
                  hasUnitOnTop={Boolean(occupant)}
                  hp={tile.city.hp}
                  maxHp={tile.city.maxHp}
                />
              )}

              {/* Reachable Movement Overlay */}
              {isReachable && (
                <g pointerEvents="none">
                  <polygon
                    points={hexPolygonPoints(x, y, hexSize - 3.2)}
                    fill={
                      tile.city && tile.city.owner !== activeFactionId
                        ? 'rgba(235, 175, 40, 0.36)'
                        : 'rgba(54, 176, 98, 0.32)'
                    }
                    stroke={
                      tile.city && tile.city.owner !== activeFactionId
                        ? '#FFE07A'
                        : '#8FF0A8'
                    }
                    strokeWidth={isHovered ? 3 : 2}
                  />
                  {/* Center move dot or capture star */}
                  {tile.city && tile.city.owner !== activeFactionId ? (
                    <circle cx={x} cy={y} r="5.5" fill="#FFE07A" stroke="#7A4F05" strokeWidth="1.5" />
                  ) : (
                    <circle cx={x} cy={y} r="4" fill="#E8FFED" stroke="#1E6B3A" strokeWidth="1.4" opacity="0.9" />
                  )}
                </g>
              )}

              {/* City Nameplate Banner at bottom of city hex */}
              {tile.city && (
                <g transform={`translate(${x}, ${y + hexSize * 0.63})`} pointerEvents="none">
                  <rect
                    x={-Math.max(24, tile.city.name.length * 3.1 + 7)}
                    y="-7"
                    width={Math.max(48, tile.city.name.length * 6.2 + 14)}
                    height="13.5"
                    rx="6.5"
                    fill={cityOwnerFaction ? cityOwnerFaction.darkColor : '#3A3127'}
                    fillOpacity="0.9"
                    stroke={cityOwnerFaction ? '#FFE7A8' : '#D4C6AD'}
                    strokeWidth="0.9"
                  />
                  <text
                    x="0"
                    y="2.5"
                    textAnchor="middle"
                    fill="#FFF9EC"
                    fontSize={radius <= 2 ? '8.5' : '7.5'}
                    fontWeight="700"
                  >
                    {tile.city.name}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {underlay?.(hexSize)}

        {/* LAYER 2: Soldier Units (sorted top-to-bottom) */}
        {smoothMove
          ? // Feste Reihenfolge, damit die Spielsteine beim Ziehen gleiten können
            units
              .filter((u) => u.hp > 0 && tiles.has(hexKey(u.q, u.r)))
              .map((unit) => {
                const { x, y } = axialToPixel(unit.q, unit.r, hexSize);
                return (
                  <UnitToken
                    key={unit.id}
                    unit={unit}
                    cx={x}
                    cy={y - 2}
                    scale={unitScale}
                    smoothMove
                    isSelected={unit.id === selectedUnitId}
                    isActivePlayerUnit={unit.owner === activeFactionId}
                    isAttackTarget={interactive && attackableTargetIds.has(unit.id)}
                    isRecentlyHit={unit.id === recentlyHitUnitId}
                    isNewlySpawned={unit.id === newlySpawnedUnitId}
                  />
                );
              })
          : tileList.map((tile) => {
          const key = hexKey(tile.q, tile.r);
          const unit = unitByKey.get(key);
          if (!unit) return null;
          const { x, y } = axialToPixel(tile.q, tile.r, hexSize);

          return (
            <UnitToken
              key={unit.id}
              unit={unit}
              cx={x}
              cy={y - 2}
              scale={unitScale}
              isSelected={unit.id === selectedUnitId}
              isActivePlayerUnit={unit.owner === activeFactionId}
              isAttackTarget={interactive && attackableTargetIds.has(unit.id)}
              isRecentlyHit={unit.id === recentlyHitUnitId}
              isNewlySpawned={unit.id === newlySpawnedUnitId}
            />
          );
        })}

        {kills.svgLayer}

        {overlay?.(hexSize)}

        {/* LAYER 3: Tutorial Guided Beacon */}
        {tutorialBeaconHex &&
          tiles.has(tutorialBeaconHex) &&
          (() => {
            const { q, r } = parseHexKey(tutorialBeaconHex);
            const { x, y } = axialToPixel(q, r, hexSize);
            return (
              <g pointerEvents="none">
                <polygon
                  points={hexPolygonPoints(x, y, hexSize - 1)}
                  fill="none"
                  stroke="#F0AC24"
                  strokeWidth="3.5"
                  className="animate-beacon-ring"
                  style={{ transformOrigin: `${x}px ${y}px` }}
                />
                <polygon
                  points={hexPolygonPoints(x, y, hexSize - 2.4)}
                  fill="none"
                  stroke="#E59B14"
                  strokeWidth="3"
                  className="animate-gold-pulse"
                />
                {!hoveredCombat && (
                  <g
                    className="animate-gentle-bob"
                    transform={`translate(${x}, ${y - hexSize * 0.78})`}
                  >
                    <rect
                      x="-50"
                      y="-17"
                      width="100"
                      height="24"
                      rx="12"
                      fill="#2B231B"
                      stroke="#F3BE46"
                      strokeWidth="1.9"
                    />
                    <polygon points="-5,7 5,7 0,13" fill="#2B231B" />
                    <text
                      x="0"
                      y="-1"
                      textAnchor="middle"
                      fill="#FFF5D4"
                      fontSize="11"
                      fontWeight="800"
                    >
                      {tutorialBeaconLabel}
                    </text>
                  </g>
                )}
              </g>
            );
          })()}

        {/* LAYER 4: Animated Combat Attack Arc + Live Combat Preview Pill */}
        {hoveredCombat && (
          <g pointerEvents="none">
            {(() => {
              const { ax, ay, dx, dy, preview } = hoveredCombat;
              const midX = (ax + dx) / 2;
              const midY = (ay + dy) / 2 - 18;

              const pillWidth = 228;
              const pillHeight = preview.attackerWillLevelUp ? 64 : 48;
              const anchorY = dy - hexSize * 0.92;
              const leftBound = viewBoxBounds.minX + 10 - dx;
              const rightBound = viewBoxBounds.maxX - 10 - dx;
              const rectX = Math.max(
                leftBound,
                Math.min(rightBound - pillWidth, -pillWidth / 2)
              );

              return (
                <>
                  {/* Animated attack arc */}
                  <path
                    d={`M ${ax} ${ay - 4} Q ${midX} ${midY} ${dx} ${dy - 4}`}
                    fill="none"
                    stroke="#FFF4D8"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                    opacity="0.55"
                  />
                  <path
                    d={`M ${ax} ${ay - 4} Q ${midX} ${midY} ${dx} ${dy - 4}`}
                    fill="none"
                    stroke="#DC3522"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeDasharray="6 6"
                    className="animate-dash-flow"
                  />

                  {/* Combat Preview Card */}
                  <g transform={`translate(${dx}, ${anchorY})`} filter="url(#war-shadow)">
                    <rect
                      x={rectX}
                      y={-pillHeight}
                      width={pillWidth}
                      height={pillHeight}
                      rx="11"
                      fill="#231B14"
                      fillOpacity="0.96"
                      stroke={preview.defenderDies ? '#F4C144' : '#E05B49'}
                      strokeWidth="2"
                    />
                    <polygon points="-5,0 5,0 0,6" fill="#231B14" fillOpacity="0.96" />

                    {/* Row 1: Damage dealt vs Counterattack */}
                    <text
                      x={rectX + 12}
                      y={-pillHeight + 19}
                      fill="#FF8A7A"
                      fontSize="12"
                      fontWeight="800"
                    >
                      ⚔️ -{preview.damageToDefender} LP
                      {preview.defenderDies ? ' (K.O.!)' : ''}
                    </text>

                    <text
                      x={rectX + pillWidth - 12}
                      y={-pillHeight + 19}
                      textAnchor="end"
                      fill={preview.canCounter ? '#F5CB76' : '#8CF0A8'}
                      fontSize="11"
                      fontWeight="700"
                    >
                      {preview.canCounter
                        ? `Gegenschlag -${preview.damageToAttacker}`
                        : '0 Gegenschlag!'}
                    </text>

                    {/* Row 2: Terrain & XP info */}
                    <text
                      x={rectX + 12}
                      y={-pillHeight + 37}
                      fill="#DDD1BC"
                      fontSize="10"
                      fontWeight="600"
                    >
                      Ziel-Deckung +{preview.defenderTerrainDef} · Belohnung +{preview.xpGainAttacker} EP
                    </text>

                    {/* Optional Row 3: Guaranteed Level-Up! */}
                    {preview.attackerWillLevelUp && (
                      <text
                        x={rectX + pillWidth / 2}
                        y={-pillHeight + 54}
                        textAnchor="middle"
                        fill="#FFE07A"
                        fontSize="10.8"
                        fontWeight="800"
                      >
                        ★ STUFENAUFSTIEG durch diesen Angriff!
                      </text>
                    )}
                  </g>
                </>
              );
            })()}
          </g>
        )}

        {/* LAYER 5: Hovered City Info / Capture Preview Pill */}
        {hoveredCityPreview && (
          <g
            transform={`translate(${hoveredCityPreview.x}, ${hoveredCityPreview.y - hexSize * 0.9})`}
            pointerEvents="none"
            filter="url(#war-shadow)"
          >
            {(() => {
              const cfg = CITY_CONFIG[hoveredCityPreview.city.kind];
              const titleText = hoveredCityPreview.isReachableCapture
                ? `⚑ ${hoveredCityPreview.city.name} einnehmen!`
                : `${hoveredCityPreview.city.name} · ${cfg.name}`;
              const subText = cfg.shortBonus;
              const pillWidth = Math.max(168, Math.max(titleText.length, subText.length) * 6.2 + 24);
              const pillHeight = 42;
              const leftBound = viewBoxBounds.minX + 10 - hoveredCityPreview.x;
              const rightBound = viewBoxBounds.maxX - 10 - hoveredCityPreview.x;
              const rectX = Math.max(
                leftBound,
                Math.min(rightBound - pillWidth, -pillWidth / 2)
              );

              return (
                <g>
                  <rect
                    x={rectX}
                    y={-pillHeight}
                    width={pillWidth}
                    height={pillHeight}
                    rx="10"
                    fill="#261E16"
                    fillOpacity="0.94"
                    stroke={hoveredCityPreview.isReachableCapture ? '#F4C144' : '#B9A483'}
                    strokeWidth={hoveredCityPreview.isReachableCapture ? '2' : '1.4'}
                  />
                  <polygon points="-5,0 5,0 0,6" fill="#261E16" fillOpacity="0.94" />
                  <text
                    x={rectX + pillWidth / 2}
                    y={-pillHeight + 17}
                    textAnchor="middle"
                    fill={hoveredCityPreview.isReachableCapture ? '#FFE07A' : '#FFF7E8'}
                    fontSize="11"
                    fontWeight="800"
                  >
                    {titleText}
                  </text>
                  <text
                    x={rectX + pillWidth / 2}
                    y={-pillHeight + 33}
                    textAnchor="middle"
                    fill="#D7C8AE"
                    fontSize="10"
                    fontWeight="600"
                  >
                    {subText}
                  </text>
                </g>
              );
            })()}
          </g>
        )}

        {/* LAYER 6: Floating Combat / Level-Up / Capture Popups */}
        {floatingFX.map((fx) => {
          const { x, y } = axialToPixel(fx.q, fx.r, hexSize);
          const styleMap: Record<
            FloatingFX['tone'],
            { bg: string; border: string; text: string }
          > = {
            damage: { bg: '#9B2418', border: '#FFC2B8', text: '#FFF7F5' },
            levelup: { bg: '#C68212', border: '#FFF0A8', text: '#FFFDF5' },
            capture: { bg: '#215B3A', border: '#F6D373', text: '#FFFDF5' },
            heal: { bg: '#246B43', border: '#A7F0C0', text: '#F4FFF7' },
            xp: { bg: '#5B3E8C', border: '#DFC7FF', text: '#FAF5FF' },
            recruit: { bg: '#224C8A', border: '#B9D6FF', text: '#F5FAFF' },
          };
          const st = styleMap[fx.tone];
          const w = Math.max(54, fx.text.length * 7.6 + 22);
          const h = fx.subtext ? 36 : 25;

          return (
            <g key={fx.id} transform={`translate(${x}, ${y - 12})`} pointerEvents="none">
              <g className="animate-float-up">
                <rect
                  x={-w / 2}
                  y={-h / 2}
                  width={w}
                  height={h}
                  rx="12"
                  fill={st.bg}
                  stroke={st.border}
                  strokeWidth="1.8"
                />
                <text
                  x="0"
                  y={fx.subtext ? -2 : 4}
                  textAnchor="middle"
                  fill={st.text}
                  fontSize="12.5"
                  fontWeight="800"
                  fontFamily="Fraunces, Georgia, serif"
                >
                  {fx.text}
                </text>
                {fx.subtext && (
                  <text
                    x="0"
                    y="11"
                    textAnchor="middle"
                    fill="#FFF0B8"
                    fontSize="9"
                    fontWeight="700"
                  >
                    {fx.subtext}
                  </text>
                )}
              </g>
            </g>
          );
        })}
      </svg>
      {kills.htmlOverlay}
    </div>
  );
};
