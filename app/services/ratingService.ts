import { and, eq, sql } from "drizzle-orm";
import { db } from "~/db";
import {
  courses,
  courseRatings,
  enrollments,
  users,
  UserRole,
} from "~/db/schema";

export const ratingFields = {
  averageRating: sql<
    number | null
  >`(select avg(stars) from ${courseRatings} where course_id = ${courses.id})`,
  ratingCount: sql<number>`(select count(*) from ${courseRatings} where course_id = ${courses.id})`,
};

export function canRateCourse(userId: number, courseId: number) {
  return !!db
    .select({ id: enrollments.id })
    .from(enrollments)
    .innerJoin(users, eq(users.id, enrollments.userId))
    .where(
      and(
        eq(users.id, userId),
        eq(users.role, UserRole.Student),
        eq(enrollments.courseId, courseId)
      )
    )
    .get();
}

export function getUserRating(userId: number, courseId: number) {
  return (
    db
      .select()
      .from(courseRatings)
      .where(
        and(
          eq(courseRatings.userId, userId),
          eq(courseRatings.courseId, courseId)
        )
      )
      .get()?.stars ?? null
  );
}

export function rateCourse(userId: number, courseId: number, stars: number) {
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    throw new RangeError("Choose between 1 and 5 stars.");
  }
  if (!canRateCourse(userId, courseId)) return false;

  db.insert(courseRatings)
    .values({ userId, courseId, stars })
    .onConflictDoUpdate({
      target: [courseRatings.courseId, courseRatings.userId],
      set: { stars },
    })
    .run();
  return true;
}
