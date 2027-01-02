"use server";

import { redirect } from "next/navigation";
import { getRepository } from "@/lib/data";
import { createSession } from "@/lib/auth/session";
import type { CurriculumTerm } from "@/lib/types";

const STUDENT_CODE_REGEX = /^[A-Z0-9_-]{3,20}$/;

const SELF_STUDY_CLASSES: Record<
  "self:G8" | "self:G9",
  { name: string; term: CurriculumTerm }
> = {
  "self:G8": { name: "Tự học — Lớp 8", term: "G8_HK1" },
  "self:G9": { name: "Tự học — Lớp 9", term: "G9_HK1" },
};

async function resolveSelfStudyClassId(key: "self:G8" | "self:G9"): Promise<string> {
  const repo = getRepository();
  const { name, term } = SELF_STUDY_CLASSES[key];

  const schools = await repo.listSchools();
  const school =
    schools[0] ??
    (await repo.createSchool({
      name: "Potential Compass (Tự học)",
      province: "Toàn quốc",
    }));

  const classes = await repo.listClasses(school.id);
  const existing = classes.find((c) => c.name === name);
  if (existing) return existing.id;

  const created = await repo.createClass({
    schoolId: school.id,
    name,
    teacherId: null,
  });
  await repo.setClassCurriculumTerm(created.id, term);
  return created.id;
}

export async function studentRegisterAction(formData: FormData): Promise<void> {
  const displayName = String(formData.get("displayName") ?? "").trim();
  const rawCode = String(formData.get("studentCode") ?? "").trim().toUpperCase();
  const classSelection = String(formData.get("classSelection") ?? "").trim();

  if (displayName.length < 2 || displayName.length > 60) {
    redirect("/hoc-sinh/dang-ky?error=name");
  }

  if (!STUDENT_CODE_REGEX.test(rawCode)) {
    redirect("/hoc-sinh/dang-ky?error=code_invalid");
  }

  if (!classSelection) {
    redirect("/hoc-sinh/dang-ky?error=class");
  }

  const repo = getRepository();
  const existingStudent = await repo.getStudentByCode(rawCode);
  if (existingStudent) {
    redirect("/hoc-sinh/dang-ky?error=code_taken");
  }

  let classId: string;
  if (classSelection === "self:G8" || classSelection === "self:G9") {
    classId = await resolveSelfStudyClassId(classSelection);
  } else {
    const cls = await repo.getClass(classSelection);
    if (!cls) {
      redirect("/hoc-sinh/dang-ky?error=class");
    }
    classId = cls.id;
  }

  let student;
  try {
    student = await repo.createStudent({
      classId,
      studentCode: rawCode,
      displayName,
      parentConsentConfirmed: false,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message.toLowerCase() : "";
    if (message.includes("unique") || message.includes("duplicate")) {
      redirect("/hoc-sinh/dang-ky?error=code_taken");
    }
    throw err;
  }

  await createSession({ role: "student", id: student.id });
  redirect("/hoc-sinh/khao-sat");
}
