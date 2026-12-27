/**
 * Garde-fous de la démo publique : chaque lecture coûte de l'argent et la page est
 * ouverte à tous. Compteurs en mémoire, donc par instance et remis à zéro au redémarrage.
 */
const HOUR = 60 * 60 * 1000;
const PER_VISITOR_PER_HOUR = 15;

const visitors = new Map<string, number[]>();
let day = '';
let usedToday = 0;

export function takeDemoSlot(visitor: string, now = Date.now()): boolean {
    const configured = Number(process.env.DEMO_DAILY_CAP ?? 100);
    const cap = Number.isFinite(configured) ? configured : 100;
    const today = new Date(now).toISOString().slice(0, 10);
    if (today !== day) {
        day = today;
        usedToday = 0;
        visitors.clear();
    }
    const recent = (visitors.get(visitor) || []).filter(t => now - t < HOUR);
    if (usedToday >= cap || recent.length >= PER_VISITOR_PER_HOUR) return false;
    usedToday += 1;
    visitors.set(visitor, [...recent, now]);
    return true;
}
