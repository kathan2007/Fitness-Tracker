from .base import *  # noqa

DEBUG = True

# Allow all hosts in dev
ALLOWED_HOSTS = ["*"]

# Disable throttling in development for easier testing
REST_FRAMEWORK["DEFAULT_THROTTLE_CLASSES"] = []  # type: ignore[name-defined]

# Simpler password validators in dev
AUTH_PASSWORD_VALIDATORS = []
