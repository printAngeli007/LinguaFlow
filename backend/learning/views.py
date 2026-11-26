from django.contrib.auth import get_user_model
from rest_framework import generics, permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.authtoken.models import Token
from .ai_service import get_tutor_reply
from .models import Lesson, VocabularyWord, Exercise, ExerciseAttempt, UserProgress
from .serializers import (
    RegisterSerializer, LessonSerializer, VocabularySerializer, ExerciseSerializer,
    ProgressSerializer, TeacherLessonSerializer, TeacherExerciseSerializer,
    TeacherVocabularySerializer,
)

class HealthAPIView(APIView):
    authentication_classes = []
    permission_classes = [permissions.AllowAny]
    def get(self, request):
        return Response({"status": "ok", "service": "LinguaFlow API"})

class RegisterAPIView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        token, _ = Token.objects.get_or_create(user=user)
        return Response({"user": serializer.data, "token": token.key}, status=status.HTTP_201_CREATED)

class LessonViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = LessonSerializer
    permission_classes = [permissions.AllowAny]
    def get_queryset(self):
        return Lesson.objects.filter(is_published=True).prefetch_related("exercises", "words", "resources")

class VocabularyViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = VocabularySerializer
    permission_classes = [permissions.AllowAny]
    def get_queryset(self):
        qs = VocabularyWord.objects.all()
        level = self.request.query_params.get("level")
        return qs.filter(level=level.upper()) if level else qs

class ExerciseViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ExerciseSerializer
    permission_classes = [permissions.AllowAny]
    queryset = Exercise.objects.all()

class ProgressAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    def get(self, request):
        items = UserProgress.objects.filter(user=request.user).select_related("lesson")
        return Response(ProgressSerializer(items, many=True).data)

class SubmitExerciseAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    def post(self, request, exercise_id):
        try:
            exercise = Exercise.objects.select_related("lesson").get(pk=exercise_id)
        except Exercise.DoesNotExist:
            return Response({"detail": "Exercise not found."}, status=404)
        answer = str(request.data.get("answer", "")).strip()
        if not answer:
            return Response({"detail": "Answer is required."}, status=400)
        correct = answer.casefold() == exercise.correct_answer.strip().casefold()
        ExerciseAttempt.objects.create(user=request.user, exercise=exercise, selected_answer=answer, is_correct=correct)
        progress, _ = UserProgress.objects.get_or_create(user=request.user, lesson=exercise.lesson)
        attempts = ExerciseAttempt.objects.filter(user=request.user, exercise__lesson=exercise.lesson)
        total = attempts.count()
        score = round(attempts.filter(is_correct=True).count() * 100 / total) if total else 0
        progress.best_score = max(progress.best_score, score)
        total_exercises = exercise.lesson.exercises.count()
        correctly_solved = attempts.filter(is_correct=True).values_list(
            "exercise_id", flat=True
        ).distinct().count()
        progress.completed = total_exercises > 0 and correctly_solved >= total_exercises
        progress.save()
        return Response({"correct": correct, "correct_answer": exercise.correct_answer, "explanation": exercise.explanation, "score": score, "lesson_completed": progress.completed})

class TutorAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    def post(self, request):
        message = str(request.data.get("message", "")).strip()
        level = str(request.data.get("level", "A2")).upper()
        if not message:
            return Response({"detail": "Message is required."}, status=400)
        if len(message) > 4000:
            return Response({"detail": "Message is too long."}, status=400)
        if level not in {"A1", "A2", "B1", "B2", "C1"}:
            level = "A2"
        history = request.data.get("history", [])
        if not isinstance(history, list):
            history = []
        return Response(get_tutor_reply(message, level, history=history))


class CurrentUserAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        is_teacher = request.user.is_staff or request.user.groups.filter(name="Teachers").exists()
        return Response({
            "id": request.user.id,
            "username": request.user.username,
            "is_staff": request.user.is_staff,
            "is_superuser": request.user.is_superuser,
            "is_teacher": bool(is_teacher),
        })


class IsTeacherOrAdmin(permissions.BasePermission):
    message = "Доступ дозволений лише викладачам та адміністраторам."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user and user.is_authenticated and
            (user.is_staff or user.groups.filter(name="Teachers").exists())
        )


class TeacherLessonViewSet(viewsets.ModelViewSet):
    serializer_class = TeacherLessonSerializer
    permission_classes = [IsTeacherOrAdmin]
    queryset = Lesson.objects.all().order_by("level", "order", "title")


class TeacherExerciseViewSet(viewsets.ModelViewSet):
    serializer_class = TeacherExerciseSerializer
    permission_classes = [IsTeacherOrAdmin]
    queryset = Exercise.objects.select_related("lesson").all()


class TeacherVocabularyViewSet(viewsets.ModelViewSet):
    serializer_class = TeacherVocabularySerializer
    permission_classes = [IsTeacherOrAdmin]
    queryset = VocabularyWord.objects.select_related("lesson").all()
