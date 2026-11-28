import type { AnnotationItem, SentinelSetup, TacticalLineup, VisualStepSpec } from '../types/lab'

export function buildLineupVisualSteps(lineup: TacticalLineup): VisualStepSpec[] {
  const { fromX, fromY, toX, toY, aimX, aimY, bounceX, bounceY } = lineup.minimapCoords
  const targetAimX = aimX ?? (fromX + toX) / 2
  const targetAimY = aimY ?? (fromY + toY) / 2
  const dx = toX - fromX
  const dy = toY - fromY
  const len = Math.max(1, Math.hypot(dx, dy))
  const ux = dx / len
  const uy = dy / len

  // Perpendicular control offset so throw curve stays visually clean
  const curveX = bounceX ?? (fromX + toX) / 2 - uy * 6
  const curveY = bounceY ?? (fromY + toY) / 2 + ux * 6

  const startCallout = lineup.startingCallout || lineup.startingPosition.split('—')[0].trim()
  const cfg = lineup.abilityConfig
  const cfgSummary = cfg
    ? `${lineup.abilityName} [${cfg.keybind}] • ${cfg.chargeBars} • ${cfg.bounces} bounce(s) • ${cfg.stance}`
    : `${lineup.abilityName} • ${lineup.movementInstruction}`

  return [
    {
      stepNumber: 1,
      key: 'starting-position',
      title: 'Screenshot 1 — Starting Position',
      shortLabel: '1. Stand',
      callout: startCallout,
      description: lineup.startingPosition,
      annotations: [
        {
          id: 's1-arrow',
          tool: 'blue-arrow',
          color: 'blue',
          x: Math.max(4, Math.min(96, fromX - ux * 10 - uy * 4)),
          y: Math.max(4, Math.min(96, fromY - uy * 10 + ux * 4)),
          x2: fromX,
          y2: fromY,
          label: 'Stand Spot',
        },
        {
          id: 's1-marker',
          tool: 'start-marker',
          color: 'blue',
          x: fromX,
          y: fromY,
          label: startCallout,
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
      title: 'Screenshot 2 — Aiming Position',
      shortLabel: '2. Aim',
      callout: `${lineup.mapName} ${lineup.site} Aim Ref`,
      description: `${lineup.crosshairPlacement} | Reference: ${lineup.aimReference}`,
      annotations: [
        {
          id: 's2-stand',
          tool: 'start-marker',
          color: 'blue',
          x: fromX,
          y: fromY,
          label: 'Stand',
        },
        {
          id: 's2-aim-arrow',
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
          tool: 'red-crosshair',
          color: 'red',
          x: targetAimX,
          y: targetAimY,
          radius: 5,
          label: 'Crosshair Ref',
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
      title: 'Screenshot 3 — Ability Configuration',
      shortLabel: '3. Config',
      callout: cfgSummary,
      description: `${lineup.movementInstruction}${cfg?.releaseCue ? ` — ${cfg.releaseCue}` : ''}`,
      abilityConfigSummary: cfgSummary,
      annotations: [
        {
          id: 's3-stand',
          tool: 'start-marker',
          color: 'blue',
          x: fromX,
          y: fromY,
          label: startCallout,
        },
        {
          id: 's3-util',
          tool: 'utility-marker',
          color: 'amber',
          x: bounceX ?? targetAimX,
          y: bounceY ?? targetAimY,
          label: cfg ? `${cfg.chargeBars} • ${cfg.bounces}B` : lineup.abilityName,
        },
        {
          id: 's3-zone',
          tool: 'highlight-zone',
          color: 'amber',
          x: bounceX ?? targetAimX,
          y: bounceY ?? targetAimY,
          radius: 4.5,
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
      title: 'Screenshot 4 — Execution & Trajectory',
      shortLabel: '4. Execute',
      callout: cfg?.stance ?? 'Release Timing',
      description: `${lineup.movementInstruction}. ${cfg?.releaseCue ?? lineup.tacticalPurpose}`,
      annotations: [
        {
          id: 's4-stand',
          tool: 'start-marker',
          color: 'blue',
          x: fromX,
          y: fromY,
          label: 'Release Point',
        },
        {
          id: 's4-move',
          tool: 'movement-line',
          color: 'blue',
          x: fromX,
          y: fromY,
          x2: fromX + ux * 5,
          y2: fromY + uy * 5,
          label: cfg?.stance || 'Throw',
        },
        {
          id: 's4-traj',
          tool: 'trajectory-path',
          color: 'red',
          x: fromX,
          y: fromY,
          cx: curveX,
          cy: curveY,
          x2: toX,
          y2: toY,
          label: bounceX ? 'Bounce Arc' : 'Flight Path',
        },
        ...(bounceX !== undefined && bounceY !== undefined
          ? [
              {
                id: 's4-bounce',
                tool: 'utility-marker' as const,
                color: 'amber' as const,
                x: bounceX,
                y: bounceY,
                label: 'Bounce Point',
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
      title: 'Screenshot 5 — Final Landing Location',
      shortLabel: '5. Landing',
      callout: `${lineup.site} Site Target`,
      description: `${lineup.landingLocation}. Result: ${lineup.tacticalPurpose}`,
      annotations: [
        {
          id: 's5-stand',
          tool: 'start-marker',
          color: 'blue',
          x: fromX,
          y: fromY,
          label: startCallout,
        },
        {
          id: 's5-traj',
          tool: 'trajectory-path',
          color: 'amber',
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
          label: `${lineup.abilityName} Lands Here`,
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
    description: `${setup.siteOverviewSummary} Anchor: ${setup.anchorPosition.note}`,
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
        tool: 'start-marker',
        color: 'blue',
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

  // Utility placements 1..3
  setup.utilities.forEach((util, idx) => {
    const stepNo = idx + 2
    const utilAnnots: AnnotationItem[] = [
      {
        id: `u${stepNo}-anchor`,
        tool: 'start-marker',
        color: 'blue',
        x: setup.anchorPosition.x,
        y: setup.anchorPosition.y,
        label: 'Anchor',
      },
      {
        id: `u${stepNo}-marker`,
        tool: 'utility-marker',
        color: 'amber',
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
        tool: 'movement-line',
        color: 'violet',
        x: util.x,
        y: util.y,
        x2: util.x2,
        y2: util.y2,
        label: util.abilityName === 'Trapwire' || util.abilityName === 'Barrier Orb' || util.abilityName === 'Shear' ? 'Barrier / Wire Span' : 'Coverage Line',
      })
    }
    if (util.zoneRadius) {
      utilAnnots.push({
        id: `u${stepNo}-zone`,
        tool: 'highlight-zone',
        color: 'violet',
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
      tool: 'start-marker',
      color: 'blue',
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
        color: 'violet',
        x: util.x,
        y: util.y,
        radius: util.zoneRadius,
      })
    }
    if (util.x2 !== undefined && util.y2 !== undefined) {
      allUtilAnnotations.push({
        id: `comp-l-${idx}`,
        tool: 'movement-line',
        color: 'violet',
        x: util.x,
        y: util.y,
        x2: util.x2,
        y2: util.y2,
      })
    }
    allUtilAnnotations.push({
      id: `comp-u-${idx}`,
      tool: 'utility-marker',
      color: 'amber',
      x: util.x,
      y: util.y,
      label: `#${idx + 1} ${util.abilityName}`,
    })
  })

  steps.push({
    stepNumber: completedStepNum,
    key: 'completed-setup',
    title: `${completedStepNum}. Completed Defensive Setup`,
    shortLabel: `${completedStepNum}. Full Web`,
    callout: `${setup.agentName} • Site ${setup.site}`,
    description: `All ${setup.utilities.length} utility pieces layered together protecting Site ${setup.site} from ${setup.anchorPosition.callout}.`,
    annotations: allUtilAnnotations,
  })

  // Trigger / Enemy Execute step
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
      tool: 'blue-arrow',
      color: 'blue',
      x: setup.anchorPosition.x,
      y: setup.anchorPosition.y,
      x2: setup.utilities[0]?.x ?? setup.anchorPosition.x,
      y2: setup.utilities[0]?.y ?? setup.anchorPosition.y,
      label: 'Punish Swing / Escape',
    },
  ]

  steps.push({
    stepNumber: execStepNum,
    key: 'when-enemies-enter',
    title: `${execStepNum}. When Enemies Enter Site`,
    shortLabel: `${execStepNum}. Execute`,
    callout: 'Trigger Sequence',
    description: setup.whenEnemiesEnter.join(' -> '),
    annotations: execAnnotations,
  })

  return steps
}
