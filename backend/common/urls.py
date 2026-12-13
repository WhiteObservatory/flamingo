from django.urls import path

from . import views
from .math_steps import verify

urlpatterns = [
    path("math/check", verify, name="math-check"),
    path("previews", views.список, name="hub-previews"),
    path("preview/<str:id>", views.превью, name="hub-preview"),
    path("stars", views.избранное, name="hub-stars"),
    path("pass", views.пропуск, name="hub-pass"),
]
