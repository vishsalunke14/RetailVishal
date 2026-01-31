import AsyncStorage from '@react-native-async-storage/async-storage';

const LOAN_STORAGE_KEY = 'loan_history_v1';

export interface LoanRequest {
    id: string;
    requestId: string;
    amount: number;
    requestDate: string;
    actionDate: string | null;
    status: 'APPROVED' | 'REJECTED' | 'ON_HOLD';
    purpose?: string;
    duration?: number;
}

// Initial Mock Data to populate first time
const INITIAL_MOCK_DATA: LoanRequest[] = [
    {
        id: 'LN-10234',
        requestId: 'REQ-77821',
        amount: 50000,
        requestDate: '2026-01-10',
        actionDate: '2026-01-14',
        status: 'APPROVED',
    },
    {
        id: 'LN-10235',
        requestId: 'REQ-77822',
        amount: 30000,
        requestDate: '2026-01-15',
        actionDate: '2026-01-16',
        status: 'REJECTED',
    },
    {
        id: 'LN-10236',
        requestId: 'REQ-77823',
        amount: 75000,
        requestDate: '2026-01-18',
        actionDate: null,
        status: 'ON_HOLD',
    }
];

export const getLoanHistory = async (): Promise<LoanRequest[]> => {
    try {
        const jsonValue = await AsyncStorage.getItem(LOAN_STORAGE_KEY);
        if (jsonValue != null) {
            return JSON.parse(jsonValue);
        } else {
            // First time load: save initial mock data
            await AsyncStorage.setItem(LOAN_STORAGE_KEY, JSON.stringify(INITIAL_MOCK_DATA));
            return INITIAL_MOCK_DATA;
        }
    } catch (e) {
        console.error("Failed to load loan history", e);
        return [];
    }
};

export const saveLoanRequest = async (loan: LoanRequest): Promise<void> => {
    try {
        const currentList = await getLoanHistory();
        const newList = [loan, ...currentList];
        await AsyncStorage.setItem(LOAN_STORAGE_KEY, JSON.stringify(newList));
    } catch (e) {
        console.error("Failed to save loan request", e);
    }
};
