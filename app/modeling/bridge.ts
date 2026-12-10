type Vertex = [number, number, number];
type Tone = 'ice' | 'blue' | 'dim' | 'light' | 'violet';
type Edge = (a: Vertex, b: Vertex, tone: Tone, spacing?: number) => void;

// The bridge decks have bevelled aft corners and a longer bevel facing the bow.
function deck(aft: number, fore: number, beam: number, y: number): Vertex[] {
  const bevel = Math.min(beam * .65, (fore - aft) * .16);
  return [
    [aft, y, -beam * .55], [aft + bevel, y, -beam], [fore - bevel * 1.8, y, -beam],
    [fore, y, -beam * .53], [fore, y, beam * .53], [fore - bevel * 1.8, y, beam],
    [aft + bevel, y, beam], [aft, y, beam * .55],
  ];
}

export function addBridge(edge: Edge): void {
  const lower = deck(-2.63, -.28, .54, .46);
  const gallery = deck(-2.47, -.58, .48, .74);
  const sill = deck(-2.26, -.88, .42, .99);
  const roof = deck(-2.21, -.92, .47, 1.11);
  for (let i = 0; i < lower.length; i++) {
    const next = (i + 1) % lower.length;
    edge(lower[i], lower[next], 'blue');
    edge(gallery[i], gallery[next], 'ice');
    edge(sill[i], sill[next], 'ice', .05);
    edge(roof[i], roof[next], 'light', .048);
    edge(lower[i], gallery[i], 'dim');
    edge(gallery[i], sill[i], 'blue');
    edge(sill[i], roof[i], 'blue');
  }

  for (const side of [-1, 1]) {
    // Light breaks between the individual windows keep the ribbon legible in profile.
    for (const x of [-2.05, -1.83, -1.61, -1.39]) {
      edge([x, 1.055, side * .445], [x + .13, 1.055, side * .445], 'light', .026);
    }
    for (const x of [-2.1, -1.66, -1.22]) {
      edge([x - .14, .41, side * .48], [x + .10, .73, side * .46], 'ice');
    }
  }

  // Offset, forked sensor mast and small horizontal scanner.
  edge([-1.94, 1.11, 0], [-1.97, 1.47, 0], 'ice', .045);
  edge([-2.12, 1.11, 0], [-1.97, 1.37, 0], 'blue');
  edge([-1.97, 1.37, -.19], [-1.97, 1.37, .19], 'light', .045);
  edge([-1.58, 1.11, .10], [-1.55, 1.30, .10], 'ice');
}
