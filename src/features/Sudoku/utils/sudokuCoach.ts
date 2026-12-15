// [2026-12-15] [16:43] - FEATURE: Live-Strategie-Coach für den Sudoku-Übungsmodus (7 logische Strategien: Naked/Hidden Single, Zeiger-Paar, Claiming, Naked/Hidden Pair, X-Wing inkl. Notizen-Bereinigung & Schritt-für-Schritt-Erklärung).
// src/features/Sudoku/utils/sudokuCoach.ts
import type { CellData } from '../hooks/useSudokuGame';

export type CoachStepKind = 'PLACE' | 'ELIMINATE' | 'ERROR' | 'FALLBACK';

export interface CoachElimination {
  cellIndex: number;
  digits: number[];
  remainingCandidates: number[];
}

export interface SudokuCoachStep {
  kind: CoachStepKind;
  strategyName: string;
  title: string;
  explanation: string;
  /** Primär betroffene Zelle (z. B. Zielfeld beim Setzen oder erstes betroffenes Feld) */
  targetIndex: number;
  /** Einzutragende Ziffer bei PLACE oder FALLBACK */
  targetDigit?: number;
  /** Mitbeteiligte Zellen (z. B. Paar-Partner, Block-/Linienzellen) */
  highlightIndices: number[];
  /** Zu streichende Kandidaten bei ELIMINATE */
  eliminations?: CoachElimination[];
}

const formatCellCoord = (index: number): string => {
  const row = Math.floor(index / 9) + 1;
  const col = (index % 9) + 1;
  return `Z${row}/S${col}`;
};

const getBlockName = (block: number): string => {
  const names = [
    'oben links',
    'oben Mitte',
    'oben rechts',
    'Mitte links',
    'Mitte',
    'Mitte rechts',
    'unten links',
    'unten Mitte',
    'unten rechts'
  ];
  return names[block] || `${block + 1}`;
};

const computeBaseCandidates = (
  board: CellData[],
  sessionEliminations: Record<number, number[]>
): Map<number, number[]> => {
  const candidates = new Map<number, number[]>();

  for (const cell of board) {
    if (cell.value !== null) continue;
    const used = new Set<number>();
    for (const other of board) {
      if (other.value === null) continue;
      if (other.row === cell.row || other.col === cell.col || other.block === cell.block) {
        used.add(other.value);
      }
    }
    const extraElims = new Set<number>(sessionEliminations[cell.index] || []);
    const list: number[] = [];
    for (let d = 1; d <= 9; d++) {
      if (!used.has(d) && !extraElims.has(d)) {
        list.push(d);
      }
    }
    candidates.set(cell.index, list);
  }

  return candidates;
};

const getUnitCells = (
  board: CellData[],
  unitType: 'row' | 'col' | 'block',
  unitIndex: number
): CellData[] => {
  return board.filter(c => c[unitType] === unitIndex);
};

const unitLabel = (unitType: 'row' | 'col' | 'block', unitIndex: number): string => {
  if (unitType === 'row') return `Zeile ${unitIndex + 1}`;
  if (unitType === 'col') return `Spalte ${unitIndex + 1}`;
  return `Block ${getBlockName(unitIndex)}`;
};

/**
 * Prüft, ob eine geplante Kandidaten-Streichung noch nicht in den Zellnotizen (oder Session) erledigt wurde.
 */
const isEliminationRelevant = (
  board: CellData[],
  candidates: Map<number, number[]>,
  cellIndex: number,
  digits: number[]
): boolean => {
  const cell = board[cellIndex];
  if (!cell || cell.value !== null) return false;
  const cand = candidates.get(cellIndex) || [];
  return digits.some(d => cand.includes(d));
};

const buildEliminations = (
  candidates: Map<number, number[]>,
  targets: { cellIndex: number; digits: number[] }[]
): CoachElimination[] => {
  const merged = new Map<number, Set<number>>();
  for (const t of targets) {
    const existing = merged.get(t.cellIndex) || new Set<number>();
    t.digits.forEach(d => existing.add(d));
    merged.set(t.cellIndex, existing);
  }

  const result: CoachElimination[] = [];
  merged.forEach((digitSet, cellIndex) => {
    const current = candidates.get(cellIndex) || [];
    const digitsToRemove = Array.from(digitSet).filter(d => current.includes(d)).sort((a, b) => a - b);
    if (digitsToRemove.length > 0) {
      result.push({
        cellIndex,
        digits: digitsToRemove,
        remainingCandidates: current.filter(d => !digitSet.has(d))
      });
    }
  });
  return result;
};

/**
 * Analysiert das aktuelle Sudoku-Brett und liefert den leichtesten nächsten logischen Schritt
 * (inkl. deutscher Erklärung und Markierung der beteiligten Felder).
 */
export const findNextLearningStep = (
  board: CellData[],
  sessionEliminations: Record<number, number[]> = {}
): SudokuCoachStep | null => {
  if (board.length !== 81) return null;

  // 0. Fehlerprüfung: Stehen bereits falsche Zahlen auf dem Brett?
  const wrongCells = board.filter(c => !c.isFixed && c.value !== null && c.value !== c.solution);
  if (wrongCells.length > 0) {
    return {
      kind: 'ERROR',
      strategyName: 'Brett-Prüfung',
      title: 'Zuerst falsche Zahlen korrigieren',
      explanation: `${wrongCells.length === 1 ? 'Ein eingetragenes Feld' : `${wrongCells.length} eingetragene Felder`} passt nicht zur Lösung (z. B. ${formatCellCoord(wrongCells[0].index)}). Nutze „🛟 Retten“ oder korrigiere das markierte Feld, sonst greifen die Logik-Strategien falsch.`,
      targetIndex: wrongCells[0].index,
      highlightIndices: wrongCells.map(c => c.index)
    };
  }

  const emptyCells = board.filter(c => c.value === null);
  if (emptyCells.length === 0) return null;

  const candidates = computeBaseCandidates(board, sessionEliminations);

  // 1. NAKED SINGLE (Einziger Kandidat im Feld)
  for (const cell of emptyCells) {
    const cand = candidates.get(cell.index) || [];
    if (cand.length === 1) {
      const digit = cand[0];
      const blockingPeers = board
        .filter(
          other =>
            other.index !== cell.index &&
            other.value !== null &&
            (other.row === cell.row || other.col === cell.col || other.block === cell.block)
        )
        .map(o => o.index);
      return {
        kind: 'PLACE',
        strategyName: 'Einziger Kandidat (Naked Single)',
        title: `Feld ${formatCellCoord(cell.index)} lässt nur eine Zahl zu`,
        explanation: `In ${formatCellCoord(cell.index)} (Block ${getBlockName(cell.block)}) sind durch Zeile ${cell.row + 1}, Spalte ${cell.col + 1} und den Block bereits 8 von 9 Ziffern belegt. Es bleibt ausschließlich die ${digit} übrig.`,
        targetIndex: cell.index,
        targetDigit: digit,
        highlightIndices: blockingPeers
      };
    }
  }

  // 2. HIDDEN SINGLE (Versteckter Einzelgänger in Block, Zeile oder Spalte)
  const unitTypes: ('block' | 'row' | 'col')[] = ['block', 'row', 'col'];
  for (const unitType of unitTypes) {
    for (let u = 0; u < 9; u++) {
      const unitCells = getUnitCells(board, unitType, u);
      const emptyInUnit = unitCells.filter(c => c.value === null);

      for (let d = 1; d <= 9; d++) {
        if (unitCells.some(c => c.value === d)) continue;
        const possible = emptyInUnit.filter(c => (candidates.get(c.index) || []).includes(d));
        if (possible.length === 1) {
          const target = possible[0];
          const unitIndices = unitCells.map(c => c.index).filter(idx => idx !== target.index);
          return {
            kind: 'PLACE',
            strategyName: 'Versteckter Einzelgänger (Hidden Single)',
            title: `Die ${d} hat in ${unitLabel(unitType, u)} nur 1 Platz`,
            explanation: `In ${unitLabel(unitType, u)} fehlt noch die ${d}. Alle anderen leeren Felder dieser Einheit sind bereits durch kreuzende Zeilen, Spalten oder Blöcke für die ${d} blockiert – sie passt nur in ${formatCellCoord(target.index)}.`,
            targetIndex: target.index,
            targetDigit: d,
            highlightIndices: unitIndices
          };
        }
      }
    }
  }

  // 3. POINTING PAIR / TRIPLE (Zeiger-Kandidaten: Block -> Zeile/Spalte)
  for (let b = 0; b < 9; b++) {
    const blockCells = getUnitCells(board, 'block', b);
    const emptyBlock = blockCells.filter(c => c.value === null);

    for (let d = 1; d <= 9; d++) {
      const possible = emptyBlock.filter(c => (candidates.get(c.index) || []).includes(d));
      if (possible.length < 2 || possible.length > 3) continue;

      const rows = new Set(possible.map(c => c.row));
      if (rows.size === 1) {
        const targetRow = possible[0].row;
        const outsideTargets = board
          .filter(
            c =>
              c.row === targetRow &&
              c.block !== b &&
              c.value === null &&
              isEliminationRelevant(board, candidates, c.index, [d])
          )
          .map(c => ({ cellIndex: c.index, digits: [d] }));

        const elims = buildEliminations(candidates, outsideTargets);
        if (elims.length > 0) {
          return {
            kind: 'ELIMINATE',
            strategyName: 'Zeiger-Paar (Pointing)',
            title: `Die ${d} zeigt in Block ${getBlockName(b)} auf Zeile ${targetRow + 1}`,
            explanation: `In Block ${getBlockName(b)} kommt die ${d} ausschließlich in Zeile ${targetRow + 1} vor (${possible.map(p => formatCellCoord(p.index)).join(', ')}). Daher kann die ${d} im restlichen Teil von Zeile ${targetRow + 1} gestrichen werden.`,
            targetIndex: possible[0].index,
            highlightIndices: [...possible.map(p => p.index), ...elims.map(e => e.cellIndex)],
            eliminations: elims
          };
        }
      }

      const cols = new Set(possible.map(c => c.col));
      if (cols.size === 1) {
        const targetCol = possible[0].col;
        const outsideTargets = board
          .filter(
            c =>
              c.col === targetCol &&
              c.block !== b &&
              c.value === null &&
              isEliminationRelevant(board, candidates, c.index, [d])
          )
          .map(c => ({ cellIndex: c.index, digits: [d] }));

        const elims = buildEliminations(candidates, outsideTargets);
        if (elims.length > 0) {
          return {
            kind: 'ELIMINATE',
            strategyName: 'Zeiger-Paar (Pointing)',
            title: `Die ${d} zeigt in Block ${getBlockName(b)} auf Spalte ${targetCol + 1}`,
            explanation: `In Block ${getBlockName(b)} kommt die ${d} ausschließlich in Spalte ${targetCol + 1} vor (${possible.map(p => formatCellCoord(p.index)).join(', ')}). Daher kann die ${d} im restlichen Teil von Spalte ${targetCol + 1} gestrichen werden.`,
            targetIndex: possible[0].index,
            highlightIndices: [...possible.map(p => p.index), ...elims.map(e => e.cellIndex)],
            eliminations: elims
          };
        }
      }
    }
  }

  // 4. CLAIMING / BOX-LINE REDUCTION (Linie -> Block)
  const lineTypes: ('row' | 'col')[] = ['row', 'col'];
  for (const lineType of lineTypes) {
    for (let u = 0; u < 9; u++) {
      const lineCells = getUnitCells(board, lineType, u);
      const emptyLine = lineCells.filter(c => c.value === null);

      for (let d = 1; d <= 9; d++) {
        const possible = emptyLine.filter(c => (candidates.get(c.index) || []).includes(d));
        if (possible.length < 2 || possible.length > 3) continue;

        const blocks = new Set(possible.map(c => c.block));
        if (blocks.size === 1) {
          const targetBlock = possible[0].block;
          const outsideTargets = board
            .filter(
              c =>
                c.block === targetBlock &&
                c[lineType] !== u &&
                c.value === null &&
                isEliminationRelevant(board, candidates, c.index, [d])
            )
            .map(c => ({ cellIndex: c.index, digits: [d] }));

          const elims = buildEliminations(candidates, outsideTargets);
          if (elims.length > 0) {
            return {
              kind: 'ELIMINATE',
              strategyName: 'Linien-Block-Reduktion (Claiming)',
              title: `${unitLabel(lineType, u)} bindet die ${d} in Block ${getBlockName(targetBlock)}`,
              explanation: `In ${unitLabel(lineType, u)} liegt die ${d} ausschließlich innerhalb von Block ${getBlockName(targetBlock)}. Deshalb wird die ${d} in allen anderen Feldern dieses Blocks ausgeschlossen.`,
              targetIndex: possible[0].index,
              highlightIndices: [...possible.map(p => p.index), ...elims.map(e => e.cellIndex)],
              eliminations: elims
            };
          }
        }
      }
    }
  }

  // 5. NAKED PAIR (Zwillings-Paar in Block, Zeile oder Spalte)
  for (const unitType of unitTypes) {
    for (let u = 0; u < 9; u++) {
      const unitCells = getUnitCells(board, unitType, u).filter(c => c.value === null);
      const twoCandCells = unitCells.filter(c => (candidates.get(c.index) || []).length === 2);

      for (let i = 0; i < twoCandCells.length; i++) {
        for (let j = i + 1; j < twoCandCells.length; j++) {
          const c1 = twoCandCells[i];
          const c2 = twoCandCells[j];
          const cand1 = candidates.get(c1.index) || [];
          const cand2 = candidates.get(c2.index) || [];
          if (cand1[0] !== cand2[0] || cand1[1] !== cand2[1]) continue;

          const pairDigits = [cand1[0], cand1[1]];
          const otherTargets = unitCells
            .filter(
              c =>
                c.index !== c1.index &&
                c.index !== c2.index &&
                isEliminationRelevant(board, candidates, c.index, pairDigits)
            )
            .map(c => ({ cellIndex: c.index, digits: pairDigits }));

          const elims = buildEliminations(candidates, otherTargets);
          if (elims.length > 0) {
            return {
              kind: 'ELIMINATE',
              strategyName: 'Zwillings-Paar (Naked Pair)',
              title: `Paar {${pairDigits[0]}, ${pairDigits[1]}} in ${unitLabel(unitType, u)}`,
              explanation: `Die Felder ${formatCellCoord(c1.index)} und ${formatCellCoord(c2.index)} haben in ${unitLabel(unitType, u)} exakt dieselben zwei Möglichkeiten (${pairDigits[0]} und ${pairDigits[1]}). Damit sind ${pairDigits[0]} und ${pairDigits[1]} für alle anderen Felder dieser Einheit gesperrt.`,
              targetIndex: c1.index,
              highlightIndices: [c1.index, c2.index, ...elims.map(e => e.cellIndex)],
              eliminations: elims
            };
          }
        }
      }
    }
  }

  // 6. HIDDEN PAIR (Verstecktes Paar in Block, Zeile oder Spalte)
  for (const unitType of unitTypes) {
    for (let u = 0; u < 9; u++) {
      const emptyInUnit = getUnitCells(board, unitType, u).filter(c => c.value === null);

      const digitPositions = new Map<number, number[]>();
      for (let d = 1; d <= 9; d++) {
        const pos = emptyInUnit.filter(c => (candidates.get(c.index) || []).includes(d)).map(c => c.index);
        if (pos.length === 2) {
          digitPositions.set(d, pos);
        }
      }

      const pairDigits = Array.from(digitPositions.keys());
      for (let i = 0; i < pairDigits.length; i++) {
        for (let j = i + 1; j < pairDigits.length; j++) {
          const d1 = pairDigits[i];
          const d2 = pairDigits[j];
          const p1 = digitPositions.get(d1)!;
          const p2 = digitPositions.get(d2)!;
          if (p1[0] !== p2[0] || p1[1] !== p2[1]) continue;

          const targets = p1
            .map(idx => {
              const extra = (candidates.get(idx) || []).filter(d => d !== d1 && d !== d2);
              return { cellIndex: idx, digits: extra };
            })
            .filter(t => t.digits.length > 0);

          const elims = buildEliminations(candidates, targets);
          if (elims.length > 0) {
            return {
              kind: 'ELIMINATE',
              strategyName: 'Verstecktes Paar (Hidden Pair)',
              title: `Verstecktes Paar {${d1}, ${d2}} in ${unitLabel(unitType, u)}`,
              explanation: `In ${unitLabel(unitType, u)} kommen die Ziffern ${d1} und ${d2} nur noch in den beiden Feldern ${formatCellCoord(p1[0])} und ${formatCellCoord(p1[1])} vor. Alle anderen Notizen in diesen zwei Feldern können daher gestrichen werden.`,
              targetIndex: p1[0],
              highlightIndices: [p1[0], p1[1]],
              eliminations: elims
            };
          }
        }
      }
    }
  }

  // 7. X-WING (Zeilen- & Spalten-X-Wing)
  for (const primary of lineTypes) {
    const secondary: 'row' | 'col' = primary === 'row' ? 'col' : 'row';

    for (let d = 1; d <= 9; d++) {
      const twoSpotLines: { lineIdx: number; secIndices: [number, number]; cells: number[] }[] = [];

      for (let l = 0; l < 9; l++) {
        const lineCells = getUnitCells(board, primary, l).filter(
          c => c.value === null && (candidates.get(c.index) || []).includes(d)
        );
        if (lineCells.length === 2) {
          const s0 = lineCells[0][secondary];
          const s1 = lineCells[1][secondary];
          const sortedSec: [number, number] = s0 < s1 ? [s0, s1] : [s1, s0];
          twoSpotLines.push({
            lineIdx: l,
            secIndices: sortedSec,
            cells: [lineCells[0].index, lineCells[1].index]
          });
        }
      }

      for (let i = 0; i < twoSpotLines.length; i++) {
        for (let j = i + 1; j < twoSpotLines.length; j++) {
          const l1 = twoSpotLines[i];
          const l2 = twoSpotLines[j];
          if (l1.secIndices[0] !== l2.secIndices[0] || l1.secIndices[1] !== l2.secIndices[1]) continue;

          const [secA, secB] = l1.secIndices;
          const outsideTargets = board
            .filter(
              c =>
                c.value === null &&
                (c[secondary] === secA || c[secondary] === secB) &&
                c[primary] !== l1.lineIdx &&
                c[primary] !== l2.lineIdx &&
                isEliminationRelevant(board, candidates, c.index, [d])
            )
            .map(c => ({ cellIndex: c.index, digits: [d] }));

          const elims = buildEliminations(candidates, outsideTargets);
          if (elims.length > 0) {
            const pLabel = primary === 'row' ? 'Zeilen' : 'Spalten';
            const sLabel = secondary === 'row' ? 'Zeilen' : 'Spalten';
            return {
              kind: 'ELIMINATE',
              strategyName: 'X-Wing',
              title: `X-Wing für die ${d} (${pLabel} ${l1.lineIdx + 1} & ${l2.lineIdx + 1})`,
              explanation: `In den ${pLabel} ${l1.lineIdx + 1} und ${l2.lineIdx + 1} passt die ${d} jeweils nur in genau dieselben zwei ${sLabel} (${secA + 1} und ${secB + 1}). Dadurch bildet sie ein Rechteck und kann in allen anderen Feldern der ${sLabel} ${secA + 1} und ${secB + 1} gestrichen werden.`,
              targetIndex: l1.cells[0],
              highlightIndices: [...l1.cells, ...l2.cells, ...elims.map(e => e.cellIndex)],
              eliminations: elims
            };
          }
        }
      }
    }
  }

  // 8. FALLBACK (nur wenn keine der 7 Strategien mehr greift)
  let bestCell = emptyCells[0];
  let bestCount = (candidates.get(bestCell.index) || []).length;
  for (const c of emptyCells) {
    const len = (candidates.get(c.index) || []).length;
    if (len < bestCount) {
      bestCell = c;
      bestCount = len;
    }
  }

  return {
    kind: 'FALLBACK',
    strategyName: 'Experten-Kette',
    title: `Direkter Hinweis für ${formatCellCoord(bestCell.index)}`,
    explanation: `Hier greift keine der 7 Standard-Strategien direkt (es wäre eine längere Verkettung nötig). In ${formatCellCoord(bestCell.index)} gehört laut Lösung die ${bestCell.solution}.`,
    targetIndex: bestCell.index,
    targetDigit: bestCell.solution,
    highlightIndices: []
  };
};
// --- END OF FILE ---