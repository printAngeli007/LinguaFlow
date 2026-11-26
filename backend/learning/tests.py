from django.test import TestCase
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from .models import Lesson, Exercise

class LinguaFlowTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.lesson = Lesson.objects.create(title="Test", slug="test", level="A1", description="Test")
        self.exercise = Exercise.objects.create(lesson=self.lesson, question="I ___ happy.", options=["am", "is"], correct_answer="am")

    def test_health(self):
        response = self.client.get("/api/health/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["status"], "ok")

    def test_register_returns_token(self):
        response = self.client.post("/api/auth/register/", {"username": "student1", "email": "student@example.com", "password": "SecurePass123!"}, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertIn("token", response.data)

    def test_private_progress_requires_auth(self):
        response = self.client.get("/api/progress/")
        self.assertEqual(response.status_code, 401)

    def test_submit_answer_saves_progress(self):
        user = get_user_model().objects.create_user(username="student", password="SecurePass123!")
        self.client.force_authenticate(user=user)
        response = self.client.post(f"/api/exercises/{self.exercise.id}/submit/", {"answer": "am"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["correct"])

    def test_student_cannot_access_teacher_studio(self):
        student = get_user_model().objects.create_user(
            username="student_only", password="SecurePass123!"
        )
        self.client.force_authenticate(user=student)
        response = self.client.get("/api/teacher/lessons/")
        self.assertEqual(response.status_code, 403)

    def test_teacher_can_create_lesson(self):
        from django.contrib.auth.models import Group
        teacher = get_user_model().objects.create_user(
            username="teacher_user", password="SecurePass123!"
        )
        group, _ = Group.objects.get_or_create(name="Teachers")
        teacher.groups.add(group)
        self.client.force_authenticate(user=teacher)
        response = self.client.post("/api/teacher/lessons/", {
            "title": "Present Perfect Basics",
            "slug": "present-perfect-basics",
            "level": "B1",
            "description": "Learn how to talk about experiences.",
            "content": "Have/has + past participle.",
            "order": 3,
            "is_published": True,
        }, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertTrue(Lesson.objects.filter(slug="present-perfect-basics").exists())

    def test_auth_me_reports_teacher_role(self):
        from django.contrib.auth.models import Group
        teacher = get_user_model().objects.create_user(
            username="teacher_profile", password="SecurePass123!"
        )
        group, _ = Group.objects.get_or_create(name="Teachers")
        teacher.groups.add(group)
        self.client.force_authenticate(user=teacher)
        response = self.client.get("/api/auth/me/")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["is_teacher"])
