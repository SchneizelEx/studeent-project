export type Role = 'ADMIN' | 'STUDENT' | 'ADVISOR' | 'COMMITTEE';

export interface User {
    uid: string;
    email: string;
    displayName: string;
    roles: Role[]; // User can have multiple roles
    studentDetails?: {
        level: 'Vocational' | 'High Vocational'; // ปวช. / ปวส.
        major: string;
        year?: string; // Academic Year
        studentId: string;
    };
    createdAt: any; // Firestore Timestamp
}

export interface Project {
    id: string;
    title: string;
    description: string;
    studentIds: string[]; // List of student UIDs (max 5)
    advisorId: string; // Advisor UID
    academicYear: string;
    major: string;
    status: 'PROPOSED' | 'Exam 3-CH Passed' | 'Exam 5-CH Passed' | 'COMPLETED' | 'REJECTED';
    createdAt: any;
    updatedAt: any;
}

export interface ExamRound {
    id: string;
    academicYear: string;
    level: 'Vocational' | 'High Vocational';
    roundName: string; // e.g., "Round 1/2567"
    type: '3-CH' | '5-CH';
    startDate: any;
    endDate: any;
    isOpen: boolean;
}

export interface ExamRequest {
    id: string;
    projectId: string;
    examRoundId: string;
    studentId: string; // Who requested
    advisorApproved: 'PENDING' | 'APPROVED' | 'REJECTED';
    files: {
        wordUrl: string;
        pptUrl: string;
    };
    submittedAt: any;
    status: 'PENDING_ADVISOR' | 'READY_FOR_COMMITTEE' | 'GRADED';
}

export interface Score {
    id: string;
    examRequestId: string;
    committeeId: string; // Who graded
    scores: Record<string, number>; // Criteria ID -> Score
    feedback: string;
    gradedAt: any;
}

export interface ScoringCriteria {
    id: string;
    title: string;
    maxScore: number;
    type: '3-CH' | '5-CH';
}
