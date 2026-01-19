"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { collection, query, where, getDocs, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Project } from "@/lib/types";
import Link from "next/link";

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [majorFilter, setMajorFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProjects();
  }, [majorFilter, yearFilter]);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      let q = query(collection(db, "projects"), where("status", "==", "COMPLETED"));

      // Note: Firestore requires composite indexes for multiple equality filters or equality + inequality.
      // If we have filters, we apply them.
      if (majorFilter && majorFilter !== "All") {
        q = query(q, where("major", "==", majorFilter));
      }
      if (yearFilter && yearFilter !== "All") {
        q = query(q, where("academicYear", "==", yearFilter));
      }

      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Project[];
      setProjects(data);
    } catch (error) {
      console.error("Error fetching projects:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-white shadow p-6 flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-800">Student Project Showcase</h1>
        <div className="space-x-4">
          <Link href="/login"><Button variant="outline">Login</Button></Link>
          <Link href="/register"><Button>Register</Button></Link>
        </div>
      </header>

      <main className="flex-1 p-8">
        <div className="bg-white p-6 rounded shadow mb-8 flex gap-4 items-end">
          <div className="grid gap-2 w-48">
            <label className="text-sm font-medium">Academic Year</label>
            <Input value={yearFilter} onChange={e => setYearFilter(e.target.value)} placeholder="All Years" />
          </div>
          <div className="grid gap-2 w-48">
            <label className="text-sm font-medium">Major</label>
            <Input value={majorFilter} onChange={e => setMajorFilter(e.target.value)} placeholder="All Majors" />
          </div>
          <Button onClick={fetchProjects}>Search</Button>
        </div>

        {loading ? (
          <div>Loading projects...</div>
        ) : projects.length === 0 ? (
          <div className="text-center text-gray-500 py-10">No completed projects found matching your criteria.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map(p => (
              <Card key={p.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <CardTitle>{p.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 mb-4 line-clamp-3">{p.description}</p>
                  <div className="text-sm text-gray-500 space-y-1">
                    <p><strong>Major:</strong> {p.major}</p>
                    <p><strong>Year:</strong> {p.academicYear}</p>
                    <p><strong>Students:</strong> {p.studentIds.length}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>

      <footer className="bg-white p-6 text-center text-gray-500 border-t">
        &copy; 2024 Student Project Management System
      </footer>
    </div>
  );
}
