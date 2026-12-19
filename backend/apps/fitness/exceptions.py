"""
Custom DRF exception handler.
Always wraps errors in: { "error": { "code": str, "message": str, "fields": {...} } }
"""
from rest_framework.views import exception_handler
from rest_framework import status


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)

    if response is not None:
        code = "error"
        message = "An error occurred."
        fields = {}

        data = response.data

        if isinstance(data, dict):
            # DRF validation errors have field-level detail
            if "detail" in data:
                message = str(data["detail"])
                code = getattr(data.get("detail"), "code", "error") or "error"
            elif "non_field_errors" in data:
                message = str(data["non_field_errors"][0])
                code = "validation_error"
            else:
                # Field errors
                code = "validation_error"
                message = "Validation failed."
                for field, errors in data.items():
                    if isinstance(errors, list):
                        fields[field] = [str(e) for e in errors]
                    else:
                        fields[field] = str(errors)
        elif isinstance(data, list):
            message = str(data[0]) if data else "Error"

        response.data = {
            "error": {
                "code": str(code),
                "message": message,
                "fields": fields,
            }
        }

    return response
