from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from learning.models import Lesson, VocabularyWord, Exercise

class Command(BaseCommand):
    help = "Populate LinguaFlow demo lessons and exercises."

    def handle(self, *args, **options):
        User = get_user_model()
        demo, created = User.objects.get_or_create(username="demo", defaults={"email": "demo@linguaflow.local"})
        if created:
            demo.set_password("LearnEnglish123!")
            demo.save()

        teachers_group, _ = Group.objects.get_or_create(name="Teachers")
        teacher, teacher_created = User.objects.get_or_create(
            username="teacher",
            defaults={"email": "teacher@linguaflow.local"},
        )
        if teacher_created or not teacher.has_usable_password():
            teacher.set_password("TeachEnglish123!")
            teacher.save()
        teacher.groups.add(teachers_group)

        lesson_specs = [
            ("first-steps", "First Steps", "A1", "Greetings and the verb to be.", "Hello! My name is Anna. I am a student.", 1),
            ("daily-routine", "Daily Routine", "A1", "Everyday activities in Present Simple.", "I wake up at seven. She goes to work by bus.", 2),
            ("past-experiences", "Past Experiences", "A2", "Completed events with Past Simple.", "Yesterday I visited a museum. We watched a film.", 1),
            ("travel-culture", "Travel and Culture", "B1", "Travel plans and cultural experiences.", "Travelling helps us understand different cultures.", 1),
            ("communication", "Communication Skills", "B2", "Express opinions politely.", "From my perspective, clear communication is essential.", 1),
        ]
        lessons = {}
        for slug, title, level, desc, content, order in lesson_specs:
            lessons[slug], _ = Lesson.objects.update_or_create(slug=slug, defaults={
                "title": title, "level": level, "description": desc,
                "content": content, "order": order, "is_published": True
            })

        vocab = [
            ("hello", "привіт", "Hello, how are you?", "A1", "first-steps"),
            ("student", "студент", "I am a student.", "A1", "first-steps"),
            ("usually", "зазвичай", "I usually drink tea.", "A1", "daily-routine"),
            ("visited", "відвідав", "We visited a museum.", "A2", "past-experiences"),
            ("perspective", "погляд", "From my perspective, it is useful.", "B2", "communication"),
        ]
        for word, translation, example, level, slug in vocab:
            VocabularyWord.objects.get_or_create(word=word, defaults={
                "translation": translation, "example": example, "level": level, "lesson": lessons[slug]
            })

        exercises = [
            ("first-steps", "I ___ a student.", ["am", "is", "are"], "am", "Use am with I."),
            ("first-steps", "Choose the correct greeting.", ["Good morning", "Good night", "Goodbye"], "Good morning", "Use Good morning in the morning."),
            ("daily-routine", "She ___ to work every day.", ["go", "goes", "going"], "goes", "Add -s/-es with he, she and it."),
            ("daily-routine", "I ___ coffee.", ["doesn't drink", "don't drink", "not drink"], "don't drink", "Use don't with I."),
            ("past-experiences", "Yesterday we ___ a film.", ["watch", "watched", "watches"], "watched", "Use the Past Simple form watched."),
            ("travel-culture", "A person who visits another country is a ___.", ["tourist", "teacher", "driver"], "tourist", "A tourist travels for interest or pleasure."),
            ("communication", "Choose the polite phrase.", ["You are wrong.", "I see your point, however...", "Be quiet."], "I see your point, however...", "This phrase introduces polite disagreement."),
        ]
        for index, (slug, question, options, answer, explanation) in enumerate(exercises, 1):
            Exercise.objects.get_or_create(lesson=lessons[slug], question=question, defaults={
                "options": options, "correct_answer": answer, "explanation": explanation, "order": index
            })
        self.stdout.write(self.style.SUCCESS(
            "Demo content ready. Learner: demo / LearnEnglish123! | Teacher: teacher / TeachEnglish123!"
        ))
