import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./components/auth/ProtectedRoute.jsx";
import PublicOnlyRoute from "./components/auth/PublicOnlyRoute.jsx";

const Login = lazy(() => import("./pages/auth/Login.jsx"));
const Register = lazy(() => import("./pages/auth/Register.jsx"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword.jsx"));
const ResetPassword = lazy(() => import("./pages/auth/ResetPassword.jsx"));
const StudentDashboard = lazy(() => import("./pages/student/StudentDashboard.jsx"));
const StudentCourses = lazy(() => import("./pages/student/StudentCourses.jsx"));
const StudentCourseDetail = lazy(() => import("./pages/student/StudentCourseDetail.jsx"));
const StudentAssessments = lazy(() => import("./pages/student/StudentAssessments.jsx"));
const StudentAssessmentDetail = lazy(() => import("./pages/student/StudentAssessmentDetail.jsx"));
const StudentAssignments = lazy(() => import("./pages/student/StudentAssignments.jsx"));
const StudentAssignmentDetail = lazy(() => import("./pages/student/StudentAssignmentDetail.jsx"));
const StudentCertificates = lazy(() => import("./pages/student/StudentCertificates.jsx"));
const StaffHome = lazy(() => import("./pages/staff/StaffHome.jsx"));
const StaffCourses = lazy(() => import("./pages/staff/StaffCourses.jsx"));
const StaffCourseDetail = lazy(() => import("./pages/staff/StaffCourseDetail.jsx"));
const StaffAssessment = lazy(() => import("./pages/staff/StaffAssessment.jsx"));
const StaffAssignment = lazy(() => import("./pages/staff/StaffAssignment.jsx"));
const StaffStudents = lazy(() => import("./pages/staff/StaffStudents.jsx"));
const StaffUsers = lazy(() => import("./pages/staff/StaffUsers.jsx"));
const Account = lazy(() => import("./pages/Account.jsx"));
const CertificateVerify = lazy(() => import("./pages/CertificateVerify.jsx"));
const NotFound = lazy(() => import("./pages/NotFound.jsx"));

/**
 * Every page is registered here.
 * Public pages sit at the top; signed-in pages are wrapped in ProtectedRoute.
 */
export default function App() {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#f3f7fd] px-4 py-8 text-sm text-[#526782]"
          role="status"
        >
          Loading your workspace...
        </main>
      }
    >
      <Routes>
        {/* Public pages */}
        {/* <Route path="/" element={<Foundation />} /> */}
        {/* <Route path="/design" element={<DesignSystem />} /> */}
        {/* <Route path="/design/auth" element={<AuthLayoutPreview />} /> */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/verify" element={<CertificateVerify />} />
        <Route path="/verify/:code" element={<CertificateVerify />} />

        {/* Authentication */}
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <Login />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnlyRoute>
              <Register />
            </PublicOnlyRoute>
          }
        />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Student panel */}
        <Route
          path="/student"
          element={
            <ProtectedRoute roles={["student"]}>
              <StudentDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/courses"
          element={
            <ProtectedRoute roles={["student"]}>
              <StudentCourses />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/catalogue"
          element={
            <ProtectedRoute roles={["student"]}>
              <StudentCourses catalogueOnly />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/courses/:courseId"
          element={
            <ProtectedRoute roles={["student"]}>
              <StudentCourseDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/assessments"
          element={
            <ProtectedRoute roles={["student"]}>
              <StudentAssessments />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/assessments/:assessmentId"
          element={
            <ProtectedRoute roles={["student"]}>
              <StudentAssessmentDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/assignments"
          element={
            <ProtectedRoute roles={["student"]}>
              <StudentAssignments />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/assignments/:assignmentId"
          element={
            <ProtectedRoute roles={["student"]}>
              <StudentAssignmentDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/certificates"
          element={
            <ProtectedRoute roles={["student"]}>
              <StudentCertificates />
            </ProtectedRoute>
          }
        />

        {/* Staff panel for trainer and admin */}
        <Route
          path="/staff"
          element={
            <ProtectedRoute roles={["trainer", "admin"]}>
              <StaffHome />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/courses"
          element={
            <ProtectedRoute roles={["trainer", "admin"]}>
              <StaffCourses />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/courses/:courseId"
          element={
            <ProtectedRoute roles={["trainer", "admin"]}>
              <StaffCourseDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/assessments/:assessmentId"
          element={
            <ProtectedRoute roles={["trainer", "admin"]}>
              <StaffAssessment />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/assignments/:assignmentId"
          element={
            <ProtectedRoute roles={["trainer", "admin"]}>
              <StaffAssignment />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/students"
          element={
            <ProtectedRoute roles={["trainer", "admin"]}>
              <StaffStudents />
            </ProtectedRoute>
          }
        />

        {/* Administrator-only user access management */}
        <Route
          path="/staff/users"
          element={
            <ProtectedRoute roles={["admin"]}>
              <StaffUsers />
            </ProtectedRoute>
          }
        />

        {/* Shared signed-in account page */}
        <Route
          path="/account"
          element={
            <ProtectedRoute>
              <Account />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
