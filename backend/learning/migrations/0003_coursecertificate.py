import uuid
from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [
        ("learning", "0002_learningresource"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="CourseCertificate",
            fields=[
                ("id", models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False, serialize=False)),
                ("learner_reference", models.UUIDField(default=uuid.uuid4, editable=False)),
                ("completed_at", models.DateTimeField()),
                ("payload", models.JSONField(default=dict)),
                ("certificate_hash", models.CharField(max_length=66, unique=True)),
                ("transaction_hash", models.CharField(max_length=66, blank=True)),
                ("contract_address", models.CharField(max_length=42, blank=True)),
                ("chain_id", models.PositiveBigIntegerField(null=True, blank=True)),
                ("is_on_chain", models.BooleanField(default=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("lesson", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="certificates", to="learning.lesson")),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="course_certificates", to=settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ["-created_at"]},
        ),
        migrations.AddConstraint(
            model_name="coursecertificate",
            constraint=models.UniqueConstraint(fields=("user", "lesson"), name="unique_certificate_per_user_lesson"),
        ),
    ]
