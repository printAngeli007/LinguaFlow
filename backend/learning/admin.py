from django.contrib import admin
from .models import (
    Lesson, VocabularyWord, Exercise, ExerciseAttempt,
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
