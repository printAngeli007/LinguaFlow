import uuid
from django.conf import settings
from django.db import models

class Lesson(models.Model):
    LEVELS = [(x, x) for x in ["A1", "A2", "B1", "B2", "C1"]]
    title = models.CharField(max_length=180)
    slug = models.SlugField(unique=True)
    level = models.CharField(max_length=2, choices=LEVELS, default="A1")
    description = models.TextField()
    content = models.TextField(blank=True)
    order = models.PositiveIntegerField(default=1)
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["level", "order", "title"]

    def __str__(self):
        return f"{self.level}: {self.title}"


class VocabularyWord(models.Model):
    lesson = models.ForeignKey(Lesson, related_name="words", on_delete=models.CASCADE, null=True, blank=True)
    word = models.CharField(max_length=120)
    translation = models.CharField(max_length=180)
    example = models.TextField(blank=True)
    level = models.CharField(max_length=2, choices=Lesson.LEVELS, default="A1")

    def __str__(self):
        return f"{self.word} — {self.translation}"


class Exercise(models.Model):
    lesson = models.ForeignKey(Lesson, related_name="exercises", on_delete=models.CASCADE)
    question = models.TextField()
    options = models.JSONField(default=list)
    correct_answer = models.CharField(max_length=255)
    explanation = models.TextField(blank=True)
    order = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ["order", "id"]


class ExerciseAttempt(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    exercise = models.ForeignKey(Exercise, on_delete=models.CASCADE)
    selected_answer = models.CharField(max_length=255)
    is_correct = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)


class UserProgress(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    lesson = models.ForeignKey(Lesson, on_delete=models.CASCADE)
    completed = models.BooleanField(default=False)
    best_score = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("user", "lesson")


class LearningResource(models.Model):
    lesson = models.ForeignKey(Lesson, related_name="resources", on_delete=models.CASCADE)
    title = models.CharField(max_length=180)
    description = models.TextField(blank=True)
    file = models.FileField(upload_to="learning-resources/")
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.lesson.title}: {self.title}"


class CourseCertificate(models.Model):
    """Off-chain certificate metadata; only certificate_hash is written on-chain."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="course_certificates")
    lesson = models.ForeignKey(Lesson, on_delete=models.PROTECT, related_name="certificates")
    learner_reference = models.UUIDField(default=uuid.uuid4, editable=False)
    completed_at = models.DateTimeField()
    payload = models.JSONField(default=dict)
    certificate_hash = models.CharField(max_length=66, unique=True)
    transaction_hash = models.CharField(max_length=66, blank=True)
    contract_address = models.CharField(max_length=42, blank=True)
    chain_id = models.PositiveBigIntegerField(null=True, blank=True)
    is_on_chain = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["user", "lesson"], name="unique_certificate_per_user_lesson"),
        ]

    def __str__(self):
        return f"Certificate {self.id} — {self.lesson.title}"
