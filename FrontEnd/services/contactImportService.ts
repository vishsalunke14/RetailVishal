
import api from "./api";

export type ContactImportDTO = {
    name: string;
    phone: string;
    email?: string;
    address?: string;
    gstin?: string;
    state?: string;
    gstType?: string;
};

export type BulkContactImportRequestDTO = {
    contacts: ContactImportDTO[];
};

export type BulkContactImportResponseDTO = {
    totalContacts: number;
    successfulImports: number;
    failedImports: number;
    message?: string;
    failedContacts?: Array<{
        contact: ContactImportDTO;
        reason: string;
    }>;
};

export async function bulkImportContacts(
    contacts: ContactImportDTO[]
): Promise<BulkContactImportResponseDTO> {
    const response = await api.post<BulkContactImportResponseDTO>(
        "/api/v1/contacts/bulk-import",
        { contacts }
    );
    return response.data;
}

export async function importSingleContact(
    contact: ContactImportDTO
): Promise<{ success: boolean; message: string; contactId?: number }> {
    const response = await api.post("/api/v1/contacts/import", contact);
    return response.data;
}

export async function validateContacts(
    contacts: ContactImportDTO[]
): Promise<{
    validContacts: ContactImportDTO[];
    invalidContacts: Array<{ contact: ContactImportDTO; errors: string[] }>;
}> {
    const response = await api.post("/api/v1/contacts/validate", { contacts });
    return response.data;
}

export async function checkDuplicateContacts(
    contacts: ContactImportDTO[]
): Promise<{
    duplicates: Array<{
        contact: ContactImportDTO;
        existingContactId: number;
        matchType: "phone" | "email" | "name";
    }>;
}> {
    const response = await api.post("/api/v1/contacts/check-duplicates", { contacts });
    return response.data;
}