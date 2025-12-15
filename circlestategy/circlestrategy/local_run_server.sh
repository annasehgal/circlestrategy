#!/bin/sh
python manage.py makemigrations
python manage.py migrate
python manage.py runserver 8000
# refrerence: https://github.com/BHERRING-CSUC/midterm-project-annasehgal/