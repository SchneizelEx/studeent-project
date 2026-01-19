"use client";

import { useState, useEffect } from "react";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { doc, setDoc, serverTimestamp, collection, getDocs, query, orderBy } from "firebase/firestore";
import Link from "next/link";

export default function RegisterPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [displayName, setDisplayName] = useState("");
    const [studentId, setStudentId] = useState("");
    const [level, setLevel] = useState("Vocational"); // Vocational (ปวช.) / High Vocational (ปวส.)
    const [major, setMajor] = useState("");

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    // Majors State
    const [majors, setMajors] = useState<{ id: string, name: string, level: string }[]>([]);

    const router = useRouter();

    useEffect(() => {
        fetchMajors();
    }, []);

    const fetchMajors = async () => {
        try {
            const q = query(collection(db, "majors"), orderBy("name"));
            const snapshot = await getDocs(q);
            setMajors(snapshot.docs.map(d => ({ id: d.id, name: d.data().name, level: d.data().level || "Vocational" })));
        } catch (error: any) {
            console.error("Error fetching majors", error);
            setError("Cannot load majors. Check Firestore Rules (public read required?) or Internet.");
        }
    };

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (!major) {
            setError("Please select a major.");
            return;
        }

        setLoading(true);
        try {
            // 1. Create Auth User
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            // 2. Update Profile
            await updateProfile(user, { displayName });

            // 3. Save to Firestore
            await setDoc(doc(db, "users", user.uid), {
                uid: user.uid,
                email: user.email,
                displayName,
                roles: ["STUDENT"],
                studentDetails: {
                    studentId,
                    level,
                    major,

                },
                createdAt: serverTimestamp()
            });

            router.push("/student");
        } catch (err: any) {
            console.error(err);
            setError(err.message || "Failed to register.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-100 py-10">
            <Card className="w-[400px]">
                <CardHeader>
                    <CardTitle>Student Registration</CardTitle>
                    <CardDescription>Create an account to manage your projects.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleRegister} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">Password</Label>
                            <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="name">Full Name</Label>
                            <Input id="name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="studentId">Student ID</Label>
                            <Input id="studentId" value={studentId} onChange={(e) => setStudentId(e.target.value)} required />
                        </div>

                        <div className="space-y-2">
                            <Label>Level</Label>
                            <Select value={level} onValueChange={setLevel}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select Level" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Vocational">Vocational (ปวช.)</SelectItem>
                                    <SelectItem value="High Vocational">High Vocational (ปวส.)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="major">Major (สาขา)</Label>
                            <Select value={major} onValueChange={setMajor}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select Major" />
                                </SelectTrigger>
                                <SelectContent>
                                    {majors.filter(m => m.level === level).length === 0 ? (
                                        <div className="p-2 text-sm text-gray-500">No majors found for this level</div>
                                    ) : (
                                        majors.filter(m => m.level === level).map(m => (
                                            <SelectItem key={m.id} value={m.name}>{m.name}</SelectItem>
                                        ))
                                    )}
                                </SelectContent>
                            </Select>
                        </div>



                        {error && <p className="text-red-500 text-sm">{error}</p>}

                        <Button type="submit" className="w-full" disabled={loading}>
                            {loading ? "Registering..." : "Register"}
                        </Button>

                        <div className="text-center text-sm">
                            Already have an account? <Link href="/login" className="underline">Login</Link>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
