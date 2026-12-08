# CodePlay Six Games

Шесть учебных игр по программированию для Windows x64. В разделе «Ойындар» можно выбрать Python, JavaScript, SQL, C++ или Java.

## Запуск

Скачайте [CodePlay-SixGames.exe](https://github.com/shukirbaljan-stack/CodePlay-SixGames/releases/download/windows-build/CodePlay-SixGames.exe) и откройте файл. При первом запуске приложение подготавливает локальную базу PostgreSQL.

## Исходный код

- [app.py](app.py) — запуск приложения и обработка запросов интерфейса.
- [interface.html](interface.html), [game-content.js](game-content.js) и [missions.js](missions.js) — интерфейс, игры и задания.
- [database.py](database.py) и [schema.sql](schema.sql) — работа с PostgreSQL и схема базы.
- [Launcher.cs](Launcher.cs) — исходный код Windows-запускатора.

В [Readme.txt](Readme.txt) описаны запуск из исходников, подключение PostgreSQL и настройка ИИ-консультанта. Исходный архив доступен отдельным файлом [CodePlay-SixGames-Source.zip](CodePlay-SixGames-Source.zip).
