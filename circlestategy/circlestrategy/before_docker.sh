#!/bin/sh
python manage.py migrate --noinput
python manage.py runserver 0.0.0.0:8000
# reference: https://github.com/BHERRING-CSUC/midterm-project-annasehgal/