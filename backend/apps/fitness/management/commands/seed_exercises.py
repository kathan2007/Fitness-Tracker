"""
seed_exercises management command — loads exercise_library.json into ExerciseLibrary.
Idempotent: uses update_or_create on the exercise name.
"""
import json
from pathlib import Path
from django.core.management.base import BaseCommand
from apps.fitness.models import ExerciseLibrary


class Command(BaseCommand):
    help = "Seed ExerciseLibrary from apps/fitness/data/exercise_library.json"

    def handle(self, *args, **options):
        json_path = Path(__file__).resolve().parent.parent.parent / "data" / "exercise_library.json"
        with json_path.open() as f:
            exercises = json.load(f)

        created_count = 0
        updated_count = 0
        for ex in exercises:
            _, created = ExerciseLibrary.objects.update_or_create(
                name=ex["name"],
                defaults={
                    "muscle_group": ex["muscle_group"],
                    "equipment": ex.get("equipment", ""),
                    "level": ex.get("level", "beginner"),
                    "is_compound": ex.get("is_compound", False),
                    "form_media_url": ex.get("form_media_url", ""),
                },
            )
            if created:
                created_count += 1
            else:
                updated_count += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Exercise library seeded: {created_count} created, {updated_count} updated."
            )
        )
