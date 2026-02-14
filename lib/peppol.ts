/**
 * Peppol Service Stub
 * 
 * This module provides the interface for future integration with a 
 * Peppol Access Point (AP).
 */

export interface PeppolSubmissionResponse {
    success: boolean;
    peppolId?: string;
    transmissionId?: string;
    error?: string;
    status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
}

/**
 * Validates if the given UBL XML is ready for Peppol transmission.
 */
export async function validateForPeppol(xml: string): Promise<{ valid: boolean; errors: string[] }> {
    // Future implementation: Call a Schematron validation service
    const errors: string[] = [];

    if (!xml.includes('urn:fdc:peppol.eu:2017:poacc:billing:3.0')) {
        errors.push('Missing Peppol CustomizationID');
    }

    if (!xml.includes('0208')) {
        errors.push('Missing Belgian Scheme (0208) in EndpointIDs');
    }

    return {
        valid: errors.length === 0,
        errors
    };
}

/**
 * Submits an invoice to the Peppol network.
 * CURRENT STATUS: STUB (Mock implementation)
 */
export async function submitToPeppol(xml: string, targetPeppolId: string): Promise<PeppolSubmissionResponse> {
    console.log(`[PeppolStub] Submitting invoice to ${targetPeppolId}...`);

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    // For now, we just mock a success for any valid-looking XML
    const { valid } = await validateForPeppol(xml);

    if (!valid) {
        return {
            success: false,
            status: 'REJECTED',
            error: 'Document validation failed'
        };
    }

    return {
        success: true,
        status: 'ACCEPTED',
        transmissionId: `PEPPOL-TX-${Math.random().toString(36).substring(7).toUpperCase()}`,
        peppolId: targetPeppolId
    };
}
