# **App Name**: CourseHub

## Core Features:

- Email/Password Authentication: Authenticate users via email and password with Firebase Authentication.
- User Roles: Implement two user roles: student and instructor, by storing user roles in Firestore.
- User Data Storage: Store user data (email, role, createdAt) in Firestore after signup.
- Course Creation: Instructors can create courses (title, description) and store them in Firestore.
- Course Display: Students can view a list of available courses fetched from Firestore.
- Simple UI: Implement simple login, registration, and course listing UIs using Nextjs components.
- Personalized Course Recommendations: Use AI tool to analyze the courses that have been published, or the history of courses viewed by a student and generate a course recommendation for that user.

## Style Guidelines:

- Primary color: Deep sky blue (#42A5F5) for a clear and engaging interface.
- Background color: Light gray (#F5F5F5), almost white.
- Accent color: Emerald green (#4CAF50) to highlight important actions and elements.
- Body and headline font: 'PT Sans' sans-serif for a modern look and readable experience.
- Use simple and clear icons from a library like Material Icons for course-related actions.
- Use a clean, card-based layout for displaying courses, making it easy to browse and scan content.
- Subtle animations on button hover and transitions to improve user experience.