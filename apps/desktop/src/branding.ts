export type Brand = { name: string; accent: string };
export const defaultBrand: Brand = { name: 'Mad Mallard Design Studio', accent: '#4568d2' };
export function validateBrand(value: unknown): Brand {
  if (!value || typeof value !== 'object') throw new Error('Invalid brand.');
  const {name, accent} = value as Partial<Brand>;
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 80 ||
      typeof accent !== 'string' || !/^#[0-9a-f]{6}$/i.test(accent)) throw new Error('Enter a name (1–80 characters) and valid color.');
  return {name:name.trim(), accent};
}
export function loadBrand(): Brand {
  try { return validateBrand(JSON.parse(localStorage.getItem('mmds.brand.v1') ?? 'null')); }
  catch { return {...defaultBrand}; }
}
export function saveBrand(value: unknown): Brand {
  const brand = validateBrand(value);
  localStorage.setItem('mmds.brand.v1', JSON.stringify(brand));
  return brand;
}

export function serializeBrand(value: unknown): string {
  return JSON.stringify({version: 1, brand: validateBrand(value)}, null, 2);
}
export function parseBrandProfile(text: string): Brand {
  if (text.length > 16384) throw new Error('Brand profile exceeds size limit.');
  const data = JSON.parse(text);
  if (!data || data.version !== 1) throw new Error('Unsupported brand profile version.');
  return validateBrand(data.brand);
}
