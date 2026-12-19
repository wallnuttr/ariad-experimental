import React from 'react';
import { CUSTOMER_PALETTE } from '../data/presets.js';

export function getCustomerColor(customer, customerNames) {
  const idx = Math.max(0, customerNames.indexOf(customer));
  return CUSTOMER_PALETTE[idx % CUSTOMER_PALETTE.length];
}

export default function SheetSvg({
  sheet,
  customerNames,
  activeCutStep = null,
  completedStepCount = 0,
  showAllSteps = false,
  highlightedCustomer = null,
  pickedUids = null,
  onSelectPiece = null,
  maxHeightPx = 360,
}) {
  const pad = 16;
  const viewW = sheet.widthCm + pad * 2;
  const viewH = sheet.heightCm + pad * 2;
  const patternId = `scrap-hatch-${sheet.index}-${sheet.isRemnant ? 'r' : 'n'}`;

  return (
    <div className="cad-grid relative overflow-hidden rounded-lg border border-[#E5E5E0] p-3">
      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        className="mx-auto block w-full"
        style={{ maxHeight: `${maxHeightPx}px` }}
        role="img"
        aria-label={sheet.label}
      >
        <defs>
          <pattern
            id={patternId}
            width="6"
            height="6"
            patternTransform="rotate(45 0 0)"
            patternUnits="userSpaceOnUse"
          >
            <line x1="0" y1="0" x2="0" y2="6" stroke="#C9C9C2" strokeWidth="1" />
          </pattern>
        </defs>

        {/* Outer Sheet Frame */}
        <g transform={`translate(${pad}, ${pad})`}>
          {/* Base plate background (true scrap shows as hatched) */}
          <rect
            x={0}
            y={0}
            width={sheet.widthCm}
            height={sheet.heightCm}
            fill={`url(#${patternId})`}
            stroke={sheet.isRemnant ? '#1E6B4C' : '#141517'}
            strokeWidth={sheet.isRemnant ? 1.8 : 1.3}
          />

          {/* Edge trim inner boundary (for brand-new sheets) */}
          {sheet.trimCm > 0 && (
            <rect
              x={sheet.trimCm}
              y={sheet.trimCm}
              width={sheet.widthCm - 2 * sheet.trimCm}
              height={sheet.heightCm - 2 * sheet.trimCm}
              fill="none"
              stroke="#B5B5AE"
              strokeWidth={0.5}
              strokeDasharray="2 2"
            />
          )}

          {/* Clean reusable remnants (highlighted in crisp muted green dashed outline) */}
          {sheet.cleanRemnants.map((rem, idx) => {
            const remText = `ARTIK ${rem.w}×${rem.h}`;
            const remFontSize = Math.min(
              6.5,
              Math.max(3.2, (rem.w - 5) / (remText.length * 0.65), 0),
              rem.h * 0.22
            );
            return (
              <g key={`rem-${idx}`}>
                <rect
                  x={rem.x}
                  y={rem.y}
                  width={rem.w}
                  height={rem.h}
                  fill="#ECF6F1"
                  fillOpacity={0.92}
                  stroke="#1E6B4C"
                  strokeWidth={0.9}
                  strokeDasharray="3 2"
                />
                {rem.w >= 26 && rem.h >= 16 && (
                  <text
                    x={rem.x + rem.w / 2}
                    y={rem.y + rem.h / 2}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#1E6B4C"
                    fontSize={remFontSize}
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="600"
                  >
                    {remText}
                  </text>
                )}
              </g>
            );
          })}

          {/* Placed customer pieces */}
          {sheet.placed.map((p) => {
            const color = getCustomerColor(p.customer, customerNames);
            const showLabel = p.placedW >= 22 && p.placedH >= 14;
            const showSub = p.placedW >= 28 && p.placedH >= 22;
            const shortName = p.name.length > 15 ? `${p.name.slice(0, 14)}…` : p.name;
            const dimText = `${p.placedW}×${p.placedH}${p.rotated ? ' ↻' : ''}`;
            const maxByWidth = (p.placedW - 6) / (Math.max(shortName.length, dimText.length) * 0.62);
            const maxByHeight = p.placedH * (showSub ? 0.18 : 0.28);
            const fontSize = Math.min(6.8, Math.max(3.4, Math.min(maxByWidth, maxByHeight)));

            const dimmed = highlightedCustomer && p.customer !== highlightedCustomer;
            return (
              <g
                key={p.uid}
                opacity={dimmed ? 0.25 : 1}
                onClick={onSelectPiece ? () => onSelectPiece(p, sheet) : undefined}
                className={onSelectPiece ? 'cursor-pointer' : undefined}
              >
                <title>{`${p.name} (${p.customer}) · ${p.placedW}×${p.placedH} cm · ${p.qrCodeId || p.uid}`}</title>
                <rect
                  x={p.x}
                  y={p.y}
                  width={p.placedW}
                  height={p.placedH}
                  fill={color.fill}
                  stroke={color.stroke}
                  strokeWidth={0.95}
                />
                {/* Subtle grain direction hairline inside locked panels */}
                {p.grainLock && p.placedH >= 26 && (
                  <line
                    x1={p.x + 2.5}
                    y1={p.y + 4}
                    x2={p.x + 2.5}
                    y2={p.y + Math.min(p.placedH - 4, 18)}
                    stroke={color.stroke}
                    strokeOpacity={0.45}
                    strokeWidth={0.7}
                  />
                )}
                {showLabel && (
                  <text
                    x={p.x + p.placedW / 2}
                    y={p.y + p.placedH / 2 - (showSub ? fontSize * 0.7 : 0)}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={color.text}
                    fontSize={fontSize}
                    fontFamily="Inter, sans-serif"
                    fontWeight="600"
                  >
                    {shortName}
                  </text>
                )}
                {showSub && (
                  <text
                    x={p.x + p.placedW / 2}
                    y={p.y + p.placedH / 2 + fontSize * 0.75}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={color.text}
                    fillOpacity={0.85}
                    fontSize={fontSize * 0.88}
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="500"
                  >
                    {dimText}
                  </text>
                )}
                {/* Subtle micro-holding tabs on small parts to prevent CNC vacuum shift */}
                {p.needsMicroTab &&
                  (p.microTabPoints || []).map((tab, tIdx) => (
                    <circle
                      key={`tab-${p.uid}-${tIdx}`}
                      cx={tab.x}
                      cy={tab.y}
                      r={1.6}
                      fill="#B8501A"
                      stroke="#FFFFFF"
                      strokeWidth={0.5}
                    />
                  ))}
                {/* Subtle picked checkmark badge */}
                {pickedUids?.has(p.uid) && (
                  <text
                    x={p.x + p.placedW - 3.5}
                    y={p.y + 6}
                    textAnchor="end"
                    fill="#1E6B4C"
                    fontSize={6.5}
                    fontWeight="700"
                  >
                    ✓
                  </text>
                )}
              </g>
            );
          })}

          {/* Completed guillotine cuts (Operator Mode) */}
          {(showAllSteps ? sheet.cutSteps : sheet.cutSteps.slice(0, completedStepCount)).map((step) => (
            <line
              key={`done-cut-${step.localStepNo}`}
              x1={step.x1}
              y1={step.y1}
              x2={step.x2}
              y2={step.y2}
              stroke="#141517"
              strokeOpacity={0.5}
              strokeWidth={1.1}
              strokeDasharray="2 2"
            />
          ))}

          {/* Active animated guillotine blade cut line */}
          {activeCutStep && (
            <g>
              <line
                x1={activeCutStep.x1}
                y1={activeCutStep.y1}
                x2={activeCutStep.x2}
                y2={activeCutStep.y2}
                stroke="#C2571A"
                strokeWidth={2.4}
                className="cut-line-active"
              />
              <circle cx={activeCutStep.x1} cy={activeCutStep.y1} r={2.6} fill="#C2571A" />
              <circle cx={activeCutStep.x2} cy={activeCutStep.y2} r={2.6} fill="#C2571A" />
            </g>
          )}

          {/* Outer dimension ticks */}
          <text
            x={sheet.widthCm / 2}
            y={-5}
            textAnchor="middle"
            fill="#5E6066"
            fontSize={7}
            fontFamily="JetBrains Mono, monospace"
          >
            {sheet.widthCm} cm
          </text>
          <text
            x={-6}
            y={sheet.heightCm / 2}
            textAnchor="middle"
            fill="#5E6066"
            fontSize={7}
            fontFamily="JetBrains Mono, monospace"
            transform={`rotate(-90, -6, ${sheet.heightCm / 2})`}
          >
            {sheet.heightCm} cm
          </text>
        </g>
      </svg>
    </div>
  );
}
