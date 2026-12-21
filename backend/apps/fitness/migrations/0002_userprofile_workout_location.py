from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("fitness", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="userprofile",
            name="workout_location",
            field=models.CharField(
                choices=[("gym", "Gym"), ("home", "Home")],
                default="gym",
                max_length=10,
            ),
        ),
    ]
