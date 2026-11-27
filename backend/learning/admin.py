from django.contrib import admin
from .models import (
    CourseCertificate, Lesson, VocabularyWord, Exercise, ExerciseAttempt,
    UserProgress, LearningResource,
)


class ExerciseInline(admin.TabularInline):
    model = Exercise
    extra = 0


class LearningResourceInline(admin.TabularInline):
    model = LearningResource
    extra = 0


@admin.register(Lesson)
class LessonAdmin(admin.ModelAdmin):
    list_display = ("title", "level", "order", "is_published")
    list_filter = ("level", "is_published")
    search_fields = ("title", "description")
    inlines = [ExerciseInline, LearningResourceInline]


@admin.register(VocabularyWord)
class VocabularyAdmin(admin.ModelAdmin):
    list_display = ("word", "translation", "level", "lesson")
    list_filter = ("level",)


admin.site.register(ExerciseAttempt)
admin.site.register(UserProgress)


@admin.register(CourseCertificate)
class CourseCertificateAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "lesson", "is_on_chain", "created_at")
    search_fields = ("certificate_hash", "transaction_hash", "user__username", "lesson__title")
    readonly_fields = ("id", "learner_reference", "payload", "certificate_hash", "transaction_hash", "created_at", "updated_at")
