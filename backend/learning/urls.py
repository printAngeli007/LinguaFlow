from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    LessonViewSet, VocabularyViewSet, ExerciseViewSet, ProgressAPIView,
    SubmitExerciseAPIView, TutorAPIView, CurrentUserAPIView,
    TeacherLessonViewSet, TeacherExerciseViewSet, TeacherVocabularyViewSet,
    BlockchainConfigAPIView, CourseCertificateListPrepareAPIView, CourseCertificateConfirmAPIView,
)

router = DefaultRouter()
router.register("lessons", LessonViewSet, basename="lesson")
router.register("vocabulary", VocabularyViewSet, basename="vocabulary")
router.register("exercises", ExerciseViewSet, basename="exercise")
router.register("teacher/lessons", TeacherLessonViewSet, basename="teacher-lesson")
router.register("teacher/exercises", TeacherExerciseViewSet, basename="teacher-exercise")
router.register("teacher/vocabulary", TeacherVocabularyViewSet, basename="teacher-vocabulary")

urlpatterns = [
    path("", include(router.urls)),
    path("auth/me/", CurrentUserAPIView.as_view()),
    path("progress/", ProgressAPIView.as_view()),
    path("exercises/<int:exercise_id>/submit/", SubmitExerciseAPIView.as_view()),
    path("tutor/chat/", TutorAPIView.as_view()),
    path("blockchain/config/", BlockchainConfigAPIView.as_view()),
    path("certificates/", CourseCertificateListPrepareAPIView.as_view()),
    path("certificates/<uuid:certificate_id>/confirm/", CourseCertificateConfirmAPIView.as_view()),
]
