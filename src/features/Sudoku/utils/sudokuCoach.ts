// [2026-12-17] - FEATURE: Lern-Coach um 3 Experten-Strategien erweitert: Naked Triple, Hidden Triple und XY-Wing (jetzt 10 logische Strategien).
// [2026-12-16] - FEATURE: Snyder-First-Stufenlogik (Snyder-Paare im Block vor Claiming/Naked Pair/X-Wing) und Pointing-Snyder-Markierung ergänzt.
// [2026-12-16] - UX-IMPROVEMENT: CoachSourcePreview (Muster-Zellen inkl. Kandidaten & Highlight-Ziffern) sowie strategySummary + whyNow für alle Strategien ergänzt.
// [2026-12-15] [16:43] - FEATURE: Live-Strategie-Coach für den Sudoku-Übungsmodus (7 logische Strategien: Naked/Hidden Single, Zeiger-Paar, Claiming, Naked/Hidden Pair, X-Wing inkl. Notizen-Bereinigung & Schritt-für-Schritt-Erklärung).
// src/features/Sudoku/utils/sudokuCoach.ts
import type { CellData } from '../hooks/useSudokuGame';

export type CoachStepKind = 'PLACE' | 'ELIMINATE' | 'SNYDER' | 'ERROR' | 'FALLBACK';

export interface CoachElimination {
  cellIndex: number;
  digits: number[];
  remainingCandidates: number[];
}

export interface CoachSourcePreview {
  cellIndex: number;
  candidates: number[];
  highlightDigits: number[];
}

export interface SudokuCoachStep {
  kind: CoachStepKind;
  strategyName: string;
  title: string;
  explanation: string;
  /** Allgemeine Erklärung der Strategie */
  strategySummary: string;
  /** Warum der Coach genau diesen Schritt jetzt vorschlägt */
  whyNow: string;
  /** Primär betroffene Zelle (z. B. Zielfeld beim Setzen oder erstes betroffenes Feld) */
  targetIndex: number;
  /** Einzutragende Ziffer bei PLACE oder FALLBACK */
  targetDigit?: number;
  /** Mitbeteiligte Zellen (z. B. Paar-Partner, Block-/Linienzellen) */
  highlightIndices: number[];
  /** Muster-/Ursache-Zellen inkl. Kandidaten-Vorschau bei ELIMINATE */
  sourcePreviews?: CoachSourcePreview[];
  /** Auslösende/sperrende Ziffern auf dem Brett */
  blockerIndices?: number[];
  /** Sperr-Linien von den Blockern in die betroffene Einheit */
  rayIndices?: number[];
  /** Zu streichende Kandidaten bei ELIMINATE */
  eliminations?: CoachElimination[];
  /** Snyder-Paar für SNYDER-Schritt */
  snyderPair?: { cellIndices: [number, number]; digit: number };
  /** Falls gesetzt, wird beim ELIMINATE-Schritt in leeren Muster-Zellen nur diese Snyder-Ziffer blau eingetragen */
  snyderDigit?: number;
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

const buildSourcePreviews = (
  candidates: Map<number, number[]>,
  cellIndices: number[],
  highlightDigits: number[]
): CoachSourcePreview[] => {
  return cellIndices.map(cellIndex => ({
    cellIndex,
    candidates: candidates.get(cellIndex) || [],
    highlightDigits
  }));
};

const computeBlockersAndRays = (
  board: CellData[],
  digit: number,
  blockedEmptyCells: CellData[]
): { blockerIndices: number[]; rayIndices: number[] } => {
  const blockerSet = new Set<number>();
  const raySet = new Set<number>();
  const digitCells = board.filter(c => c.value === digit);

  for (const emptyCell of blockedEmptyCells) {
    const blocker = digitCells.find(
      b => b.row === emptyCell.row || b.col === emptyCell.col || b.block === emptyCell.block
    );
    if (!blocker) continue;

    blockerSet.add(blocker.index);

    if (blocker.row === emptyCell.row) {
      const minC = Math.min(blocker.col, emptyCell.col);
      const maxC = Math.max(blocker.col, emptyCell.col);
      for (let c = minC; c <= maxC; c++) {
        const idx = blocker.row * 9 + c;
        if (idx !== blocker.index) raySet.add(idx);
      }
    } else if (blocker.col === emptyCell.col) {
      const minR = Math.min(blocker.row, emptyCell.row);
      const maxR = Math.max(blocker.row, emptyCell.row);
      for (let r = minR; r <= maxR; r++) {
        const idx = r * 9 + blocker.col;
        if (idx !== blocker.index) raySet.add(idx);
      }
    } else if (blocker.block === emptyCell.block) {
      raySet.add(emptyCell.index);
    }
  }

  return {
    blockerIndices: Array.from(blockerSet),
    rayIndices: Array.from(raySet)
  };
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
      strategySummary: 'Der Coach prüft zuerst, ob alle bisher gesetzten Ziffern zur Lösung passen.',
      whyNow: 'Solange mindestens eine falsche Zahl auf dem Brett steht, blockiert sie gültige Kandidaten und jede weitere Logik-Analyse würde falsche Schlüsse ziehen.',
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
        strategySummary: 'Beim Naked Single (Einziger Kandidat) schließt du für ein einzelnes Feld alle Ziffern aus, die bereits in derselben Zeile, Spalte oder demselben 3×3-Block stehen. Bleibt nur 1 Ziffer übrig, ist sie sicher.',
        whyNow: 'Das ist die einfachste und direkteste Methode: Du kannst sofort eine endgültige Zahl eintragen, ohne erst Notizen zu reduzieren.',
        targetIndex: cell.index,
        targetDigit: digit,
        highlightIndices: blockingPeers,
        blockerIndices: blockingPeers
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
          const blockedEmpty = emptyInUnit.filter(c => c.index !== target.index);
          const { blockerIndices, rayIndices } = computeBlockersAndRays(board, d, blockedEmpty);
          const unitIndices = unitCells.map(c => c.index).filter(idx => idx !== target.index);
          return {
            kind: 'PLACE',
            strategyName: 'Versteckter Einzelgänger (Hidden Single)',
            title: `Die ${d} hat in ${unitLabel(unitType, u)} nur 1 Platz`,
            explanation: `In ${unitLabel(unitType, u)} fehlt noch die ${d}. Alle anderen leeren Felder dieser Einheit sind bereits durch kreuzende Zeilen, Spalten oder Blöcke für die ${d} blockiert – sie passt nur in ${formatCellCoord(target.index)}.`,
            strategySummary: 'Beim Hidden Single (Versteckter Einzelgänger) schaust du auf eine ganze Einheit (Block, Zeile oder Spalte) und prüfst, wo eine fehlende Ziffer überhaupt noch hinpasst. Gibt es nur noch 1 mögliches Feld, gehört sie genau dorthin – auch wenn in diesem Feld theoretisch noch andere Kandidaten stehen.',
            whyNow: 'Es gibt aktuell kein Feld mehr mit nur einem einzigen Kandidaten (Naked Single). Über den Blick auf die ganze Einheit lässt sich die nächste Zahl aber direkt sicher eintragen.',
            targetIndex: target.index,
            targetDigit: d,
            highlightIndices: unitIndices,
            blockerIndices,
            rayIndices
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
          const sourceIndices = possible.map(p => p.index);
          const blockedInBlock = emptyBlock.filter(c => !possible.some(p => p.index === c.index));
          const { blockerIndices, rayIndices } = computeBlockersAndRays(board, d, blockedInBlock);
          return {
            kind: 'ELIMINATE',
            strategyName: 'Zeiger-Paar (Pointing)',
            title: `Die ${d} zeigt in Block ${getBlockName(b)} auf Zeile ${targetRow + 1}`,
            explanation: `In Block ${getBlockName(b)} kommt die ${d} ausschließlich in Zeile ${targetRow + 1} vor (${possible.map(p => formatCellCoord(p.index)).join(', ')}). Daher kann die ${d} im restlichen Teil von Zeile ${targetRow + 1} gestrichen werden.`,
            strategySummary: `Beim Zeiger-Paar (Pointing) liegt eine fehlende Ziffer (${d}) innerhalb eines 3×3-Blocks nur noch in einer einzigen Zeile (oder Spalte). Weil die ${d} in diesem Block zwingend auf einem der gelben Felder stehen muss, „zeigt“ sie entlang dieser Linie und sperrt die ${d} für den Rest der Zeile außerhalb des Blocks.`,
            whyNow: 'Aktuell lässt sich keine Zahl direkt eintragen (kein Naked oder Hidden Single). Deshalb streichen wir zuerst unmögliche Kandidaten aus den Notizen – oft wird dadurch sofort ein neuer direkter Zug frei.',
            targetIndex: possible[0].index,
            highlightIndices: [...sourceIndices, ...elims.map(e => e.cellIndex)],
            sourcePreviews: possible.length === 2
              ? sourceIndices.map(idx => ({ cellIndex: idx, candidates: [d], highlightDigits: [d] }))
              : buildSourcePreviews(candidates, sourceIndices, [d]),
            blockerIndices,
            rayIndices,
            eliminations: elims,
            snyderDigit: possible.length === 2 ? d : undefined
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
          const sourceIndices = possible.map(p => p.index);
          const blockedInBlock = emptyBlock.filter(c => !possible.some(p => p.index === c.index));
          const { blockerIndices, rayIndices } = computeBlockersAndRays(board, d, blockedInBlock);
          return {
            kind: 'ELIMINATE',
            strategyName: 'Zeiger-Paar (Pointing)',
            title: `Die ${d} zeigt in Block ${getBlockName(b)} auf Spalte ${targetCol + 1}`,
            explanation: `In Block ${getBlockName(b)} kommt die ${d} ausschließlich in Spalte ${targetCol + 1} vor (${possible.map(p => formatCellCoord(p.index)).join(', ')}). Daher kann die ${d} im restlichen Teil von Spalte ${targetCol + 1} gestrichen werden.`,
            strategySummary: `Beim Zeiger-Paar (Pointing) liegt eine fehlende Ziffer (${d}) innerhalb eines 3×3-Blocks nur noch in einer einzigen Spalte (oder Zeile). Weil die ${d} in diesem Block zwingend auf einem der gelben Felder stehen muss, „zeigt“ sie entlang dieser Spalte und sperrt die ${d} für den Rest der Spalte außerhalb des Blocks.`,
            whyNow: 'Aktuell lässt sich keine Zahl direkt eintragen (kein Naked oder Hidden Single). Deshalb streichen wir zuerst unmögliche Kandidaten aus den Notizen – oft wird dadurch sofort ein neuer direkter Zug frei.',
            targetIndex: possible[0].index,
            highlightIndices: [...sourceIndices, ...elims.map(e => e.cellIndex)],
            sourcePreviews: possible.length === 2
              ? sourceIndices.map(idx => ({ cellIndex: idx, candidates: [d], highlightDigits: [d] }))
              : buildSourcePreviews(candidates, sourceIndices, [d]),
            blockerIndices,
            rayIndices,
            eliminations: elims,
            snyderDigit: possible.length === 2 ? d : undefined
          };
        }
      }
    }
  }

  // 3b. SNYDER-PAAR IM BLOCK (nur 2 mögliche Felder im 3×3-Block -> blaue Paar-Notiz)
  for (let b = 0; b < 9; b++) {
    const blockCells = getUnitCells(board, 'block', b);
    const emptyBlock = blockCells.filter(c => c.value === null);

    for (let d = 1; d <= 9; d++) {
      if (blockCells.some(c => c.value === d)) continue;
      const possible = emptyBlock.filter(c => (candidates.get(c.index) || []).includes(d));
      if (possible.length !== 2) continue;

      const needsSnyder = possible.some(c => !(c.pairNotes || []).includes(d));
      if (!needsSnyder) continue;

      const sourceIndices = possible.map(p => p.index);
      const blockedInBlock = emptyBlock.filter(c => !sourceIndices.includes(c.index));
      const { blockerIndices, rayIndices } = computeBlockersAndRays(board, d, blockedInBlock);

      return {
        kind: 'SNYDER',
        strategyName: 'Snyder-Paar (Block-Notiz)',
        title: `Die ${d} hat in Block ${getBlockName(b)} nur 2 Plätze`,
        explanation: `In Block ${getBlockName(b)} passt die ${d} ausschließlich in ${formatCellCoord(possible[0].index)} und ${formatCellCoord(possible[1].index)}. Wir merken sie dort als blaues Snyder-Paar vor.`,
        strategySummary: `Bei der Snyder-Notation trägst du eine Ziffer (${d}) nur dann blau in einem 3×3-Block ein, wenn sie dort genau 2 Plätze hat. Blau bedeutet: „In diesem Block liegt die ${d} auf einem dieser 2 Felder“ – weitere Zahlen können in den Feldern trotzdem noch möglich sein!`,
        whyNow: 'Aktuell gibt es keinen direkten Treffer und kein Zeiger-Paar. Bevor wir das ganze Brett mit Voll-Notizen füllen, markieren wir wie auf Papier Schritt für Schritt die klaren 2er-Paare im Block.',
        targetIndex: possible[0].index,
        highlightIndices: sourceIndices,
        sourcePreviews: sourceIndices.map(idx => ({
          cellIndex: idx,
          candidates: [d],
          highlightDigits: [d]
        })),
        blockerIndices,
        rayIndices,
        snyderPair: { cellIndices: [possible[0].index, possible[1].index], digit: d }
      };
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
            const sourceIndices = possible.map(p => p.index);
            const blockedInLine = emptyLine.filter(c => !possible.some(p => p.index === c.index));
            const { blockerIndices, rayIndices } = computeBlockersAndRays(board, d, blockedInLine);
            return {
              kind: 'ELIMINATE',
              strategyName: 'Linien-Block-Reduktion (Claiming)',
              title: `${unitLabel(lineType, u)} bindet die ${d} in Block ${getBlockName(targetBlock)}`,
              explanation: `In ${unitLabel(lineType, u)} liegt die ${d} ausschließlich innerhalb von Block ${getBlockName(targetBlock)}. Deshalb wird die ${d} in allen anderen Feldern dieses Blocks ausgeschlossen.`,
              strategySummary: `Bei Claiming (Umkehrung des Zeiger-Paars) passt eine Ziffer (${d}) innerhalb einer ganzen Zeile oder Spalte nur noch in einen einzigen 3×3-Block. Da die ${d} in dieser Linie genau dort liegen muss, „beansprucht“ sie die Ziffer für sich – im restlichen Block darf sie nicht mehr vorkommen.`,
              whyNow: 'Es gibt aktuell weder direkte Einer noch ein Zeiger-Paar. Durch das Bereinigen der Block-Notizen verkleinern wir die Auswahl für die nächsten Schritte.',
              targetIndex: possible[0].index,
              highlightIndices: [...sourceIndices, ...elims.map(e => e.cellIndex)],
              sourcePreviews: buildSourcePreviews(candidates, sourceIndices, [d]),
              blockerIndices,
              rayIndices,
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
            const sourceIndices = [c1.index, c2.index];
            return {
              kind: 'ELIMINATE',
              strategyName: 'Zwillings-Paar (Naked Pair)',
              title: `Paar {${pairDigits[0]}, ${pairDigits[1]}} in ${unitLabel(unitType, u)}`,
              explanation: `Die Felder ${formatCellCoord(c1.index)} und ${formatCellCoord(c2.index)} haben in ${unitLabel(unitType, u)} exakt dieselben zwei Möglichkeiten (${pairDigits[0]} und ${pairDigits[1]}). Damit sind ${pairDigits[0]} und ${pairDigits[1]} für alle anderen Felder dieser Einheit gesperrt.`,
              strategySummary: `Beim Zwillings-Paar (Naked Pair) teilen sich zwei Felder in derselben Einheit exakt dieselben zwei Kandidaten (${pairDigits[0]} und ${pairDigits[1]}). Egal wie herum sie am Ende verteilt sind – diese beiden Zahlen sind für die beiden gelben Felder reserviert und fallen in allen anderen Feldern der Einheit weg.`,
              whyNow: 'Direkte Züge und Linien-Block-Ausschlüsse reichen gerade nicht weiter. Mit diesem Paar reduzieren wir gezielt mehrere Felder auf einmal.',
              targetIndex: c1.index,
              highlightIndices: [c1.index, c2.index, ...elims.map(e => e.cellIndex)],
              sourcePreviews: buildSourcePreviews(candidates, sourceIndices, pairDigits),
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
            const sourceIndices = [p1[0], p1[1]];
            return {
              kind: 'ELIMINATE',
              strategyName: 'Verstecktes Paar (Hidden Pair)',
              title: `Verstecktes Paar {${d1}, ${d2}} in ${unitLabel(unitType, u)}`,
              explanation: `In ${unitLabel(unitType, u)} kommen die Ziffern ${d1} und ${d2} nur noch in den beiden Feldern ${formatCellCoord(p1[0])} und ${formatCellCoord(p1[1])} vor. Alle anderen Notizen in diesen zwei Feldern können daher gestrichen werden.`,
              strategySummary: `Beim Versteckten Paar (Hidden Pair) verstecken sich zwei Ziffern (${d1} und ${d2}) zwischen vielen anderen Notizen – kommen aber in dieser Einheit nirgendwo sonst vor als in diesen beiden Feldern. Da beide Felder damit für ${d1} und ${d2} reserviert sind, müssen alle anderen Kandidaten dort raus.`,
              whyNow: 'Einfachere Strategien greifen aktuell nicht. Durch das Freilegen dieses Paars entsteht oft sofort ein Naked Pair oder sogar ein direkter Treffer.',
              targetIndex: p1[0],
              highlightIndices: sourceIndices,
              sourcePreviews: buildSourcePreviews(candidates, sourceIndices, [d1, d2]),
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
            const sourceIndices = [...l1.cells, ...l2.cells];
            return {
              kind: 'ELIMINATE',
              strategyName: 'X-Wing',
              title: `X-Wing für die ${d} (${pLabel} ${l1.lineIdx + 1} & ${l2.lineIdx + 1})`,
              explanation: `In den ${pLabel} ${l1.lineIdx + 1} und ${l2.lineIdx + 1} passt die ${d} jeweils nur in genau dieselben zwei ${sLabel} (${secA + 1} und ${secB + 1}). Dadurch bildet sie ein Rechteck und kann in allen anderen Feldern der ${sLabel} ${secA + 1} und ${secB + 1} gestrichen werden.`,
              strategySummary: `Ein X-Wing entsteht, wenn eine Ziffer (${d}) in zwei ${pLabel} jeweils nur auf exakt denselben zwei ${sLabel} möglich ist – die vier Felder bilden ein Rechteck. Egal welche der beiden Diagonalen gilt: In den ${sLabel} ${secA + 1} und ${secB + 1} ist die ${d} damit fest vergeben und wird überall sonst gestrichen.`,
              whyNow: 'Alle einfacheren Block- und Paar-Strategien sind ausgeschöpft. Der X-Wing ist eine starke Profi-Technik, um bei schweren Sudokus den Knoten zu lösen.',
              targetIndex: l1.cells[0],
              highlightIndices: [...sourceIndices, ...elims.map(e => e.cellIndex)],
              sourcePreviews: buildSourcePreviews(candidates, sourceIndices, [d]),
              eliminations: elims
            };
          }
        }
      }
    }
  }

  // 8. NAKED TRIPLE (Offenes Trio in Block, Zeile oder Spalte)
  for (const unitType of unitTypes) {
    for (let u = 0; u < 9; u++) {
      const unitCells = getUnitCells(board, unitType, u).filter(c => c.value === null);
      const triCandCells = unitCells.filter(c => {
        const len = (candidates.get(c.index) || []).length;
        return len >= 2 && len <= 3;
      });

      for (let i = 0; i < triCandCells.length; i++) {
        for (let j = i + 1; j < triCandCells.length; j++) {
          for (let k = j + 1; k < triCandCells.length; k++) {
            const c1 = triCandCells[i];
            const c2 = triCandCells[j];
            const c3 = triCandCells[k];
            const union = new Set<number>([
              ...(candidates.get(c1.index) || []),
              ...(candidates.get(c2.index) || []),
              ...(candidates.get(c3.index) || [])
            ]);
            if (union.size !== 3) continue;

            const tripleDigits = Array.from(union).sort((a, b) => a - b);
            const tripleSet = new Set<number>([c1.index, c2.index, c3.index]);
            const otherTargets = unitCells
              .filter(c => !tripleSet.has(c.index) && isEliminationRelevant(board, candidates, c.index, tripleDigits))
              .map(c => ({ cellIndex: c.index, digits: tripleDigits }));

            const elims = buildEliminations(candidates, otherTargets);
            if (elims.length > 0) {
              const sourceIndices = [c1.index, c2.index, c3.index];
              return {
                kind: 'ELIMINATE',
                strategyName: 'Offenes Trio (Naked Triple)',
                title: `Trio {${tripleDigits.join(', ')}} in ${unitLabel(unitType, u)}`,
                explanation: `Die Felder ${sourceIndices.map(formatCellCoord).join(', ')} in ${unitLabel(unitType, u)} enthalten zusammen ausschließlich die drei Ziffern ${tripleDigits.join(', ')}. Damit sind diese drei Ziffern für alle anderen Felder dieser Einheit gesperrt.`,
                strategySummary: `Beim Offenen Trio (Naked Triple) teilen sich 3 Felder in derselben Einheit zusammen genau 3 Kandidaten (${tripleDigits.join(', ')}) – auch wenn nicht jedes der 3 Felder alle drei Ziffern hat. Diese 3 Zahlen sind damit fest auf die drei gelben Felder verteilt und fallen überall sonst weg.`,
                whyNow: 'Einfachere Singles, Paare und X-Wing greifen hier nicht mehr. Das 3er-Trio schränkt die Einheit auf einen Schlag weiter ein.',
                targetIndex: c1.index,
                highlightIndices: [...sourceIndices, ...elims.map(e => e.cellIndex)],
                sourcePreviews: buildSourcePreviews(candidates, sourceIndices, tripleDigits),
                eliminations: elims
              };
            }
          }
        }
      }
    }
  }

  // 9. HIDDEN TRIPLE (Verstecktes Trio in Block, Zeile oder Spalte)
  for (const unitType of unitTypes) {
    for (let u = 0; u < 9; u++) {
      const emptyInUnit = getUnitCells(board, unitType, u).filter(c => c.value === null);
      const digitPositions = new Map<number, number[]>();
      for (let d = 1; d <= 9; d++) {
        const pos = emptyInUnit.filter(c => (candidates.get(c.index) || []).includes(d)).map(c => c.index);
        if (pos.length >= 2 && pos.length <= 3) {
          digitPositions.set(d, pos);
        }
      }

      const triDigits = Array.from(digitPositions.keys());
      for (let i = 0; i < triDigits.length; i++) {
        for (let j = i + 1; j < triDigits.length; j++) {
          for (let k = j + 1; k < triDigits.length; k++) {
            const d1 = triDigits[i];
            const d2 = triDigits[j];
            const d3 = triDigits[k];
            const cellUnion = new Set<number>([
              ...(digitPositions.get(d1) || []),
              ...(digitPositions.get(d2) || []),
              ...(digitPositions.get(d3) || [])
            ]);
            if (cellUnion.size !== 3) continue;

            const tripleCells = Array.from(cellUnion);
            const targets = tripleCells
              .map(idx => ({
                cellIndex: idx,
                digits: (candidates.get(idx) || []).filter(d => d !== d1 && d !== d2 && d !== d3)
              }))
              .filter(t => t.digits.length > 0);

            const elims = buildEliminations(candidates, targets);
            if (elims.length > 0) {
              return {
                kind: 'ELIMINATE',
                strategyName: 'Verstecktes Trio (Hidden Triple)',
                title: `Verstecktes Trio {${d1}, ${d2}, ${d3}} in ${unitLabel(unitType, u)}`,
                explanation: `In ${unitLabel(unitType, u)} kommen die Ziffern ${d1}, ${d2} und ${d3} ausschließlich in den drei Feldern ${tripleCells.map(formatCellCoord).join(', ')} vor. Alle anderen Notizen in diesen drei Feldern können gestrichen werden.`,
                strategySummary: `Beim Versteckten Trio (Hidden Triple) tauchen drei Ziffern (${d1}, ${d2}, ${d3}) innerhalb einer Einheit nirgendwo sonst auf als in genau diesen 3 Feldern. Deshalb sind die 3 Felder für diese Zahlen reserviert und alle fremden Kandidaten dort ungültig.`,
                whyNow: 'Alle einfacheren Muster sind ausgeschöpft. Das Freilegen dieses 3er-Trios reduziert die Notizen genau in den Schlüsselfeldern.',
                targetIndex: tripleCells[0],
                highlightIndices: tripleCells,
                sourcePreviews: buildSourcePreviews(candidates, tripleCells, [d1, d2, d3]),
                eliminations: elims
              };
            }
          }
        }
      }
    }
  }

  // 10. XY-WING (Scharnier {A,B} + zwei Flügel {A,C} & {B,C} -> C in gemeinsamen Nachbarn streichen)
  const cellsSeeEachOther = (a: CellData, b: CellData): boolean =>
    a.index !== b.index && (a.row === b.row || a.col === b.col || a.block === b.block);

  const bivalueCells = emptyCells.filter(c => (candidates.get(c.index) || []).length === 2);
  for (const pivot of bivalueCells) {
    const [aDigit, bDigit] = candidates.get(pivot.index)!;
    const visibleWings = bivalueCells.filter(w => cellsSeeEachOther(pivot, w));

    for (let i = 0; i < visibleWings.length; i++) {
      for (let j = i + 1; j < visibleWings.length; j++) {
        const w1 = visibleWings[i];
        const w2 = visibleWings[j];
        const c1 = candidates.get(w1.index)!;
        const c2 = candidates.get(w2.index)!;

        let wingDigitC: number | null = null;
        if (c1.includes(aDigit) && !c1.includes(bDigit)) {
          const candC = c1.find(d => d !== aDigit)!;
          if (c2.includes(bDigit) && c2.includes(candC)) {
            wingDigitC = candC;
          }
        } else if (c1.includes(bDigit) && !c1.includes(aDigit)) {
          const candC = c1.find(d => d !== bDigit)!;
          if (c2.includes(aDigit) && c2.includes(candC)) {
            wingDigitC = candC;
          }
        }

        if (wingDigitC === null) continue;

        const targets = emptyCells
          .filter(
            c =>
              c.index !== pivot.index &&
              c.index !== w1.index &&
              c.index !== w2.index &&
              cellsSeeEachOther(c, w1) &&
              cellsSeeEachOther(c, w2) &&
              isEliminationRelevant(board, candidates, c.index, [wingDigitC!])
          )
          .map(c => ({ cellIndex: c.index, digits: [wingDigitC!] }));

        const elims = buildEliminations(candidates, targets);
        if (elims.length > 0) {
          const sourceIndices = [pivot.index, w1.index, w2.index];
          return {
            kind: 'ELIMINATE',
            strategyName: 'XY-Wing',
            title: `XY-Wing streicht die ${wingDigitC}`,
            explanation: `Das Scharnier ${formatCellCoord(pivot.index)} {${aDigit}, ${bDigit}} ist mit den Flügeln ${formatCellCoord(w1.index)} und ${formatCellCoord(w2.index)} verbunden. Egal ob im Scharnier ${aDigit} oder ${bDigit} steht – einer der beiden Flügel wird zwingend zur ${wingDigitC}. Daher kann die ${wingDigitC} in gemeinsamen Nachbarfeldern beider Flügel gestrichen werden.`,
            strategySummary: `Beim XY-Wing betrachtet man 3 Zweier-Felder: Ein Scharnier {${aDigit}, ${bDigit}} sieht zwei Flügel {${aDigit}, ${wingDigitC}} und {${bDigit}, ${wingDigitC}}. Wählt das Scharnier ${aDigit}, muss der eine Flügel ${wingDigitC} werden; wählt es ${bDigit}, wird der andere Flügel ${wingDigitC}. In jedem Fall enthalten gemeinsame Nachbarn beider Flügel niemals die ${wingDigitC}.`,
            whyNow: 'Keine der einfacheren Strategien greift aktuell. Der XY-Wing ist eine gezielte 3-Feld-Kette für Experten-Stellungen.',
            targetIndex: pivot.index,
            highlightIndices: [...sourceIndices, ...elims.map(e => e.cellIndex)],
            sourcePreviews: buildSourcePreviews(candidates, sourceIndices, [aDigit, bDigit, wingDigitC]),
            eliminations: elims
          };
        }
      }
    }
  }

  // 11. FALLBACK (nur wenn keine der 10 Strategien mehr greift)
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
    explanation: `Hier greift keine der 10 Standard- und Experten-Strategien direkt (es wäre eine längere Verkettung nötig). In ${formatCellCoord(bestCell.index)} gehört laut Lösung die ${bestCell.solution}.`,
    strategySummary: 'Bei extrem schweren Sudokus braucht es manchmal mehrstufige Alternativketten (z. B. Swordfish oder Coloring über 4+ Felder), die über die 10 eingebauten Strategien hinausgehen.',
    whyNow: 'Keine der 10 Strategien liefert hier noch einen direkten Zug oder Ausschluss, deshalb hilft der Coach mit einer Lösungszahl über diese Engstelle hinweg.',
    targetIndex: bestCell.index,
    targetDigit: bestCell.solution,
    highlightIndices: []
  };
};
// --- END OF FILE ---