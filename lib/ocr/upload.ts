/** Envoi d'une facture depuis le navigateur : photo allégée et erreurs lisibles. */

/** Côté le plus long, en pixels : au-delà, la lecture d'une page A4 ne gagne rien. */
const MAX_SIDE = 2400;
/** L'hébergeur refuse les envois lourds par une page HTML ; on vise nettement en dessous. */
export const TARGET_BYTES = 900_000;
const QUALITIES = [0.88, 0.78, 0.68, 0.55];

export function fitInside(width: number, height: number, maxSide = MAX_SIDE) {
    const ratio = Math.min(1, maxSide / Math.max(width, height));
    return { width: Math.round(width * ratio), height: Math.round(height * ratio) };
}

/** Réduit une photo trop lourde. Un PDF, ou une photo illisible par le navigateur, part tel quel. */
export async function preparePhoto(file: File): Promise<File> {
    if (!file.type.startsWith('image/') || file.size <= TARGET_BYTES) return file;

    let bitmap: ImageBitmap;
    try {
        bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
        return file;
    }

    try {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) return file;
        const size = fitInside(bitmap.width, bitmap.height);
        canvas.width = size.width;
        canvas.height = size.height;
        context.fillStyle = '#fff';
        context.fillRect(0, 0, size.width, size.height);
        context.drawImage(bitmap, 0, 0, size.width, size.height);

        let smallest: Blob | null = null;
        for (const quality of QUALITIES) {
            const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
            if (blob) smallest = blob;
            if (blob && blob.size <= TARGET_BYTES) break;
        }
        if (!smallest || smallest.size >= file.size) return file;
        return new File([smallest], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
    } finally {
        bitmap.close();
    }
}

/**
 * Lit la réponse de l'API. Quand l'hébergeur répond lui-même par une page HTML
 * (fichier trop lourd, délai dépassé), renvoie un code d'erreur que l'interface sait traduire.
 */
export async function readScanResponse(response: Response): Promise<{ error?: string; [key: string]: any }> {
    try {
        return await response.json();
    } catch {
        return { error: response.status === 413 ? 'file_too_large' : 'server_unavailable' };
    }
}
