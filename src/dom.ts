// Handles to the page elements the game draws into or updates.
export const $ = (id: string) => document.getElementById(id) as HTMLElement;
export const cv = $('cv') as HTMLCanvasElement;
export const ctx = cv.getContext('2d')!;
export const mm = $('mm') as HTMLCanvasElement;
export const mx = mm.getContext('2d')!;
