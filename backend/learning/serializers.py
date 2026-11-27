from django.contrib.auth import get_user_model
from rest_framework import serializers
from .models import Lesson, VocabularyWord, Exercise, UserProgress, LearningResource, CourseCertificate

User = get_user_model()

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    class Meta:
        model = User
        fields = ["id", "username", "email", "password"]
    def create(self, validated_data):
        return User.objects.create_user(**validated_data)

class ExerciseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Exercise
        fields = ["id", "question", "options", "order"]


class LearningResourceSerializer(serializers.ModelSerializer):
    class Meta:
        model = LearningResource
        fields = ["id", "title", "description", "file", "created_at"]


class LessonSerializer(serializers.ModelSerializer):
    exercises = ExerciseSerializer(many=True, read_only=True)
    word_count = serializers.SerializerMethodField()
    resources = LearningResourceSerializer(many=True, read_only=True)
    def get_word_count(self, obj):
        return obj.words.count()
    class Meta:
        model = Lesson
        fields = ["id", "title", "slug", "level", "description", "content", "order", "exercises", "word_count", "resources"]

class VocabularySerializer(serializers.ModelSerializer):
    class Meta:
        model = VocabularyWord
        fields = ["id", "word", "translation", "example", "level", "lesson"]

class ProgressSerializer(serializers.ModelSerializer):
    lesson_title = serializers.CharField(source="lesson.title", read_only=True)
    lesson_level = serializers.CharField(source="lesson.level", read_only=True)
    class Meta:
        model = UserProgress
        fields = ["id", "lesson", "lesson_title", "lesson_level", "completed", "best_score", "updated_at"]


class TeacherLessonSerializer(serializers.ModelSerializer):
    class Meta:
        model = Lesson
        fields = ["id", "title", "slug", "level", "description", "content", "order", "is_published"]


class TeacherExerciseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Exercise
        fields = ["id", "lesson", "question", "options", "correct_answer", "explanation", "order"]

    def validate_options(self, value):
        if not isinstance(value, list) or len(value) < 2:
            raise serializers.ValidationError("Додайте щонайменше два варіанти відповіді.")
        cleaned = [str(item).strip() for item in value if str(item).strip()]
        if len(cleaned) < 2:
            raise serializers.ValidationError("Додайте щонайменше два непорожні варіанти.")
        return cleaned

    def validate(self, attrs):
        options = attrs.get("options", getattr(self.instance, "options", []))
        answer = attrs.get("correct_answer", getattr(self.instance, "correct_answer", ""))
        if answer and answer.strip().casefold() not in [x.casefold() for x in options]:
            raise serializers.ValidationError({"correct_answer": "Правильна відповідь має бути серед варіантів."})
        return attrs


class TeacherVocabularySerializer(serializers.ModelSerializer):
    class Meta:
        model = VocabularyWord
        fields = ["id", "lesson", "word", "translation", "example", "level"]


class CourseCertificateSerializer(serializers.ModelSerializer):
    lesson_id = serializers.IntegerField(read_only=True)
    lesson_title = serializers.CharField(source="lesson.title", read_only=True)
    lesson_level = serializers.CharField(source="lesson.level", read_only=True)

    class Meta:
        model = CourseCertificate
        fields = [
            "id", "lesson_id", "lesson_title", "lesson_level",
            "certificate_hash", "transaction_hash", "contract_address",
            "chain_id", "is_on_chain", "created_at",
        ]
        read_only_fields = fields
