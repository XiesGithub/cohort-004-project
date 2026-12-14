import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb, seedBaseData } from "~/test/setup";
import { enrollments, users, UserRole } from "~/db/schema";
import { getUserRating, rateCourse } from "./ratingService";
import {
  buildCourseQuery,
  getAllCourses,
  getCourseWithDetails,
  getCoursesByInstructor,
} from "./courseService";
import { getUserEnrolledCourses } from "./enrollmentService";

let db: ReturnType<typeof createTestDb>;
let base: ReturnType<typeof seedBaseData>;
vi.mock("~/db", () => ({
  get db() {
    return db;
  },
}));

describe("course ratings", () => {
  beforeEach(() => {
    db = createTestDb();
    base = seedBaseData(db);
  });

  it("rejects unenrolled users and instructors", () => {
    const { course, user, instructor } = base;
    expect(rateCourse(user.id, course.id, 4)).toBe(false);
    db.insert(enrollments)
      .values({ userId: instructor.id, courseId: course.id })
      .run();
    expect(rateCourse(instructor.id, course.id, 4)).toBe(false);
    expect(getCourseWithDetails(course.id)).toMatchObject({
      averageRating: null,
      ratingCount: 0,
    });
  });

  it("rejects fractional and out-of-range stars", () => {
    const { course, user } = base;
    db.insert(enrollments)
      .values({ userId: user.id, courseId: course.id })
      .run();
    for (const stars of [0, 1.5, 6, NaN]) {
      expect(() => rateCourse(user.id, course.id, stars)).toThrow(RangeError);
    }
    expect(getUserRating(user.id, course.id)).toBeNull();
  });

  it("uses each student's latest rating across all course views", () => {
    const { course, user, instructor } = base;
    const other = db
      .insert(users)
      .values({
        name: "Sam",
        email: "sam@example.com",
        role: UserRole.Student,
      })
      .returning()
      .get();
    for (const student of [user, other]) {
      db.insert(enrollments)
        .values({ userId: student.id, courseId: course.id })
        .run();
    }
    expect(rateCourse(user.id, course.id, 1)).toBe(true);
    rateCourse(other.id, course.id, 5);
    expect(getCourseWithDetails(course.id)?.averageRating).toBe(3);
    rateCourse(user.id, course.id, 4);
    expect(getUserRating(user.id, course.id)).toBe(4);
    for (const result of [
      getCourseWithDetails(course.id),
      buildCourseQuery(null, null, null, null, 10, 0)[0],
      getUserEnrolledCourses(user.id)[0],
      getAllCourses()[0],
      getCoursesByInstructor(instructor.id)[0],
    ]) {
      expect(result).toMatchObject({ averageRating: 4.5, ratingCount: 2 });
    }
  });
});
