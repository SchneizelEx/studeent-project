"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { User, onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { User as AppUser, Role } from "@/lib/types";

interface AuthContextType {
    user: User | null;
    userData: AppUser | null;
    loading: boolean;
    roles: Role[];
    hasRole: (role: Role) => boolean;
}

const AuthContext = createContext<AuthContextType>({
    user: null,
    userData: null,
    loading: true,
    roles: [],
    hasRole: () => false,
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [userData, setUserData] = useState<AppUser | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            setUser(firebaseUser);

            if (firebaseUser) {
                try {
                    let userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
                    let retries = 0;

                    // Retry up to 3 times if user data is missing (handles registration race condition)
                    while (!userDoc.exists() && retries < 3) {
                        await new Promise(resolve => setTimeout(resolve, 1000));
                        userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
                        retries++;
                    }

                    if (userDoc.exists()) {
                        setUserData(userDoc.data() as AppUser);
                    } else {
                        console.error("User data not found in Firestore after retries. Signing out...");
                        await signOut(auth);
                        setUserData(null);
                        setUser(null);
                    }
                } catch (error) {
                    console.error("Error fetching user data:", error);
                    setUserData(null);
                }
            } else {
                setUserData(null);
            }

            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const roles = userData?.roles || [];
    const hasRole = (role: Role) => roles.includes(role);

    return (
        <AuthContext.Provider value={{ user, userData, loading, roles, hasRole }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
