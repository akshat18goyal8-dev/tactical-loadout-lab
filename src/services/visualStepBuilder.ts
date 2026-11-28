import type { AnnotationItem, SentinelSetup, TacticalLineup, VisualStepSpec } from '../types/lab'

/**
 * Consistent Section 4 Visual Color System:
 * - Red circle: Player starting position
 * - Red arrow: Direction of movement or facing
 * - Yellow marker: Crosshair placement
 * - Blue marker: Ability placement
 * - Green marker: Landing or effect zone
 */
export function buildLineupVisualSteps(lineup: TacticalLineup): VisualStepSpec[] {
  const { fromX, fromY, toX, toY, aimX, aimY, bounceX, bounceY } = lineup.minimapCoords
  const targetAimX = aimX ?? (fromX + toX) / 2
  const targetAimY = aimY ?? (fromY + toY) / 2
  const dx = toX - fromX
  const dy = toY - fromY
  const len = Math.max(1, Math.hypot(dx, dy))
  const ux = dx / len
  const uy = dy / len

  const curveX = bounceX ?? (fromX + toX) / 2 - uy * 6
  const curveY = bounceY ?? (fromY + toY) / 2 + ux * 6

  const startCallout = lineup.startingCallout || lineup.startingPosition.split('—')[0].trim()
  const facingText = lineup.facingDirection || `Face toward ${lineup.mapName} ${lineup.site} sky/landmark reference`
  const cfg = lineup.abilityConfig
  const cfgSummary = cfg
    ? `${lineup.abilityName} [${cfg.keybind}] • ${cfg.chargeBars} • ${cfg.bounces} bounce(s) • ${cfg.stance}`
    : `${lineup.abilityName} • ${lineup.movementInstruction}`

  return [
    {
      stepNumber: 1,
      key: 'starting-position',
      title: 'Step 1 — Starting Position & Facing',
      shortLabel: '1. Stand',
      callout: startCallout,
      description: `${lineup.startingPosition}. Facing: ${facingText}`,
      annotations: [
        {
          id: 's1-stand',
          tool: 'red-circle',
          color: 'red',
          x: fromX,
          y: fromY,
          label: startCallout,
        },
        {
          id: 's1-face-arrow',
          tool: 'red-arrow',
          color: 'red',
          x: fromX,
          y: fromY,
          x2: Math.max(4, Math.min(96, fromX + ux * 11)),
          y2: Math.max(4, Math.min(96, fromY + uy * 11)),
          label: 'Facing Direction',
        },
        {
          id: 's1-step',
          tool: 'step-number',
          color: 'white',
          x: Math.max(5, Math.min(95, fromX)),
          y: Math.max(7, fromY - 6),
          stepNumber: 1,
        },
      ],
    },
    {
      stepNumber: 2,
      key: 'aiming-position',
      title: 'Step 2 — Crosshair Placement',
      shortLabel: '2. Aim',
      callout: `${lineup.mapName} ${lineup.site} Aim Ref`,
      description: `${lineup.crosshairPlacement} | Reference: ${lineup.aimReference}`,
      annotations: [
        {
          id: 's2-stand',
          tool: 'red-circle',
          color: 'red',
          x: fromX,
          y: fromY,
          label: 'Stand',
        },
        {
          id: 's2-face',
          tool: 'red-arrow',
          color: 'red',
          x: fromX,
          y: fromY,
          x2: targetAimX,
          y2: targetAimY,
          label: 'Aim Line',
        },
        {
          id: 's2-crosshair',
          tool: 'yellow-crosshair',
          color: 'yellow',
          x: targetAimX,
          y: targetAimY,
          radius: 5,
          label: 'Crosshair Marker',
        },
        {
          id: 's2-step',
          tool: 'step-number',
          color: 'white',
          x: targetAimX,
          y: Math.max(7, targetAimY - 6),
          stepNumber: 2,
        },
      ],
    },
    {
      stepNumber: 3,
      key: 'ability-config',
      title: 'Step 3 — Required Ability & Placement Config',
      shortLabel: '3. Ability',
      callout: cfgSummary,
      description: `${lineup.movementInstruction}${cfg?.releaseCue ? ` — ${cfg.releaseCue}` : ''}`,
      abilityConfigSummary: cfgSummary,
      annotations: [
        {
          id: 's3-stand',
          tool: 'red-circle',
          color: 'red',
          x: fromX,
          y: fromY,
          label: startCallout,
        },
        {
          id: 's3-util',
          tool: 'blue-marker',
          color: 'blue',
          x: bounceX ?? targetAimX,
          y: bounceY ?? targetAimY,
          label: cfg ? `${lineup.abilityName} [${cfg.keybind}] • ${cfg.chargeBars}` : lineup.abilityName,
        },
        {
          id: 's3-step',
          tool: 'step-number',
          color: 'white',
          x: bounceX ?? targetAimX,
          y: Math.max(7, (bounceY ?? targetAimY) - 6),
          stepNumber: 3,
        },
      ],
    },
    {
      stepNumber: 4,
      key: 'execution',
      title: 'Step 4 — Execution & Flight Path',
      shortLabel: '4. Throw',
      callout: cfg?.stance ?? 'Execution Timing',
      description: `${lineup.movementInstruction}. ${cfg?.releaseCue ?? lineup.tacticalPurpose}`,
      annotations: [
        {
          id: 's4-stand',
          tool: 'red-circle',
          color: 'red',
          x: fromX,
          y: fromY,
          label: 'Release Spot',
        },
        {
          id: 's4-move',
          tool: 'movement-line',
          color: 'red',
          x: fromX,
          y: fromY,
          x2: fromX + ux * 6,
          y2: fromY + uy * 6,
          label: cfg?.stance || 'Movement',
        },
        {
          id: 's4-traj',
          tool: 'trajectory-path',
          color: 'blue',
          x: fromX,
          y: fromY,
          cx: curveX,
          cy: curveY,
          x2: toX,
          y2: toY,
          label: bounceX ? 'Bounce Trajectory' : 'Ability Flight Path',
        },
        ...(bounceX !== undefined && bounceY !== undefined
          ? [
              {
                id: 's4-bounce',
                tool: 'blue-marker' as const,
                color: 'blue' as const,
                x: bounceX,
                y: bounceY,
                label: 'Ability Contact',
              },
            ]
          : []),
        {
          id: 's4-step',
          tool: 'step-number',
          color: 'white',
          x: curveX,
          y: Math.max(7, curveY - 5),
          stepNumber: 4,
        },
      ],
    },
    {
      stepNumber: 5,
      key: 'landing-location',
      title: 'Step 5 — Final Result & Effect Zone',
      shortLabel: '5. Result',
      callout: `${lineup.site} Site Target`,
      description: `${lineup.landingLocation}. Expected Result: ${lineup.tacticalPurpose}`,
      annotations: [
        {
          id: 's5-stand',
          tool: 'red-circle',
          color: 'red',
          x: fromX,
          y: fromY,
          label: startCallout,
        },
        {
          id: 's5-traj',
          tool: 'trajectory-path',
          color: 'blue',
          x: fromX,
          y: fromY,
          cx: curveX,
          cy: curveY,
          x2: toX,
          y2: toY,
        },
        {
          id: 's5-zone',
          tool: 'highlight-zone',
          color: 'green',
          x: toX,
          y: toY,
          radius: 7,
        },
        {
          id: 's5-land',
          tool: 'green-landing',
          color: 'green',
          x: toX,
          y: toY,
          label: `${lineup.abilityName} Effect Zone`,
        },
        {
          id: 's5-step',
          tool: 'step-number',
          color: 'white',
          x: toX,
          y: Math.max(7, toY - 6),
          stepNumber: 5,
        },
      ],
    },
  ]
}

export function buildSetupVisualSteps(setup: SentinelSetup): VisualStepSpec[] {
  const steps: VisualStepSpec[] = []

  // Step 1: Full Site Overview
  steps.push({
    stepNumber: 1,
    key: 'site-overview',
    title: `1. ${setup.mapName} Site ${setup.site} Full Overview`,
    shortLabel: '1. Overview',
    callout: setup.anchorPosition.callout,
    description: `${setup.siteOverviewSummary} Recommended Anchor: ${setup.anchorPosition.note}`,
    annotations: [
      ...setup.enemyEntryPaths.map((p, idx) => ({
        id: `ov-entry-${idx}`,
        tool: 'red-arrow' as const,
        color: 'red' as const,
        x: p.fromX,
        y: p.fromY,
        x2: p.toX,
        y2: p.toY,
        label: p.label,
      })),
      {
        id: 'ov-anchor',
        tool: 'red-circle',
        color: 'red',
        x: setup.anchorPosition.x,
        y: setup.anchorPosition.y,
        label: `Anchor: ${setup.anchorPosition.callout}`,
      },
      {
        id: 'ov-step',
        tool: 'step-number',
        color: 'white',
        x: setup.anchorPosition.x,
        y: Math.max(7, setup.anchorPosition.y - 6),
        stepNumber: 1,
      },
    ],
  })

  // Utility placements 1..3 (Blue Marker = Ability Placement, Yellow = Crosshair / Angle Ref)
  setup.utilities.forEach((util, idx) => {
    const stepNo = idx + 2
    const utilAnnots: AnnotationItem[] = [
      {
        id: `u${stepNo}-anchor`,
        tool: 'red-circle',
        color: 'red',
        x: setup.anchorPosition.x,
        y: setup.anchorPosition.y,
        label: 'Anchor',
      },
      {
        id: `u${stepNo}-marker`,
        tool: 'blue-marker',
        color: 'blue',
        x: util.x,
        y: util.y,
        label: `${util.abilityName} [${util.keybind}]`,
      },
      {
        id: `u${stepNo}-step`,
        tool: 'step-number',
        color: 'white',
        x: util.x,
        y: Math.max(7, util.y - 6),
        stepNumber: stepNo,
      },
    ]

    if (util.x2 !== undefined && util.y2 !== undefined) {
      utilAnnots.push({
        id: `u${stepNo}-line`,
        tool: 'yellow-crosshair',
        color: 'yellow',
        x: util.x2,
        y: util.y2,
        radius: 3.5,
        label: 'Aim / Endpoint',
      })
      utilAnnots.push({
        id: `u${stepNo}-span`,
        tool: 'movement-line',
        color: 'blue',
        x: util.x,
        y: util.y,
        x2: util.x2,
        y2: util.y2,
      })
    }
    if (util.zoneRadius) {
      utilAnnots.push({
        id: `u${stepNo}-zone`,
        tool: 'highlight-zone',
        color: 'green',
        x: util.x,
        y: util.y,
        radius: util.zoneRadius,
      })
    }

    steps.push({
      stepNumber: stepNo,
      key: `utility-${util.order}`,
      title: `${stepNo}. Utility #${util.order}: ${util.abilityName} [${util.keybind}]`,
      shortLabel: `${stepNo}. ${util.abilityName}`,
      callout: util.placementCallout,
      description: `Why here: ${util.whyHere} Advantage: ${util.tacticalAdvantage}`,
      abilityConfigSummary: `${util.abilityName} [${util.keybind}] — ${util.placementCallout}`,
      annotations: utilAnnots,
    })
  })

  // Completed Defensive Setup step
  const completedStepNum = setup.utilities.length + 2
  const allUtilAnnotations: AnnotationItem[] = [
    {
      id: 'comp-anchor',
      tool: 'red-circle',
      color: 'red',
      x: setup.anchorPosition.x,
      y: setup.anchorPosition.y,
      label: setup.anchorPosition.callout,
    },
  ]
  setup.utilities.forEach((util, idx) => {
    if (util.zoneRadius) {
      allUtilAnnotations.push({
        id: `comp-z-${idx}`,
        tool: 'highlight-zone',
        color: 'green',
        x: util.x,
        y: util.y,
        radius: util.zoneRadius,
      })
    }
    if (util.x2 !== undefined && util.y2 !== undefined) {
      allUtilAnnotations.push({
        id: `comp-l-${idx}`,
        tool: 'movement-line',
        color: 'blue',
        x: util.x,
        y: util.y,
        x2: util.x2,
        y2: util.y2,
      })
    }
    allUtilAnnotations.push({
      id: `comp-u-${idx}`,
      tool: 'blue-marker',
      color: 'blue',
      x: util.x,
      y: util.y,
      label: `#${idx + 1} ${util.abilityName}`,
    })
  })

  steps.push({
    stepNumber: completedStepNum,
    key: 'completed-setup',
    title: `${completedStepNum}. Completed Defensive Web`,
    shortLabel: `${completedStepNum}. Full Web`,
    callout: `${setup.agentName} • Site ${setup.site}`,
    description: `All ${setup.utilities.length} ability placements armed across Site ${setup.site} with Green effect zones protecting ${setup.anchorPosition.callout}.`,
    annotations: allUtilAnnotations,
  })

  // Enemy Entry Detection & Trigger / Fallback step
  const execStepNum = completedStepNum + 1
  const execAnnotations: AnnotationItem[] = [
    ...setup.enemyEntryPaths.map((p, idx) => ({
      id: `ex-in-${idx}`,
      tool: 'red-arrow' as const,
      color: 'red' as const,
      x: p.fromX,
      y: p.fromY,
      x2: p.toX,
      y2: p.toY,
      label: `Enemy: ${p.label}`,
    })),
    ...setup.utilities.map((util, idx) => ({
      id: `ex-trig-${idx}`,
      tool: 'green-landing' as const,
      color: 'green' as const,
      x: util.x,
      y: util.y,
      radius: util.zoneRadius ?? 5,
      label: `${util.abilityName} Triggers`,
    })),
    {
      id: 'ex-anchor-move',
      tool: 'red-arrow',
      color: 'red',
      x: setup.anchorPosition.x,
      y: setup.anchorPosition.y,
      x2: setup.utilities[0]?.x ?? setup.anchorPosition.x,
      y2: setup.utilities[0]?.y ?? setup.anchorPosition.y,
      label: 'Peek / Fallback Move',
    },
  ]

  steps.push({
    stepNumber: execStepNum,
    key: 'when-enemies-enter',
    title: `${execStepNum}. Enemy Entry Detection & Trigger`,
    shortLabel: `${execStepNum}. Trigger`,
    callout: 'Trigger Sequence',
    description: setup.whenEnemiesEnter.join(' -> '),
    annotations: execAnnotations,
  })

  return steps
}
