# reference: https://github.com/BHERRING-CSUC/midterm-project-annasehgal/blob/main/chessboard/chessboard/app1/forms.py
from django import forms
from django.contrib.auth.models import User

class JoinForm(forms.ModelForm):
    password = forms.CharField(widget=forms.PasswordInput())

    class Meta:
        model = User
        fields = ["username", "email", "password"]

class LoginForm(forms.Form):
    username = forms.CharField()
    password = forms.CharField(widget=forms.PasswordInput())