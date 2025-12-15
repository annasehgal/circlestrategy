"""
URL configuration for circlestrategy project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/4.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
# reference: Anna's midterm project for the structure
from django.contrib import admin
from django.urls import path, include
from django.shortcuts import redirect
from accounts.views import ServerInfoView
# from accounts.views import landing_page 
from django.http import HttpResponse


urlpatterns = [
    # path("", lambda request: HttpResponse("Backend is running")),
    path("admin/", admin.site.urls),
    # as per required
    path("server_info/", ServerInfoView.as_view(), name="server_info"),
    # thsi connects django rest to accounts app and frontend
    #frontend also sends requests through axios to this endpioint 
    path("api/", include("accounts.urls")), 
]
