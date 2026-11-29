export type Shape = { id: number; kind: 'Rectangle' | 'Ellipse'; x: number; y: number; width: number; height: number; color: string };

export function parseProject(text: string): Shape[] {
  const data = JSON.parse(text);
  if (!data || data.version !== 1 || !Array.isArray(data.shapes) || data.shapes.length > 10000) throw new Error('Unsupported or invalid project.');
  const ids = new Set<number>();
  return data.shapes.map((s: Shape) => {
    if (!s || !Number.isSafeInteger(s.id) || s.id < 1 || s.id >= Number.MAX_SAFE_INTEGER || ids.has(s.id) ||
        !['Rectangle', 'Ellipse'].includes(s.kind) ||
        ![s.x, s.y, s.width, s.height].every(Number.isFinite) || s.width < 1 || s.height < 1 ||
        typeof s.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(s.color)) throw new Error('Invalid shape in project.');
    ids.add(s.id);
    return {id:s.id, kind:s.kind, x:s.x, y:s.y, width:s.width, height:s.height, color:s.color};
  });
}
