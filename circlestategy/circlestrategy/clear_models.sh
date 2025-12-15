#!/bin/sh
find . -path "*/migrations/*.py" -not -name "__init__.py" -delete
find . -path "*/migrations/*.pyc" -delete
find . -path "*.sqlite3" -delete
python manage.py makemigrationscir
python manage.py migrate
# reference: https://github.com/BHERRING-CSUC/midterm-project-annasehgal/blob/main/chessboard/chessboard/clear_models.sh