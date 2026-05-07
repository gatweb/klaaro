import { InvoiceData } from './mistral';

export interface StorecoveLegalEntity {
    name: string;
    vat_number?: string;
    peppol_id?: string;
    address?: {
        street_address_line_1?: string;
        city?: string;
        post_code?: string;
        country: string;
    };
}

export interface StorecoveInvoice {
    invoice_number: string;
    issue_date: string;
    currency: string;
    sender: {
        legal_entity: StorecoveLegalEntity;
    };
    receiver: {
        legal_entity: StorecoveLegalEntity;
    };
    invoice_lines: Array<{
        quantity: number;
        unit_price: number;
        description: string;
        vat_rate?: number;
    }>;
}

/**
 * Maps Klaaro data to Storecove API format
 */
export function mapToStorecove(
    invoice: any, 
    profile: any, 
    client: any
): StorecoveInvoice {
    const data = invoice.extracted_data as InvoiceData;

    // Simple address parsing for sender (profile)
    const senderAddress = parseAddress(profile.address);
    // Simple address parsing for receiver (client)
    const receiverAddress = parseAddress(client.address);

    return {
        invoice_number: data.invoice_number || `INV-${Date.now()}`,
        issue_date: data.invoice_date || new Date().toISOString().split('T')[0],
        currency: data.currency || 'EUR',
        sender: {
            legal_entity: {
                name: profile.company_name || 'My Company',
                vat_number: profile.vat_number,
                peppol_id: profile.peppol_id ? `0208:${profile.peppol_id.replace(/\./g, '')}` : undefined,
                address: {
                    street_address_line_1: senderAddress.street,
                    city: senderAddress.city,
                    post_code: senderAddress.zip,
                    country: 'BE' // Default to Belgium for Klaaro V1
                }
            }
        },
        receiver: {
            legal_entity: {
                name: client.name,
                vat_number: client.vat_number,
                peppol_id: client.peppol_id ? `0208:${client.peppol_id.replace(/\./g, '')}` : undefined,
                address: {
                    street_address_line_1: receiverAddress.street,
                    city: receiverAddress.city,
                    post_code: receiverAddress.zip,
                    country: 'BE'
                }
            }
        },
        invoice_lines: (data.items || []).map(item => ({
            quantity: item.quantity || 1,
            unit_price: item.unit_price || 0,
            description: item.description || 'Service',
            vat_rate: item.tax_rate || 21
        }))
    };
}

/**
 * Very basic address parser
 */
function parseAddress(addressStr: string = '') {
    if (!addressStr) return { street: '', zip: '', city: '' };
    
    const lines = addressStr.split('\n');
    const street = lines[0] || '';
    const lastLine = lines[lines.length - 1] || '';
    
    // Try to find zip (4 digits for BE) and city
    const zipMatch = lastLine.match(/(\d{4})/);
    const zip = zipMatch ? zipMatch[1] : '';
    const city = lastLine.replace(zip, '').trim();
    
    return { street, zip, city };
}

/**
 * API Call to Storecove
 */
export async function sendToStorecove(payload: any) {
    const apiKey = process.env.STORECOVE_API_KEY;
    const baseUrl = 'https://api.sandbox.storecove.com/api/v2';

    if (!apiKey) {
        throw new Error('STORECOVE_API_KEY is not configured');
    }

    const response = await fetch(`${baseUrl}/document_submissions`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        },
        body: JSON.stringify({
            document: {
                invoice: payload
            }
        })
    });

    const data = await response.json();

    if (!response.ok) {
        console.error('Storecove API Error:', data);
        throw new Error(data.message || 'Failed to submit document to Storecove');
    }

    return data;
}
