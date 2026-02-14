import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export async function exportToPDF(elementId: string, filename: string = 'invoice.pdf') {
    const element = document.getElementById(elementId);
    if (!element) {
        throw new Error(`Element with id ${elementId} not found`);
    }

    try {
        const canvas = await html2canvas(element, {
            scale: 2, // Better quality
            useCORS: true,
            logging: false,
            backgroundColor: '#ffffff',
            onclone: (clonedDoc) => {
                // Remove all style and link tags to prevent html2canvas from parsing LAB colors in global CSS
                const head = clonedDoc.getElementsByTagName('head')[0];
                if (head) {
                    const styles = head.getElementsByTagName('style');
                    for (let i = styles.length - 1; i >= 0; i--) {
                        styles[i].remove();
                    }
                    const links = head.getElementsByTagName('link');
                    for (let i = links.length - 1; i >= 0; i--) {
                        if (links[i].rel === 'stylesheet') {
                            links[i].remove();
                        }
                    }
                }
            }
        });

        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });

        const imgProps = pdf.getImageProperties(imgData);
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(filename);
        return true;
    } catch (error) {
        console.error('PDF Export Error:', error);
        throw error;
    }
}
